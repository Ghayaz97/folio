import { Type, type Schema } from "@google/genai";
import { getEnvironment } from "@/lib/events";
import { captureServerEvent } from "@/lib/events.server";
import {
  applySiteOperation,
  replaceSite,
  updateSection,
} from "@/lib/site/mutations";
import { cleanSectionHtml } from "@/lib/site/sanitize";
import {
  FONT_CATALOG,
  isCornerStyle,
  isSiteFontName,
  SiteMutationError,
  type SiteDocument,
  type SiteOperation,
  type SitePageInfo,
  type SiteTheme,
} from "@/lib/site/types";
import { stripCodeFences, unwrapOuterSectionTag } from "./brief";
import {
  createTracedGeminiClient,
  FAST_GEMINI_MODEL,
  type TracedGeminiClient,
} from "./client";
import {
  buildChatEditUserPrompt,
  getChatEditSystemInstruction,
} from "./prompts";
import type {
  AiAppliedChange,
  AiEditResponse,
  AiEditToolName,
  AiElementPatch,
  EditSelectionTarget,
} from "./types";

export const DEFAULT_FREE_AI_CREDITS = 10;

const ALLOWED_FONTS = Object.keys(FONT_CATALOG);

const SITE_EDIT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description:
        "Brief 1-sentence confirmation of what changed, or an explanation if no change could be made.",
    },
    changes: {
      type: Type.ARRAY,
      description:
        "Minimal ordered list of site-function operations needed to fulfill the user's request. Empty if nothing should change.",
      items: {
        type: Type.OBJECT,
        properties: {
          tool: {
            type: Type.STRING,
            enum: [
              "update_section",
              "add_section",
              "remove_section",
              "reorder_sections",
              "duplicate_section",
              "update_theme",
              "update_page_info",
            ],
            description: "The site function to call.",
          },
          summary: {
            type: Type.STRING,
            description:
              "Short human-readable summary of this specific change (e.g. 'Hero: made headline shorter and punchier').",
          },
          sectionId: {
            type: Type.STRING,
            description:
              "Target section id for update_section, remove_section, duplicate_section, or optional preferred id for add_section.",
          },
          name: {
            type: Type.STRING,
            description: "Section display name for add_section or update_section.",
          },
          html: {
            type: Type.STRING,
            description:
              "Raw inner HTML (no wrapping <section> tag) for update_section or add_section.",
          },
          visible: {
            type: Type.BOOLEAN,
            description: "Section visibility toggle for update_section or add_section.",
          },
          afterId: {
            type: Type.STRING,
            description:
              "Insert new section immediately after this section id (for add_section).",
          },
          index: {
            type: Type.INTEGER,
            description:
              "0-based insertion index for add_section when afterId is not provided.",
          },
          orderedIds: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description:
              "Complete list of all existing section ids in the new order (for reorder_sections).",
          },
          theme: {
            type: Type.OBJECT,
            description: "Partial theme patch (for update_theme). Include ONLY changed fields.",
            properties: {
              bg: { type: Type.STRING },
              surface: { type: Type.STRING },
              fg: { type: Type.STRING },
              muted: { type: Type.STRING },
              line: { type: Type.STRING },
              accent: { type: Type.STRING },
              displayFont: { type: Type.STRING, enum: ALLOWED_FONTS },
              bodyFont: { type: Type.STRING, enum: ALLOWED_FONTS },
              corners: { type: Type.STRING, enum: ["sharp", "soft", "round"] },
            },
          },
          page: {
            type: Type.OBJECT,
            description: "Partial page info patch (for update_page_info).",
            properties: {
              title: { type: Type.STRING },
              description: { type: Type.STRING },
              lang: { type: Type.STRING },
            },
          },
        },
        required: ["tool", "summary"],
      },
    },
  },
  required: ["reply", "changes"],
};

const ELEMENT_EDIT_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description:
        "Brief 1-sentence confirmation of what changed on the selected item, or why no change was made.",
    },
    changed: {
      type: Type.BOOLEAN,
      description: "True if a change should be applied to the selected element.",
    },
    summary: {
      type: Type.STRING,
      description:
        "Short human-readable summary of what changed on the selected element.",
    },
    html: {
      type: Type.STRING,
      description:
        "Replacement outerHTML for ONLY the single selected element (omit if hide is true or changed is false).",
    },
    hide: {
      type: Type.BOOLEAN,
      description:
        "Set to true ONLY if the user asked to hide or remove the selected element.",
    },
  },
  required: ["reply", "changed", "summary"],
};

