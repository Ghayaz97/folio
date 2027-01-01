import { Type, type Schema } from "@google/genai";
import {
  getEnvironment,
  type ModelVariant,
  type TemplateId,
} from "@/lib/events";
import {
  captureServerEvent,
  getPostHogServerClient,
} from "@/lib/events.server";
import { addSection, createSite } from "@/lib/site/mutations";
import { getSiteTemplateByEventId } from "@/lib/site/templates";
import { FONT_CATALOG, type SiteDocument } from "@/lib/site/types";
import {
  normalizeDesignBrief,
  stripCodeFences,
  unwrapOuterSectionTag,
  type RawBriefPayload,
} from "./brief";
import {
  createTracedGeminiClient,
  FAST_GEMINI_MODEL,
  STRONG_GEMINI_MODEL,
  type TracedGeminiClient,
} from "./client";
import {
  buildDesignBriefUserPrompt,
  buildSectionUserPrompt,
  getDesignBriefSystemInstruction,
  getSectionSystemInstruction,
  type TemplateVisualReference,
} from "./prompts";
import type {
  BuildStreamEvent,
  DesignBrief,
  DesignBriefSection,
} from "./types";

const ALLOWED_FONTS = Object.keys(FONT_CATALOG);

const DESIGN_BRIEF_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    audience: {
      type: Type.STRING,
      description:
        "1-2 concise sentences describing who this site is for and what visitors should do.",
    },
    direction: {
      type: Type.STRING,
      description:
        "1-2 concise sentences describing the visual direction, typography mood, and color feel.",
    },
    inputType: {
      type: Type.STRING,
      enum: ["prompt", "resume"],
      description:
        "Whether the user input is a pasted resume/CV or a descriptive prompt.",
    },
    page: {
      type: Type.OBJECT,
      properties: {
        title: {
          type: Type.STRING,
          description: "Page title (e.g. 'Maya Okafor — Frontend Engineer').",
        },
        description: {
          type: Type.STRING,
          description: "One-sentence SEO description.",
        },
        lang: {
          type: Type.STRING,
          description: "BCP-47 language code, e.g. 'en'.",
        },
      },
      required: ["title", "description", "lang"],
    },
    theme: {
      type: Type.OBJECT,
      properties: {
        bg: { type: Type.STRING, description: "Page background 6-digit hex color." },
        surface: { type: Type.STRING, description: "Card surface 6-digit hex color." },
        fg: { type: Type.STRING, description: "Primary text 6-digit hex color." },
        muted: { type: Type.STRING, description: "Secondary muted text 6-digit hex color." },
        line: { type: Type.STRING, description: "Subtle border/divider 6-digit hex color." },
        accent: { type: Type.STRING, description: "Primary accent 6-digit hex color." },
        displayFont: {
          type: Type.STRING,
          enum: ALLOWED_FONTS,
          description: "Display heading font from the catalog.",
        },
        bodyFont: {
          type: Type.STRING,
          enum: ALLOWED_FONTS,
          description: "Body copy font from the catalog.",
        },
        corners: {
          type: Type.STRING,
          enum: ["sharp", "soft", "round"],
          description: "Corner radius feel for the whole page.",
        },
      },
      required: [
        "bg",
        "surface",
        "fg",
        "muted",
        "line",
        "accent",
        "displayFont",
        "bodyFont",
        "corners",
      ],
    },
    sections: {
      type: Type.ARRAY,
      description: "Ordered list of 3 to 6 sections that make up the one-page site.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: {
            type: Type.STRING,
            description: "Short lowercase kebab-case section id (e.g. 'header', 'hero', 'work', 'contact').",
          },
          name: {
            type: Type.STRING,
            description: "Human-readable section title (e.g. 'Header', 'Hero', 'Selected work').",
          },
          purpose: {
            type: Type.STRING,
            description: "Concise 1-sentence description of what this section contains.",
          },
        },
        required: ["id", "name", "purpose"],
      },
    },
  },
  required: ["audience", "direction", "inputType", "page", "theme", "sections"],
};

export const FIRST_DRAFT_MODEL_FLAG_KEY = "first-draft-model";

export type RunSiteBuildOptions = {
  prompt: string;
  template?: TemplateId | null;
  userId: string;
  isTeamSite?: boolean;
  model?: string;
  experimentVariant?: ModelVariant;
  siteId?: string;
  traceId?: string;
  signal?: AbortSignal;
  client?: TracedGeminiClient;
  onEvent: (event: BuildStreamEvent) => void | Promise<void>;
  trackCompletion?: (payload: {
    siteId: string;
    model: string;
    template: TemplateId | null;
    inputType: "prompt" | "resume";
    sectionCount: number;
    durationMs: number;
    isTeamSite: boolean;
    userId: string;
    experimentVariant?: ModelVariant;
  }) => Promise<void>;
};