type RawPlannedChange = {
  tool?: unknown;
  summary?: unknown;
  sectionId?: unknown;
  name?: unknown;
  html?: unknown;
  visible?: unknown;
  afterId?: unknown;
  index?: unknown;
  orderedIds?: unknown;
  theme?: Record<string, unknown>;
  page?: Record<string, unknown>;
};

type RawSiteEditPlan = {
  reply?: unknown;
  changes?: RawPlannedChange[];
};

type RawElementEditPlan = {
  reply?: unknown;
  changed?: unknown;
  summary?: unknown;
  html?: unknown;
  hide?: unknown;
};

export type TrackAiEditPayload = {
  siteId: string;
  model: string;
  sectionsChanged: number;
  sectionCount: number;
  creditsRemaining: number;
  durationMs: number;
  userId: string;
};

export type RunSiteEditOptions = {
  instruction: string;
  site: SiteDocument;
  siteId: string;
  userId: string;
  selection?: EditSelectionTarget | null;
  creditsRemaining?: number;
  /**
   * When true, `creditsRemaining` already reflects the edit consumed by the
   * caller's quota check, so `runSiteEdit` will not decrement it a second time.
   */
  creditsAlreadyConsumed?: boolean;
  model?: string;
  traceId?: string;
  signal?: AbortSignal;
  client?: TracedGeminiClient;
  trackEdit?: (payload: TrackAiEditPayload) => Promise<void>;
};

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException("Edit aborted", "AbortError");
  }
}

function buildThemePatch(raw: Record<string, unknown> | undefined): Partial<SiteTheme> {
  if (!raw || typeof raw !== "object") return {};
  const patch: Partial<SiteTheme> = {};
  const hexKeys = ["bg", "surface", "fg", "muted", "line", "accent"] as const;
  for (const key of hexKeys) {
    if (typeof raw[key] === "string" && raw[key].trim()) {
      patch[key] = raw[key].trim();
    }
  }
  if (typeof raw.displayFont === "string" && isSiteFontName(raw.displayFont)) {
    patch.displayFont = raw.displayFont;
  }
  if (typeof raw.bodyFont === "string" && isSiteFontName(raw.bodyFont)) {
    patch.bodyFont = raw.bodyFont;
  }
  if (isCornerStyle(raw.corners)) {
    patch.corners = raw.corners;
  }
  return patch;
}

function buildPagePatch(
  raw: Record<string, unknown> | undefined,
): Partial<SitePageInfo> {
  if (!raw || typeof raw !== "object") return {};
  const patch: Partial<SitePageInfo> = {};
  if (typeof raw.title === "string" && raw.title.trim()) {
    patch.title = raw.title.trim();
  }
  if (typeof raw.description === "string") {
    patch.description = raw.description.trim();
  }
  if (typeof raw.lang === "string" && raw.lang.trim()) {
    patch.lang = raw.lang.trim();
  }
  return patch;
}

function toSiteOperation(
  change: RawPlannedChange,
  currentSite: SiteDocument,
  scopedSectionId: string | null,
): { operation: SiteOperation; tool: AiEditToolName; targetSectionId?: string } | null {
  const tool = change.tool;
  if (typeof tool !== "string") return null;

  // Hard selection guardrail: when a section is selected, ONLY allow changes
  // targeting that exact section.
  if (scopedSectionId) {
    if (
      tool !== "update_section" &&
      tool !== "remove_section" &&
      tool !== "duplicate_section"
    ) {
      return null;
    }
    const requestedId =
      typeof change.sectionId === "string" ? change.sectionId.trim() : "";
    if (requestedId && requestedId !== scopedSectionId) {
      return null;
    }
  }

  switch (tool) {
    case "update_section": {
      const sectionId =
        scopedSectionId ??
        (typeof change.sectionId === "string" ? change.sectionId.trim() : "");
      if (!sectionId) return null;
      const patch: { name?: string; html?: string; visible?: boolean } = {};
      if (typeof change.name === "string" && change.name.trim()) {
        patch.name = change.name.trim();
      }
      if (typeof change.html === "string" && change.html.trim()) {
        patch.html = unwrapOuterSectionTag(change.html);
      }
      if (typeof change.visible === "boolean") {
        patch.visible = change.visible;
      }
      if (
        patch.name === undefined &&
        patch.html === undefined &&
        patch.visible === undefined
      ) {
        return null;
      }
      return {
        tool: "update_section",
        targetSectionId: sectionId,
        operation: { type: "update_section", sectionId, patch },
      };
    }

    case "add_section": {
      const name =
        typeof change.name === "string" && change.name.trim()
          ? change.name.trim()
          : "New section";
      const html =
        typeof change.html === "string" ? unwrapOuterSectionTag(change.html) : "";
      if (!html) return null;
      const id =
        typeof change.sectionId === "string" && change.sectionId.trim()
          ? change.sectionId.trim()
          : undefined;
      const afterId =
        typeof change.afterId === "string" &&
        currentSite.sections.some((s) => s.id === change.afterId)
          ? change.afterId
          : undefined;
      const index =
        !afterId &&
        typeof change.index === "number" &&
        Number.isInteger(change.index)
          ? Math.max(0, Math.min(change.index, currentSite.sections.length))
          : undefined;

      return {
        tool: "add_section",
        targetSectionId: id,
        operation: {
          type: "add_section",
          section: {
            id,
            name,
            html,
            visible: typeof change.visible === "boolean" ? change.visible : true,
          },
          ...(afterId ? { afterId } : {}),
          ...(index !== undefined ? { index } : {}),
        },
      };
    }

    case "remove_section": {
      const sectionId =
        scopedSectionId ??
        (typeof change.sectionId === "string" ? change.sectionId.trim() : "");
      if (!sectionId || currentSite.sections.length <= 1) return null;
      return {
        tool: "remove_section",
        targetSectionId: sectionId,
        operation: { type: "remove_section", sectionId },
      };
    }

    case "duplicate_section": {
      const sectionId =
        scopedSectionId ??
        (typeof change.sectionId === "string" ? change.sectionId.trim() : "");
      if (!sectionId) return null;
      return {
        tool: "duplicate_section",
        targetSectionId: sectionId,
        operation: { type: "duplicate_section", sectionId },
      };
    }

    case "reorder_sections": {
      if (!Array.isArray(change.orderedIds)) return null;
      const orderedIds = change.orderedIds.filter(
        (id): id is string => typeof id === "string" && id.trim().length > 0,
      );
      if (orderedIds.length !== currentSite.sections.length) return null;
      return {
        tool: "reorder_sections",
        operation: { type: "reorder_sections", orderedIds },
      };
    }

    case "update_theme": {
      const patch = buildThemePatch(change.theme);
      if (Object.keys(patch).length === 0) return null;
      return {
        tool: "update_theme",
        operation: { type: "update_theme", patch },
      };
    }

    case "update_page_info": {
      const patch = buildPagePatch(change.page);
      if (Object.keys(patch).length === 0) return null;
      return {
        tool: "update_page_info",
        operation: { type: "update_page_info", patch },
      };
    }

    default:
      return null;
  }
}

async function emitEditAnalytics(
  options: RunSiteEditOptions,
  payload: TrackAiEditPayload,
): Promise<void> {
  if (options.trackEdit) {
    await options.trackEdit(payload);
    return;
  }

  await Promise.all([
    captureServerEvent(
      "ai_edit_applied",
      {
        site_id: payload.siteId,
        model: payload.model,
        sections_changed: payload.sectionsChanged,
        credits_remaining: payload.creditsRemaining,
        duration_ms: payload.durationMs,
      },
      { distinctId: payload.userId },
    ),
    captureServerEvent(
      "site_edited",
      {
        site_id: payload.siteId,
        edit_type: "ai",
        edit_kind: "ai_chat",
        section_count: payload.sectionCount,
      },
      { distinctId: payload.userId },
    ),
  ]);
}

/**
 * Runs a targeted AI chat edit using the faster Google Gemini model.
 *
 * - Every mutation passes exclusively through the shared site functions in
 *   `lib/site/mutations.ts` (and `cleanSectionHtml` for element-level edits).
 * - When `selection` is provided, changes are strictly scoped to ONLY that
 *   selected section or element (enforced in both prompt and code).
 * - Every Gemini call is traced in PostHog LLM analytics, and every applied
 *   edit emits `ai_edit_applied` and `site_edited` (`edit_type: "ai"`).
 */