export type RunSiteBuildResult = {
  siteId: string;
  traceId: string;
  model: string;
  experimentVariant?: ModelVariant;
  brief: DesignBrief;
  site: SiteDocument;
  durationMs: number;
};

/**
 * Picks the Gemini model for a first-draft build:
 * - Template builds always keep `FAST_GEMINI_MODEL` and do not enter the
 *   `first-draft-model` experiment.
 * - Prompt-only first drafts evaluate PostHog's `first-draft-model` experiment
 *   (`strong` -> `STRONG_GEMINI_MODEL`, `fast` -> `FAST_GEMINI_MODEL`), falling
 *   back to `STRONG_GEMINI_MODEL` if PostHog is unavailable.
 */
export async function resolveFirstDraftModel(options: {
  userId: string;
  template: TemplateId | null;
  model?: string;
  experimentVariant?: ModelVariant;
}): Promise<{ model: string; experimentVariant?: ModelVariant }> {
  if (options.model) {
    return {
      model: options.model,
      experimentVariant: options.experimentVariant,
    };
  }

  if (options.template) {
    return { model: FAST_GEMINI_MODEL };
  }

  if (options.experimentVariant) {
    return {
      model:
        options.experimentVariant === "fast"
          ? FAST_GEMINI_MODEL
          : STRONG_GEMINI_MODEL,
      experimentVariant: options.experimentVariant,
    };
  }

  if (!options.userId) {
    return { model: STRONG_GEMINI_MODEL };
  }

  const posthog = getPostHogServerClient();
  if (!posthog) {
    return { model: STRONG_GEMINI_MODEL };
  }

  try {
    const result = await posthog.getFeatureFlagResult(
      FIRST_DRAFT_MODEL_FLAG_KEY,
      options.userId,
    );
    if (typeof posthog.flush === "function") {
      await posthog.flush().catch(() => {});
    }
    if (result?.variant === "fast") {
      return { model: FAST_GEMINI_MODEL, experimentVariant: "fast" };
    }
    if (result?.variant === "strong") {
      return { model: STRONG_GEMINI_MODEL, experimentVariant: "strong" };
    }
    return { model: STRONG_GEMINI_MODEL };
  } catch {
    return { model: STRONG_GEMINI_MODEL };
  }
}

function escapeHtmlText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new DOMException("Build aborted", "AbortError");
  }
}

/**
 * Runs the two-stage AI site build:
 * 1. Generates a structured design brief (audience, visual direction, theme, sections).
 * 2. Generates each section sequentially, applying every mutation through the
 *    shared `createSite` / `addSection` site functions and streaming progress.
 *
 * Every Gemini call is traced in PostHog LLM analytics under a shared `traceId`,
 * and `site_generated` is tracked once the first draft completes.
 */
export async function runSiteBuild(
  options: RunSiteBuildOptions,
): Promise<RunSiteBuildResult> {
  const startedAt = Date.now();
  const selectedTemplate = options.template ?? null;
  const { model, experimentVariant } = await resolveFirstDraftModel({
    userId: options.userId,
    template: selectedTemplate,
    model: options.model,
    experimentVariant: options.experimentVariant,
  });
  const siteId = options.siteId ?? `site_${crypto.randomUUID().slice(0, 12)}`;
  const traceId = options.traceId ?? crypto.randomUUID();
  const client = options.client ?? createTracedGeminiClient();
  const environment = getEnvironment();
  const isTeamSite = Boolean(options.isTeamSite);
  const experimentProperties = experimentVariant
    ? {
        experiment_variant: experimentVariant,
        [`$feature/${FIRST_DRAFT_MODEL_FLAG_KEY}`]: experimentVariant,
      }
    : {};

  let templateRef: TemplateVisualReference | null = null;
  if (selectedTemplate) {
    const templateMeta = getSiteTemplateByEventId(selectedTemplate);
    templateRef = {
      name: templateMeta.name,
      category: templateMeta.category,
      tagline: templateMeta.tagline,
      site: templateMeta.create(),
    };
  }

  throwIfAborted(options.signal);

  // Stage 1: Design Brief
  const briefResponse = await client.generateContent({
    model,
    contents: buildDesignBriefUserPrompt(options.prompt, templateRef),
    config: {
      systemInstruction: getDesignBriefSystemInstruction(),
      responseMimeType: "application/json",
      responseSchema: DESIGN_BRIEF_SCHEMA,
      temperature: 0.7,
      maxOutputTokens: 4096,
      ...(options.signal ? { abortSignal: options.signal } : {}),
    },
    posthogDistinctId: options.userId,
    posthogTraceId: traceId,
    posthogPrivacyMode: true,
    posthogProperties: {
      site_id: siteId,
      step: "design_brief",
      template: selectedTemplate,
      ...experimentProperties,
      environment,
      simulated: false,
    },
    posthogCaptureImmediate: true,
  });

  throwIfAborted(options.signal);

  const briefText = stripCodeFences(briefResponse.text ?? "");
  let rawBrief: RawBriefPayload;
  try {
    rawBrief = JSON.parse(briefText) as RawBriefPayload;
  } catch {
    throw new Error("The AI returned an unreadable design brief. Please try again.");
  }

  const brief = normalizeDesignBrief(rawBrief, options.prompt);

  // Initialize the site exclusively through the shared site function.
  let site: SiteDocument = createSite({
    page: {
      title: brief.page.title,
      description: brief.page.description,
      lang: brief.page.lang,
      showBadge: true,
    },
    theme: brief.theme,
    sections: [],
  });

  await options.onEvent({
    type: "brief",
    siteId,
    traceId,
    model,
    brief,
    site,
  });

  // Stage 2: Build one section at a time and stream each one as it lands.
  const total = brief.sections.length;
  const completedSections: DesignBriefSection[] = [];

  for (let index = 0; index < total; index += 1) {
    throwIfAborted(options.signal);

    const planned = brief.sections[index];
    await options.onEvent({
      type: "section_start",
      index,
      total,
      id: planned.id,
      name: planned.name,
      purpose: planned.purpose,
    });

    const sectionResponse = await client.generateContent({
      model,
      contents: buildSectionUserPrompt({
        userPrompt: options.prompt,
        brief,
        section: planned,
        index,
        completedSections,
        templateRef,
      }),
      config: {
        systemInstruction: getSectionSystemInstruction(),
        temperature: 0.6,
        maxOutputTokens: 8192,
        ...(options.signal ? { abortSignal: options.signal } : {}),
      },
      posthogDistinctId: options.userId,
      posthogTraceId: traceId,
      posthogPrivacyMode: true,
      posthogProperties: {
        site_id: siteId,
        step: "section",
        template: selectedTemplate,
        section_id: planned.id,
        section_name: planned.name,
        section_index: index,
        total_sections: total,
        ...experimentProperties,
        environment,
        simulated: false,
      },
      posthogCaptureImmediate: true,
    });

    throwIfAborted(options.signal);

    const rawHtml = unwrapOuterSectionTag(sectionResponse.text ?? "");
    const fallbackHtml = `<div class="mx-auto max-w-5xl px-6 py-16"><h2 class="font-display text-3xl text-fg">${escapeHtmlText(planned.name)}</h2><p class="mt-3 text-muted">${escapeHtmlText(planned.purpose)}</p></div>`;

    site = addSection(site, {
      id: planned.id,
      name: planned.name,
      html: rawHtml || fallbackHtml,
    });

    const addedSection = site.sections[site.sections.length - 1];
    completedSections.push(planned);

    await options.onEvent({
      type: "section_ready",
      index,
      total,
      section: addedSection,
    });
  }

  const durationMs = Date.now() - startedAt;

  if (options.trackCompletion) {
    await options.trackCompletion({
      siteId,
      model,
      template: selectedTemplate,
      inputType: brief.inputType,
      sectionCount: site.sections.length,
      durationMs,
      isTeamSite,
      userId: options.userId,
      ...(experimentVariant ? { experimentVariant } : {}),
    });
  } else {
    await captureServerEvent(
      "site_generated",
      {
        site_id: siteId,
        model,
        template: selectedTemplate,
        input_type: brief.inputType,
        section_count: site.sections.length,
        duration_ms: durationMs,
        is_team_site: isTeamSite,
        ...(experimentVariant
          ? { experiment_variant: experimentVariant }
          : {}),
      },
      {
        distinctId: options.userId,
        ...(experimentVariant
          ? {
              extraProperties: {
                [`$feature/${FIRST_DRAFT_MODEL_FLAG_KEY}`]: experimentVariant,
              },
            }
          : {}),
      },
    );
  }

  await options.onEvent({
    type: "complete",
    siteId,
    traceId,
    model,
    inputType: brief.inputType,
    sectionCount: site.sections.length,
    durationMs,
  });

  return {
    siteId,
    traceId,
    model,
    ...(experimentVariant ? { experimentVariant } : {}),
    brief,
    site,
    durationMs,
  };
}