export async function runSiteEdit(
  options: RunSiteEditOptions,
): Promise<AiEditResponse> {
  const startedAt = Date.now();
  const model = options.model ?? FAST_GEMINI_MODEL;
  const traceId = options.traceId ?? crypto.randomUUID();
  const client = options.client ?? createTracedGeminiClient();
  const environment = getEnvironment();
  const currentCredits =
    typeof options.creditsRemaining === "number" &&
    Number.isFinite(options.creditsRemaining)
      ? Math.max(0, Math.floor(options.creditsRemaining))
      : DEFAULT_FREE_AI_CREDITS;

  // Normalize incoming site through the site function before editing.
  let workingSite = replaceSite(options.site);
  const selection = options.selection ?? null;

  throwIfAborted(options.signal);

  // Validate selection exists on the current site.
  if (selection) {
    const exists = workingSite.sections.some(
      (s) => s.id === selection.sectionId,
    );
    if (!exists) {
      throw new Error(
        "The selected item is no longer on the page. Clear the selection and try again.",
      );
    }
  }

  // Element-scoped edit: ask Gemini ONLY for the replacement HTML of the
  // selected element so nothing else in the section or page can be touched.
  if (selection?.kind === "element") {
    const response = await client.generateContent({
      model,
      contents: buildChatEditUserPrompt({
        instruction: options.instruction,
        site: workingSite,
        selection,
      }),
      config: {
        systemInstruction: getChatEditSystemInstruction("element"),
        responseMimeType: "application/json",
        responseSchema: ELEMENT_EDIT_SCHEMA,
        temperature: 0.35,
        maxOutputTokens: 8192,
        ...(options.signal ? { abortSignal: options.signal } : {}),
      },
      posthogDistinctId: options.userId,
      posthogTraceId: traceId,
      posthogPrivacyMode: true,
      posthogProperties: {
        site_id: options.siteId,
        step: "chat_edit",
        scope: "element",
        section_id: selection.sectionId,
        environment,
        simulated: false,
      },
      posthogCaptureImmediate: true,
    });

    throwIfAborted(options.signal);

    const rawText = stripCodeFences(response.text ?? "");
    let plan: RawElementEditPlan;
    try {
      plan = JSON.parse(rawText) as RawElementEditPlan;
    } catch {
      throw new Error(
        "The AI returned an unreadable edit response. Please try again.",
      );
    }

    const reply =
      typeof plan.reply === "string" && plan.reply.trim()
        ? plan.reply.trim()
        : "Updated the selected item.";
    const summary =
      typeof plan.summary === "string" && plan.summary.trim()
        ? plan.summary.trim()
        : `Updated ${selection.label}`;
    const shouldHide = plan.hide === true;
    const rawHtml =
      typeof plan.html === "string" ? unwrapOuterSectionTag(plan.html) : "";
    const cleanedHtml = rawHtml ? cleanSectionHtml(rawHtml).trim() : "";

    const appliedChanges: AiAppliedChange[] = [];
    let elementPatch: AiElementPatch | null = null;

    if (plan.changed !== false && (shouldHide || cleanedHtml)) {
      elementPatch = {
        sectionId: selection.sectionId,
        path: selection.path,
        html: shouldHide ? null : cleanedHtml,
        hide: shouldHide || undefined,
      };
      appliedChanges.push({
        tool: "update_section",
        summary,
        sectionId: selection.sectionId,
      });

      // If the element's outerHTML appears uniquely in the section HTML, also
      // produce the updated server-side SiteDocument through `updateSection`.
      const targetSection = workingSite.sections.find(
        (s) => s.id === selection.sectionId,
      );
      if (
        !shouldHide &&
        cleanedHtml &&
        targetSection &&
        selection.outerHtml &&
        targetSection.html.indexOf(selection.outerHtml) !== -1 &&
        targetSection.html.indexOf(selection.outerHtml) ===
          targetSection.html.lastIndexOf(selection.outerHtml)
      ) {
        const replaced = targetSection.html.replace(
          selection.outerHtml,
          () => cleanedHtml,
        );
        workingSite = updateSection(workingSite, selection.sectionId, {
          html: replaced,
        });
      }
    }

    const durationMs = Date.now() - startedAt;
    const sectionsChanged = appliedChanges.length > 0 ? 1 : 0;
    const nextCredits = options.creditsAlreadyConsumed
      ? currentCredits
      : appliedChanges.length > 0
        ? Math.max(0, currentCredits - 1)
        : currentCredits;

    if (appliedChanges.length > 0) {
      await emitEditAnalytics(options, {
        siteId: options.siteId,
        model,
        sectionsChanged,
        sectionCount: workingSite.sections.length,
        creditsRemaining: nextCredits,
        durationMs,
        userId: options.userId,
      });
    }

    return {
      siteId: options.siteId,
      traceId,
      model,
      reply,
      changes: appliedChanges,
      operations: [],
      elementPatch,
      site: workingSite,
      sectionsChanged,
      creditsRemaining: nextCredits,
      durationMs,
    };
  }

  // Page-wide or section-scoped edit.
  const scope = selection?.kind === "section" ? "section" : "page";
  const scopedSectionId =
    selection?.kind === "section" ? selection.sectionId : null;

  const response = await client.generateContent({
    model,
    contents: buildChatEditUserPrompt({
      instruction: options.instruction,
      site: workingSite,
      selection,
    }),
    config: {
      systemInstruction: getChatEditSystemInstruction(scope),
      responseMimeType: "application/json",
      responseSchema: SITE_EDIT_SCHEMA,
      temperature: 0.35,
      maxOutputTokens: 8192,
      ...(options.signal ? { abortSignal: options.signal } : {}),
    },
    posthogDistinctId: options.userId,
    posthogTraceId: traceId,
    posthogPrivacyMode: true,
    posthogProperties: {
      site_id: options.siteId,
      step: "chat_edit",
      scope,
      ...(scopedSectionId ? { section_id: scopedSectionId } : {}),
      environment,
      simulated: false,
    },
    posthogCaptureImmediate: true,
  });

  throwIfAborted(options.signal);

  const rawText = stripCodeFences(response.text ?? "");
  let plan: RawSiteEditPlan;
  try {
    plan = JSON.parse(rawText) as RawSiteEditPlan;
  } catch {
    throw new Error(
      "The AI returned an unreadable edit response. Please try again.",
    );
  }

  const rawChanges = Array.isArray(plan.changes) ? plan.changes : [];
  const appliedChanges: AiAppliedChange[] = [];
  const appliedOperations: SiteOperation[] = [];
  const touchedSections = new Set<string>();

  for (const rawChange of rawChanges) {
    const converted = toSiteOperation(rawChange, workingSite, scopedSectionId);
    if (!converted) continue;

    try {
      const prevIds = new Set(workingSite.sections.map((s) => s.id));
      const nextSite = applySiteOperation(workingSite, converted.operation);
      workingSite = nextSite;

      let resolvedSectionId = converted.targetSectionId;
      if (
        converted.tool === "add_section" ||
        converted.tool === "duplicate_section"
      ) {
        const created = nextSite.sections.find((s) => !prevIds.has(s.id));
        if (created) {
          resolvedSectionId = created.id;
        }
      }

      if (resolvedSectionId) {
        touchedSections.add(resolvedSectionId);
      } else if (converted.tool === "reorder_sections") {
        for (const sec of nextSite.sections) {
          touchedSections.add(sec.id);
        }
      }

      const summary =
        typeof rawChange.summary === "string" && rawChange.summary.trim()
          ? rawChange.summary.trim()
          : converted.tool.replace(/_/g, " ");

      appliedOperations.push(converted.operation);
      appliedChanges.push({
        tool: converted.tool,
        summary,
        ...(resolvedSectionId ? { sectionId: resolvedSectionId } : {}),
      });
    } catch (error) {
      if (error instanceof SiteMutationError) {
        // Skip invalid individual operations rather than failing the whole edit.
        continue;
      }
      throw error;
    }
  }

  const durationMs = Date.now() - startedAt;
  const sectionsChanged = touchedSections.size;
  const nextCredits = options.creditsAlreadyConsumed
    ? currentCredits
    : appliedChanges.length > 0
      ? Math.max(0, currentCredits - 1)
      : currentCredits;

  if (appliedChanges.length > 0) {
    await emitEditAnalytics(options, {
      siteId: options.siteId,
      model,
      sectionsChanged,
      sectionCount: workingSite.sections.length,
      creditsRemaining: nextCredits,
      durationMs,
      userId: options.userId,
    });
  }

  const reply =
    typeof plan.reply === "string" && plan.reply.trim()
      ? plan.reply.trim()
      : appliedChanges.length > 0
        ? "Applied your requested changes."
        : "No changes were needed.";

  return {
    siteId: options.siteId,
    traceId,
    model,
    reply,
    changes: appliedChanges,
    operations: appliedOperations,
    elementPatch: null,
    site: workingSite,
    sectionsChanged,
    creditsRemaining: nextCredits,
    durationMs,
  };
}
