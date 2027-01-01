"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import type {
  AiAppliedChange,
  AiEditResponse,
  BuildStreamEvent,
  DesignBrief,
  EditSelectionTarget,
} from "@/lib/ai/types";
import {
  findHiddenElementsInHtml,
  findImagesInSectionHtml,
  hideElementClassList,
  insertProfilePhotoIntoSectionHtml,
  insertProjectImageIntoSectionHtml,
  inspectElementInSectionHtml,
  MODE_PALETTES,
  mutateSectionHtml,
  normalizeUserHref,
  replaceElementInSectionHtml,
  setAlignClassList,
  showElementClassList,
  toggleBoldClassList,
  toggleItalicClassList,
  type HiddenElementInfo,
  type SiteImageInfo,
  type TextAlign,
} from "@/lib/editor/dom-ops";
import {
  importImageFromUrl,
  uploadImageFile,
  type ImageUploadKind,
} from "@/lib/uploads/image-client";
import type { HandEditKind, PlanId, TemplateId } from "@/lib/events";
import { captureBrowserEvent } from "@/lib/events.client";
import {
  PaywallModal,
  type PaywallReason,
} from "@/app/components/paywall-modal";
import { clearPrompt, readPrompt, readTemplate } from "@/lib/prompt-storage";
import {
  addSection,
  applySiteOperations,
  createSite,
  duplicateSection,
  removeSection,
  reorderSections,
  replaceSite,
  updateSection,
  updateTheme,
} from "@/lib/site/mutations";
import { isSafeHref } from "@/lib/site/sanitize";
import type {
  CornerStyle,
  SiteDocument,
  SiteFontName,
} from "@/lib/site/types";
import {
  EditorCanvas,
  type EditorCanvasHandle,
  type EditorSelection,
} from "./editor-canvas";
import {
  DesktopIcon,
  MobileIcon,
  PanelToggleIcon,
  SettingsIcon,
} from "./editor-icons";
import { PublishModal, type PublishModalTab } from "./publish-modal";
import { RightPanel, type RightPanelTab } from "./right-panel";
import styles from "./editor.module.css";

const MAX_HISTORY = 20;
const AUTOSAVE_DEBOUNCE_MS = 1200;
const SAMPLE_SITE_ID = "sample-portfolio";
const DEFAULT_FREE_AI_CREDITS = 10;

type SaveStatus = "idle" | "unsaved" | "saving" | "saved" | "error";

type HistoryEntry = {
  versionId: string | null;
  site: SiteDocument;
};

export type InitialHistoryItem = {
  id: string;
  site: SiteDocument;
};

type SectionBuildStatus = "pending" | "building" | "done";

type ChatEntry =
  | { id: string; kind: "user"; text: string; scopeLabel?: string }
  | { id: string; kind: "ai"; text: string; muted?: boolean }
  | {
      id: string;
      kind: "brief";
      brief: DesignBrief;
      model: string;
      sectionStates: Record<string, SectionBuildStatus>;
    }
  | {
      id: string;
      kind: "change";
      model: string;
      reply?: string;
      changes: AiAppliedChange[];
      beforeSite: SiteDocument;
      undone: boolean;
    }
  | {
      id: string;
      kind: "error";
      message: string;
      retryPrompt?: string;
      retryMode?: "build" | "edit";
      retryTemplate?: TemplateId | null;
      retrySelection?: EditSelectionTarget | null;
    };

const PAGE_EDIT_CHIPS = [
  "Make it darker and bolder",
  "Add a testimonials section",
  "Make the bio shorter",
  "Use the Swiss fonts",
] as const;

const SELECTION_EDIT_CHIPS = [
  "Make it punchier",
  "Make it shorter",
  "Make it bolder",
] as const;

const TEMPLATE_LABELS: Record<TemplateId, string> = {
  portfolio: "Portfolio template",
  landing: "Landing page template",
  link: "Link page template",
};

let messageCounter = 0;
function nextMessageId(prefix: string): string {
  messageCounter += 1;
  return `${prefix}-${messageCounter}`;
}

type EditorClientProps = {
  initialSite: SiteDocument;
  initialSiteId?: string | null;
  initialSlug?: string | null;
  initialIsPublished?: boolean;
  initialPublishedAt?: string | null;
  initialPublishedSite?: SiteDocument | null;
  initialHistory?: InitialHistoryItem[];
  initialUpdatedAt?: string | null;
  initialCss: string;
  tailwindBaseCss: string;
  canManageSite?: boolean;
  initialPlan?: PlanId;
  initialAiEditsUsed?: number;
  initialAiEditsLimit?: number;
  initialAiEditsRemaining?: number;
};

export function EditorClient({
  initialSite,
  initialSiteId = null,
  initialSlug = null,
  initialIsPublished = false,
  initialPublishedAt = null,
  initialPublishedSite = null,
  initialHistory = [],
  initialUpdatedAt = null,
  initialCss,
  tailwindBaseCss,
  canManageSite = true,
  initialPlan = "free",
  initialAiEditsUsed = 0,
  initialAiEditsLimit = DEFAULT_FREE_AI_CREDITS,
  initialAiEditsRemaining = DEFAULT_FREE_AI_CREDITS,
}: EditorClientProps) {
  const [site, setSite] = useState<SiteDocument>(initialSite);
  const [siteId, setSiteId] = useState<string>(
    initialSiteId ?? SAMPLE_SITE_ID,
  );
  const [slug, setSlug] = useState<string | null>(initialSlug);
  const [isPublished, setIsPublished] = useState<boolean>(initialIsPublished);
  const [publishedAt, setPublishedAt] = useState<string | null>(
    initialPublishedAt,
  );
  const [publishedSnapshot, setPublishedSnapshot] =
    useState<SiteDocument | null>(initialPublishedSite);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [publishModalTab, setPublishModalTab] =
    useState<PublishModalTab>("publish");
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(
    initialSiteId ? "saved" : "idle",
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    initialHistory.slice(-MAX_HISTORY).map((entry) => ({
      versionId: entry.id,
      site: entry.site,
    })),
  );
  const [selection, setSelection] = useState<EditorSelection | null>(null);
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");
  const [previewMode, setPreviewMode] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<RightPanelTab>("look");
  const [previewAccent, setPreviewAccent] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: "intro-welcome",
      kind: "ai",
      text: "Ask me to change anything on the page, or click a section or text element first to edit just that.",
    },
  ]);
  const [promptInput, setPromptInput] = useState("");
  const [isBuilding, setIsBuilding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [buildStatus, setBuildStatus] = useState<string | null>(null);
  const [aiCredits, setAiCredits] = useState<number>(initialAiEditsRemaining);
  const [aiEditsUsed, setAiEditsUsed] = useState<number>(initialAiEditsUsed);
  const [aiEditsLimit, setAiEditsLimit] = useState<number>(initialAiEditsLimit);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallReason, setPaywallReason] =
    useState<PaywallReason>("ai_edit_limit");

  const openPaywall = useCallback((reason: PaywallReason) => {
    setPaywallReason(reason);
    setPaywallOpen(true);
  }, []);

  const canvasRef = useRef<EditorCanvasHandle>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autosaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const msgsEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const pendingPromptCheckedRef = useRef(false);
  const siteRef = useRef(site);
  const siteIdRef = useRef(siteId);
  const persistedSiteIdRef = useRef<string | null>(initialSiteId);
  const historyRef = useRef<HistoryEntry[]>(history);
  const aiCreditsRef = useRef(aiCredits);

  // Pending autosave state — accumulated across rapid edits until debounce fires.
  const dirtyRef = useRef(false);
  const saveInFlightRef = useRef(false);
  const saveQueuedRef = useRef(false);
  const pendingPreviousSnapshotRef = useRef<SiteDocument | null>(null);
  const pendingTrimmedVersionIdsRef = useRef<string[]>([]);
  const pendingRecordVersionRef = useRef(false);
  const lastSavedAtRef = useRef<string | null>(initialUpdatedAt);

  useLayoutEffect(() => {
    siteRef.current = site;
  }, [site]);
  useLayoutEffect(() => {
    siteIdRef.current = siteId;
  }, [siteId]);
  useLayoutEffect(() => {
    historyRef.current = history;
  }, [history]);
  useLayoutEffect(() => {
    aiCreditsRef.current = aiCredits;
  }, [aiCredits]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  const attachVersionIdToHistory = useCallback((versionId: string) => {
    const current = historyRef.current;
    // Attach the DB versionId to the most recent unpersisted history entry so
    // an immediate Undo (before reload) knows which DB version row to pop.
    let targetIndex = -1;
    for (let i = current.length - 1; i >= 0; i -= 1) {
      if (current[i].versionId === null) {
        targetIndex = i;
        break;
      }
    }
    if (targetIndex === -1) return;

    const next = current.map((entry, idx) =>
      idx === targetIndex ? { ...entry, versionId } : entry,
    );
    historyRef.current = next;
    setHistory(next);
  }, []);

  const performSave = useCallback(
    async (options?: { keepalive?: boolean }) => {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }

      if (!dirtyRef.current) return;

      if (saveInFlightRef.current) {
        saveQueuedRef.current = true;
        return;
      }

      saveInFlightRef.current = true;
      setSaveStatus("saving");

      const draftToSave = siteRef.current;
      const previousSnapshot = pendingPreviousSnapshotRef.current;
      const trimmedVersionIds = [...pendingTrimmedVersionIdsRef.current];
      const recordVersion = pendingRecordVersionRef.current;

      // Clear pending markers before awaiting fetch so edits made while this
      // request is in flight accumulate cleanly for the follow-up save.
      dirtyRef.current = false;
      pendingPreviousSnapshotRef.current = null;
      pendingTrimmedVersionIdsRef.current = [];
      pendingRecordVersionRef.current = false;

      try {
        const existingId = persistedSiteIdRef.current;

        if (!existingId) {
          const response = await fetch("/api/sites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              draft: draftToSave,
              previousDraft: recordVersion ? previousSnapshot : null,
            }),
            keepalive: options?.keepalive,
          });

          if (!response.ok) {
            throw new Error(`Save failed (${response.status})`);
          }

          const payload = (await response.json()) as {
            site?: {
              id?: string;
              updatedAt?: string;
              versions?: Array<{ id?: string }>;
            };
          };

          const createdId = payload.site?.id;
          if (!createdId) {
            throw new Error("Save response missing site id");
          }

          persistedSiteIdRef.current = createdId;
          siteIdRef.current = createdId;
          setSiteId(createdId);
          lastSavedAtRef.current = payload.site?.updatedAt ?? null;

          const firstVersionId = payload.site?.versions?.[0]?.id;
          if (firstVersionId) {
            attachVersionIdToHistory(firstVersionId);
          }

          if (
            typeof window !== "undefined" &&
            window.location.pathname === "/editor"
          ) {
            window.history.replaceState(null, "", `/editor/${createdId}`);
          }
        } else {
          const response = await fetch(`/api/sites/${existingId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              draft: draftToSave,
              previousSnapshot: recordVersion ? previousSnapshot : null,
              trimmedVersionIds,
              recordVersion,
            }),
            keepalive: options?.keepalive,
          });

          if (!response.ok) {
            throw new Error(`Save failed (${response.status})`);
          }

          const payload = (await response.json()) as {
            updatedAt?: string;
            savedVersionId?: string | null;
          };

          lastSavedAtRef.current = payload.updatedAt ?? null;
          if (payload.savedVersionId) {
            attachVersionIdToHistory(payload.savedVersionId);
          }
        }

        if (!dirtyRef.current && !saveQueuedRef.current) {
          setSaveStatus("saved");
        }
      } catch {
        // Restore pending state so a manual retry or subsequent edit doesn't
        // lose the snapshot or trimmed version IDs.
        dirtyRef.current = true;
        if (pendingPreviousSnapshotRef.current === null && previousSnapshot) {
          pendingPreviousSnapshotRef.current = previousSnapshot;
        }
        if (trimmedVersionIds.length > 0) {
          pendingTrimmedVersionIdsRef.current = [
            ...trimmedVersionIds,
            ...pendingTrimmedVersionIdsRef.current,
          ];
        }
        if (recordVersion) {
          pendingRecordVersionRef.current = true;
        }
        setSaveStatus("error");
      } finally {
        saveInFlightRef.current = false;
        if (saveQueuedRef.current) {
          saveQueuedRef.current = false;
          if (dirtyRef.current) {
            void performSave();
          }
        }
      }
    },
    [attachVersionIdToHistory],
  );

  const scheduleAutosave = useCallback(
    (
      mode: "edit" | "undo",
      options?: {
        previousSnapshot?: SiteDocument;
        poppedVersionId?: string | null;
        immediate?: boolean;
      },
    ) => {
      dirtyRef.current = true;

      if (mode === "edit") {
        pendingRecordVersionRef.current = true;
        if (
          pendingPreviousSnapshotRef.current === null &&
          options?.previousSnapshot
        ) {
          pendingPreviousSnapshotRef.current = options.previousSnapshot;
        }
      } else if (options?.poppedVersionId) {
        pendingTrimmedVersionIdsRef.current.push(options.poppedVersionId);
      }

      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current);
        autosaveTimerRef.current = null;
      }

      if (options?.immediate) {
        void performSave();
        return;
      }

      setSaveStatus("unsaved");
      autosaveTimerRef.current = setTimeout(() => {
        autosaveTimerRef.current = null;
        void performSave();
      }, AUTOSAVE_DEBOUNCE_MS);
    },
    [performSave],
  );

  useEffect(() => {
    const flushOnLeave = () => {
      if (dirtyRef.current && !saveInFlightRef.current) {
        void performSave({ keepalive: true });
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushOnLeave();
      }
    };

    window.addEventListener("pagehide", flushOnLeave);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", flushOnLeave);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [performSave]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current);
    };
  }, []);

  const pushHistorySnapshot = useCallback((snapshot: SiteDocument) => {
    const updatedHistory: HistoryEntry[] = [
      ...historyRef.current,
      { versionId: null, site: snapshot },
    ];
    const trimmedHistory =
      updatedHistory.length > MAX_HISTORY
        ? updatedHistory.slice(updatedHistory.length - MAX_HISTORY)
        : updatedHistory;
    historyRef.current = trimmedHistory;
    setHistory(trimmedHistory);
  }, []);

  const commitSiteChange = useCallback(
    (
      transform: (current: SiteDocument) => SiteDocument,
      editKind: HandEditKind,
      options?: { pushHistory?: boolean },
    ): SiteDocument | null => {
      const current = siteRef.current;
      const next = transform(current);
      if (next === current) return null;

      if (options?.pushHistory !== false) {
        pushHistorySnapshot(current);
      }

      siteRef.current = next;
      setSite(next);
      scheduleAutosave("edit", { previousSnapshot: current });
      captureBrowserEvent("site_edited", {
        site_id: siteIdRef.current,
        edit_type: "hand",
        edit_kind: editKind,
        section_count: next.sections.length,
      });
      return next;
    },
    [pushHistorySnapshot, scheduleAutosave],
  );

  const handleUndo = useCallback(() => {
    const currentHistory = historyRef.current;
    if (currentHistory.length === 0) {
      showToast("Nothing to undo");
      return;
    }
    const popped = currentHistory[currentHistory.length - 1];
    const nextHistory = currentHistory.slice(0, -1);
    historyRef.current = nextHistory;
    setHistory(nextHistory);
    const restored = replaceSite(popped.site);
    siteRef.current = restored;
    setSite(restored);
    setSelection((cur) => {
      if (!cur) return null;
      const exists = restored.sections.some((s) => s.id === cur.sectionId);
      return exists ? cur : null;
    });
    scheduleAutosave("undo", { poppedVersionId: popped.versionId });
    captureBrowserEvent("site_edited", {
      site_id: siteIdRef.current,
      edit_type: "hand",
      edit_kind: "undo",
      section_count: restored.sections.length,
    });
  }, [scheduleAutosave, showToast]);

  const handleStopAi = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    setIsBuilding(false);
    setIsEditing(false);
    setBuildStatus(null);
    if (siteRef.current.sections.length > 0 && dirtyRef.current) {
      void performSave();
    }
    showToast("Stopped");
  }, [performSave, showToast]);

  const handleUndoChangeCard = useCallback(
    (entryId: string, beforeSite: SiteDocument) => {
      const currentHistory = historyRef.current;
      let poppedVersionId: string | null = null;
      if (currentHistory.length > 0) {
        const top = currentHistory[currentHistory.length - 1];
        if (JSON.stringify(top.site) === JSON.stringify(beforeSite)) {
          poppedVersionId = top.versionId;
          const nextHistory = currentHistory.slice(0, -1);
          historyRef.current = nextHistory;
          setHistory(nextHistory);
        }
      }

      const restored = replaceSite(beforeSite);
      siteRef.current = restored;
      setSite(restored);
      setSelection((cur) => {
        if (!cur) return null;
        const exists = restored.sections.some((s) => s.id === cur.sectionId);
        return exists ? cur : null;
      });
      setMessages((prev) =>
        prev.map((entry) =>
          entry.id === entryId && entry.kind === "change"
            ? { ...entry, undone: true }
            : entry,
        ),
      );
      scheduleAutosave("undo", { poppedVersionId });
      captureBrowserEvent("site_edited", {
        site_id: siteIdRef.current,
        edit_type: "hand",
        edit_kind: "undo",
        section_count: restored.sections.length,
      });
      showToast("Change undone");
    },
    [scheduleAutosave, showToast],
  );

  const startAiBuild = useCallback(
    async (rawPrompt: string, template: TemplateId | null = null) => {
      const prompt = rawPrompt.trim();
      if (!prompt) return;

      if (aiCreditsRef.current <= 0) {
        openPaywall("ai_edit_limit");
        return;
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setSelection(null);
      setIsBuilding(true);
      const templateLabel = template ? TEMPLATE_LABELS[template] : null;
      setBuildStatus(
        templateLabel
          ? `Writing design brief using ${templateLabel}…`
          : "Writing design brief…",
      );

      const siteBeforeBuild = siteRef.current;
      if (persistedSiteIdRef.current) {
        pushHistorySnapshot(siteBeforeBuild);
      }

      const briefEntryId = nextMessageId("brief");
      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId("user"),
          kind: "user",
          text: prompt,
          scopeLabel: templateLabel
            ? `Visual reference: ${templateLabel}`
            : undefined,
        },
      ]);

      try {
        const response = await fetch("/api/ai/build", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt, template }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          let errorMessage = "Unable to start the AI build. Please try again.";
          let isQuotaError = response.status === 402;
          try {
            const payload = (await response.json()) as {
              error?: unknown;
              code?: unknown;
              used?: unknown;
              limit?: unknown;
            };
            if (payload.code === "AI_EDIT_LIMIT_REACHED") {
              isQuotaError = true;
            }
            if (typeof payload.used === "number") {
              setAiEditsUsed(payload.used);
            }
            if (typeof payload.limit === "number") {
              setAiEditsLimit(payload.limit);
            }
            if (typeof payload.error === "string" && payload.error.trim()) {
              errorMessage = payload.error;
            }
          } catch {
            // Fall back to generic message.
          }
          if (isQuotaError) {
            aiCreditsRef.current = 0;
            setAiCredits(0);
            openPaywall("ai_edit_limit");
            return;
          }
          setMessages((prev) => [
            ...prev,
            {
              id: nextMessageId("err"),
              kind: "error",
              message: errorMessage,
              retryPrompt: prompt,
              retryMode: "build",
              retryTemplate: template,
            },
          ]);
          return;
        }

        const remainingHeader = Number(response.headers.get("X-AI-Edits-Remaining"));
        const usedHeader = Number(response.headers.get("X-AI-Edits-Used"));
        const limitHeader = Number(response.headers.get("X-AI-Edits-Limit"));
        if (Number.isFinite(remainingHeader) && response.headers.has("X-AI-Edits-Remaining")) {
          aiCreditsRef.current = Math.max(0, remainingHeader);
          setAiCredits(Math.max(0, remainingHeader));
        }
        if (Number.isFinite(usedHeader) && response.headers.has("X-AI-Edits-Used")) {
          setAiEditsUsed(Math.max(0, usedHeader));
        }
        if (Number.isFinite(limitHeader) && response.headers.has("X-AI-Edits-Limit")) {
          setAiEditsLimit(Math.max(1, limitHeader));
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";

        const handleEvent = (event: BuildStreamEvent) => {
          switch (event.type) {
            case "brief": {
              const nextSite = createSite({
                page: event.site.page,
                theme: event.site.theme,
                sections: [],
              });
              siteRef.current = nextSite;
              setSite(nextSite);
              if (!persistedSiteIdRef.current) {
                siteIdRef.current = event.siteId;
                setSiteId(event.siteId);
              }
              setBuildStatus("Building sections…");

              const initialStates: Record<string, SectionBuildStatus> = {};
              for (const section of event.brief.sections) {
                initialStates[section.id] = "pending";
              }

              setMessages((prev) => [
                ...prev,
                {
                  id: briefEntryId,
                  kind: "brief",
                  brief: event.brief,
                  model: event.model,
                  sectionStates: initialStates,
                },
              ]);
              break;
            }
            case "section_start": {
              setBuildStatus(
                `Building ${event.name} (${event.index + 1}/${event.total})…`,
              );
              setMessages((prev) =>
                prev.map((entry) =>
                  entry.id === briefEntryId && entry.kind === "brief"
                    ? {
                        ...entry,
                        sectionStates: {
                          ...entry.sectionStates,
                          [event.id]: "building",
                        },
                      }
                    : entry,
                ),
              );
              break;
            }
            case "section_ready": {
              const nextSite = addSection(siteRef.current, {
                id: event.section.id,
                name: event.section.name,
                html: event.section.html,
                visible: event.section.visible,
              });
              siteRef.current = nextSite;
              setSite(nextSite);

              setMessages((prev) =>
                prev.map((entry) =>
                  entry.id === briefEntryId && entry.kind === "brief"
                    ? {
                        ...entry,
                        sectionStates: {
                          ...entry.sectionStates,
                          [event.section.id]: "done",
                        },
                      }
                    : entry,
                ),
              );

              requestAnimationFrame(() => {
                canvasRef.current?.scrollToSection(event.section.id);
              });
              break;
            }
            case "complete": {
              setBuildStatus(null);
              scheduleAutosave("edit", {
                previousSnapshot: persistedSiteIdRef.current
                  ? siteBeforeBuild
                  : undefined,
                immediate: true,
              });
              setMessages((prev) => [
                ...prev,
                {
                  id: nextMessageId("ai"),
                  kind: "ai",
                  text: `First draft ready — ${event.sectionCount} sections built. Ask me for any change, or click anything on the page to edit just that.`,
                },
              ]);
              showToast("First draft ready");
              break;
            }
            case "error": {
              setMessages((prev) => [
                ...prev,
                {
                  id: nextMessageId("err"),
                  kind: "error",
                  message: event.message,
                  retryPrompt: prompt,
                  retryMode: "build",
                  retryTemplate: template,
                },
              ]);
              break;
            }
          }
        };

        const processFrames = (rawFrames: string[]) => {
          for (const frame of rawFrames) {
            const dataLines = frame
              .split(/\r?\n/)
              .filter((line) => line.startsWith("data:"))
              .map((line) => line.slice(5).trim());
            if (dataLines.length === 0) continue;
            const rawJson = dataLines.join("\n");
            try {
              const parsed = JSON.parse(rawJson) as BuildStreamEvent;
              handleEvent(parsed);
            } catch {
              // Ignore malformed SSE chunks.
            }
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() ?? "";
          processFrames(frames);
        }

        buffer += decoder.decode();
        if (buffer.trim()) {
          processFrames(buffer.split(/\r?\n\r?\n/));
        }
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        setMessages((prev) => [
          ...prev,
          {
            id: nextMessageId("err"),
            kind: "error",
            message:
              error instanceof Error && error.message
                ? error.message
                : "Connection interrupted while building your site.",
            retryPrompt: prompt,
            retryMode: "build",
            retryTemplate: template,
          },
        ]);
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
          setIsBuilding(false);
          setBuildStatus(null);
        }
      }
    },
    [openPaywall, pushHistorySnapshot, scheduleAutosave, showToast],
  );

  const startAiEdit = useCallback(
    async (
      rawInstruction: string,
      explicitSelection?: EditSelectionTarget | null,
    ) => {
      const instruction = rawInstruction.trim();
      if (!instruction) return;

      if (aiCreditsRef.current <= 0) {
        openPaywall("ai_edit_limit");
        return;
      }

      // Flush any active inline text edit so the AI sees the latest content.
      let workingSite = siteRef.current;
      const pendingEdit = canvasRef.current?.consumePendingTextEdit();
      if (pendingEdit) {
        const sec = workingSite.sections.find(
          (s) => s.id === pendingEdit.sectionId,
        );
        if (sec) {
          const nextHtml = mutateSectionHtml(
            document,
            sec.html,
            pendingEdit.path,
            (el) => {
              el.innerHTML = pendingEdit.innerHtml;
            },
          );
          if (nextHtml !== null && nextHtml !== sec.html) {
            workingSite = updateSection(workingSite, pendingEdit.sectionId, {
              html: nextHtml,
            });
            siteRef.current = workingSite;
            setSite(workingSite);
          }
        }
      }

      // Resolve the selection target (if something is selected on the page).
      let selectionTarget: EditSelectionTarget | null = null;
      let scopeLabel: string | undefined;

      if (explicitSelection !== undefined) {
        selectionTarget = explicitSelection;
        if (explicitSelection?.kind === "element") {
          scopeLabel = explicitSelection.label;
        } else if (explicitSelection?.kind === "section") {
          const sec = workingSite.sections.find(
            (s) => s.id === explicitSelection.sectionId,
          );
          scopeLabel = sec?.name ?? explicitSelection.sectionId;
        }
      } else if (selection) {
        const sec = workingSite.sections.find(
          (s) => s.id === selection.sectionId,
        );
        if (sec) {
          if (selection.kind === "element") {
            const inspected = inspectElementInSectionHtml(
              document,
              sec.html,
              selection.path,
            );
            if (inspected) {
              selectionTarget = {
                kind: "element",
                sectionId: sec.id,
                path: selection.path,
                label: inspected.label,
                outerHtml: inspected.outerHtml,
              };
              scopeLabel = `${inspected.label} in ${sec.name}`;
            } else {
              selectionTarget = { kind: "section", sectionId: sec.id };
              scopeLabel = sec.name;
            }
          } else {
            selectionTarget = { kind: "section", sectionId: sec.id };
            scopeLabel = sec.name;
          }
        }
      }

      abortControllerRef.current?.abort();
      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsEditing(true);
      setBuildStatus(
        scopeLabel ? `Editing ${scopeLabel}…` : "Applying your edit…",
      );

      setMessages((prev) => [
        ...prev,
        {
          id: nextMessageId("user"),
          kind: "user",
          text: instruction,
          scopeLabel,
        },
      ]);

      try {
        const response = await fetch("/api/ai/edit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            instruction,
            site: workingSite,
            siteId: siteIdRef.current,
            selection: selectionTarget,
            creditsRemaining: aiCreditsRef.current,
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          let errorMessage = "Unable to apply that edit. Please try again.";
          let isQuotaError = response.status === 402;
          try {
            const payload = (await response.json()) as {
              error?: unknown;
              code?: unknown;
              used?: unknown;
              limit?: unknown;
            };
            if (payload.code === "AI_EDIT_LIMIT_REACHED") {
              isQuotaError = true;
            }
            if (typeof payload.used === "number") {
              setAiEditsUsed(payload.used);
            }
            if (typeof payload.limit === "number") {
              setAiEditsLimit(payload.limit);
            }
            if (typeof payload.error === "string" && payload.error.trim()) {
              errorMessage = payload.error;
            }
          } catch {
            // Fall back to generic message.
          }
          if (isQuotaError) {
            aiCreditsRef.current = 0;
            setAiCredits(0);
            openPaywall("ai_edit_limit");
            return;
          }
          setMessages((prev) => [
            ...prev,
            {
              id: nextMessageId("err"),
              kind: "error",
              message: errorMessage,
              retryPrompt: instruction,
              retryMode: "edit",
              retrySelection: selectionTarget,
            },
          ]);
          return;
        }

        const data = (await response.json()) as AiEditResponse & {
          creditsUsed?: number;
          creditsLimit?: number;
        };

        aiCreditsRef.current = data.creditsRemaining;
        setAiCredits(data.creditsRemaining);
        if (typeof data.creditsUsed === "number") {
          setAiEditsUsed(data.creditsUsed);
        }
        if (typeof data.creditsLimit === "number") {
          setAiEditsLimit(data.creditsLimit);
        }

        if (data.changes.length === 0) {
          setMessages((prev) => [
            ...prev,
            {
              id: nextMessageId("ai"),
              kind: "ai",
              text:
                data.reply ||
                "I couldn’t find a change to apply for that request. Try being a bit more specific, or click a section first.",
            },
          ]);
          return;
        }

        const beforeSite = siteRef.current;
        let nextSite = beforeSite;

        // Apply every mutation strictly through the shared site functions.
        if (data.elementPatch) {
          const patch = data.elementPatch;
          const targetSection = beforeSite.sections.find(
            (s) => s.id === patch.sectionId,
          );
          if (targetSection) {
            const updatedHtml = patch.hide
              ? mutateSectionHtml(
                  document,
                  targetSection.html,
                  patch.path,
                  (el) => {
                    el.setAttribute(
                      "class",
                      hideElementClassList(el.getAttribute("class") ?? ""),
                    );
                  },
                )
              : patch.html
                ? replaceElementInSectionHtml(
                    document,
                    targetSection.html,
                    patch.path,
                    patch.html,
                  )
                : null;
            if (updatedHtml !== null) {
              nextSite = updateSection(beforeSite, patch.sectionId, {
                html: updatedHtml,
              });
            }
          }
        } else if (data.operations.length > 0) {
          nextSite = applySiteOperations(beforeSite, data.operations);
        } else {
          nextSite = replaceSite(data.site);
        }

        // Push to undo history and schedule debounced autosave.
        pushHistorySnapshot(beforeSite);

        siteRef.current = nextSite;
        setSite(nextSite);
        scheduleAutosave("edit", { previousSnapshot: beforeSite });
        aiCreditsRef.current = data.creditsRemaining;
        setAiCredits(data.creditsRemaining);

        if (data.elementPatch?.hide) {
          setSelection(null);
        } else {
          setSelection((cur) => {
            if (!cur) return null;
            const exists = nextSite.sections.some(
              (s) => s.id === cur.sectionId,
            );
            return exists ? cur : null;
          });
        }

        const firstChangedSectionId = data.changes.find(
          (c) => c.sectionId,
        )?.sectionId;
        if (firstChangedSectionId) {
          requestAnimationFrame(() => {
            canvasRef.current?.scrollToSection(firstChangedSectionId);
          });
        }

        setMessages((prev) => [
          ...prev,
          {
            id: nextMessageId("chg"),
            kind: "change",
            model: data.model,
            reply: data.reply,
            changes: data.changes,
            beforeSite,
            undone: false,
          },
        ]);
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }
        setMessages((prev) => [
          ...prev,
          {
            id: nextMessageId("err"),
            kind: "error",
            message:
              error instanceof Error && error.message
                ? error.message
                : "Connection interrupted while applying your edit.",
            retryPrompt: instruction,
            retryMode: "edit",
            retrySelection: selectionTarget,
          },
        ]);
      } finally {
        if (abortControllerRef.current === controller) {
          abortControllerRef.current = null;
        }
        setIsEditing(false);
        setBuildStatus(null);
      }
    },
    [openPaywall, pushHistorySnapshot, scheduleAutosave, selection],
  );

  // Auto-start the AI build when a prompt is waiting from the landing page
  // (only on a brand-new /editor session, never overwriting a loaded site).
  useEffect(() => {
    if (initialSiteId) return;
    const pending = readPrompt();
    if (!pending || !pending.trim()) return;
    const pendingTemplate = readTemplate();

    const timer = window.setTimeout(() => {
      if (pendingPromptCheckedRef.current) return;
      pendingPromptCheckedRef.current = true;
      clearPrompt();
      void startAiBuild(pending, pendingTemplate);
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [initialSiteId, startAiBuild]);

  // Abort any in-flight build stream when leaving the editor.
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  // Keep the latest chat updates scrolled into view.
  useEffect(() => {
    msgsEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, buildStatus]);

  const isBusy = isBuilding || isEditing;

  const handlePromptSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (isBusy) return;
      const trimmed = promptInput.trim();
      if (!trimmed) return;
      setPromptInput("");
      void startAiEdit(trimmed);
    },
    [isBusy, promptInput, startAiEdit],
  );

  // Global keyboard shortcuts (Cmd/Ctrl+Z for undo, Escape to clear selection)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName ?? "";
      const inField =
        activeTag === "INPUT" ||
        activeTag === "TEXTAREA" ||
        activeTag === "SELECT";
      if (inField) return;

      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "z" &&
        !event.shiftKey
      ) {
        event.preventDefault();
        handleUndo();
      } else if (event.key === "Escape") {
        setSelection(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo]);

  const mutateSelectedElement = useCallback(
    (
      mutate: (el: Element) => void,
      editKind: HandEditKind,
      afterCommit?: () => void,
    ) => {
      if (!selection || selection.kind !== "element") return;
      const pending = canvasRef.current?.consumePendingTextEdit();
      const targetSectionId = selection.sectionId;
      const targetPath = selection.path;

      const updated = commitSiteChange((current) => {
        const section = current.sections.find((s) => s.id === targetSectionId);
        if (!section) return current;

        let workingHtml = section.html;
        if (
          pending &&
          pending.sectionId === targetSectionId &&
          pending.path === targetPath
        ) {
          const withText = mutateSectionHtml(
            document,
            workingHtml,
            targetPath,
            (el) => {
              el.innerHTML = pending.innerHtml;
            },
          );
          if (withText !== null) {
            workingHtml = withText;
          }
        }

        const nextHtml = mutateSectionHtml(
          document,
          workingHtml,
          targetPath,
          mutate,
        );
        if (nextHtml === null || nextHtml === section.html) return current;
        return updateSection(current, targetSectionId, { html: nextHtml });
      }, editKind);

      if (updated && afterCommit) {
        afterCommit();
      }
    },
    [commitSiteChange, selection],
  );

  const handleCommitText = useCallback(
    (sectionId: string, path: string, innerHtml: string) => {
      commitSiteChange((current) => {
        const section = current.sections.find((s) => s.id === sectionId);
        if (!section) return current;
        const nextHtml = mutateSectionHtml(
          document,
          section.html,
          path,
          (el) => {
            el.innerHTML = innerHtml;
          },
        );
        if (nextHtml === null || nextHtml === section.html) return current;
        return updateSection(current, sectionId, { html: nextHtml });
      }, "text");
    },
    [commitSiteChange],
  );

  const handleToggleBold = useCallback(() => {
    mutateSelectedElement((el) => {
      el.setAttribute("class", toggleBoldClassList(el.getAttribute("class") ?? ""));
    }, "text_style");
  }, [mutateSelectedElement]);

  const handleToggleItalic = useCallback(() => {
    mutateSelectedElement((el) => {
      el.setAttribute(
        "class",
        toggleItalicClassList(el.getAttribute("class") ?? ""),
      );
    }, "text_style");
  }, [mutateSelectedElement]);

  const handleSetAlign = useCallback(
    (align: TextAlign) => {
      mutateSelectedElement((el) => {
        el.setAttribute(
          "class",
          setAlignClassList(el.getAttribute("class") ?? "", align),
        );
      }, "text_style");
    },
    [mutateSelectedElement],
  );

  const handleSaveLink = useCallback(
    (rawHref: string) => {
      const normalized = normalizeUserHref(rawHref);
      if (!normalized || !isSafeHref(normalized)) {
        showToast("Enter a valid link (https://, mailto:, or #section)");
        return;
      }
      mutateSelectedElement(
        (el) => {
          el.setAttribute("href", normalized);
        },
        "link",
        () => showToast("Link saved"),
      );
    },
    [mutateSelectedElement, showToast],
  );

  const handleHideElement = useCallback(() => {
    mutateSelectedElement(
      (el) => {
        el.setAttribute(
          "class",
          hideElementClassList(el.getAttribute("class") ?? ""),
        );
      },
      "element_hide",
      () => {
        setSelection(null);
        showToast("Hidden. Bring it back under Sections.");
      },
    );
  }, [mutateSelectedElement, showToast]);

  const handleShowHiddenElement = useCallback(
    (sectionId: string, path: string) => {
      commitSiteChange((current) => {
        const section = current.sections.find((s) => s.id === sectionId);
        if (!section) return current;
        const nextHtml = mutateSectionHtml(
          document,
          section.html,
          path,
          (el) => {
            el.setAttribute(
              "class",
              showElementClassList(el.getAttribute("class") ?? ""),
            );
          },
        );
        if (nextHtml === null || nextHtml === section.html) return current;
        return updateSection(current, sectionId, { html: nextHtml });
      }, "element_show");
    },
    [commitSiteChange],
  );

  const handleMoveSectionById = useCallback(
    (sectionId: string, direction: -1 | 1) => {
      commitSiteChange((current) => {
        const ids = current.sections.map((s) => s.id);
        const index = ids.indexOf(sectionId);
        const targetIndex = index + direction;
        if (index === -1 || targetIndex < 0 || targetIndex >= ids.length) {
          return current;
        }
        const nextIds = [...ids];
        [nextIds[index], nextIds[targetIndex]] = [
          nextIds[targetIndex],
          nextIds[index],
        ];
        return reorderSections(current, nextIds);
      }, "section_move");
    },
    [commitSiteChange],
  );

  const handleToggleSectionVisible = useCallback(
    (sectionId: string) => {
      const target = siteRef.current.sections.find((s) => s.id === sectionId);
      if (!target) return;
      const nextVisible = !target.visible;
      commitSiteChange(
        (current) =>
          updateSection(current, sectionId, { visible: nextVisible }),
        nextVisible ? "section_show" : "section_hide",
      );
      if (!nextVisible && selection?.sectionId === sectionId) {
        setSelection(null);
        showToast("Section hidden. Bring it back under Sections.");
      }
    },
    [commitSiteChange, selection, showToast],
  );

  const handleDuplicateSectionById = useCallback(
    (sectionId: string) => {
      const prevIds = new Set(siteRef.current.sections.map((s) => s.id));
      const next = commitSiteChange(
        (current) => duplicateSection(current, sectionId),
        "section_duplicate",
      );
      if (next) {
        const created = next.sections.find((s) => !prevIds.has(s.id));
        if (created) {
          setSelection({ kind: "section", sectionId: created.id });
        }
        showToast("Section duplicated");
      }
    },
    [commitSiteChange, showToast],
  );

  const handleDeleteSectionById = useCallback(
    (sectionId: string) => {
      if (siteRef.current.sections.length <= 1) {
        showToast("Keep at least one section on the page");
        return;
      }
      commitSiteChange(
        (current) => removeSection(current, sectionId),
        "section_delete",
      );
      if (selection?.sectionId === sectionId) {
        setSelection(null);
      }
      showToast("Section deleted. Undo with Ctrl+Z.");
    },
    [commitSiteChange, selection, showToast],
  );

  const handleCommitAccent = useCallback(
    (hex: string) => {
      if (hex.toUpperCase() === siteRef.current.theme.accent.toUpperCase()) {
        return;
      }
      commitSiteChange(
        (current) => updateTheme(current, { accent: hex }),
        "theme_accent",
      );
    },
    [commitSiteChange],
  );

  const handleSelectFonts = useCallback(
    (displayFont: SiteFontName, bodyFont: SiteFontName) => {
      if (
        siteRef.current.theme.displayFont === displayFont &&
        siteRef.current.theme.bodyFont === bodyFont
      ) {
        return;
      }
      commitSiteChange(
        (current) => updateTheme(current, { displayFont, bodyFont }),
        "theme_fonts",
      );
    },
    [commitSiteChange],
  );

  const handleSelectCorners = useCallback(
    (corners: CornerStyle) => {
      if (siteRef.current.theme.corners === corners) return;
      commitSiteChange(
        (current) => updateTheme(current, { corners }),
        "theme_corners",
      );
    },
    [commitSiteChange],
  );

  const handleSelectMode = useCallback(
    (mode: "light" | "dark") => {
      const palette = MODE_PALETTES[mode];
      if (siteRef.current.theme.bg.toUpperCase() === palette.bg.toUpperCase()) {
        return;
      }
      commitSiteChange(
        (current) => updateTheme(current, palette),
        "theme_mode",
      );
    },
    [commitSiteChange],
  );

  const handleSelectSectionFromPanel = useCallback((sectionId: string) => {
    setSelection({ kind: "section", sectionId });
    canvasRef.current?.scrollToSection(sectionId);
  }, []);

  const handleSelectImageFromPanel = useCallback(
    (sectionId: string, path: string) => {
      setSelection({ kind: "element", sectionId, path });
      canvasRef.current?.scrollToSection(sectionId);
    },
    [],
  );

  const applyUploadedImageToElement = useCallback(
    (sectionId: string, path: string, url: string, kind: ImageUploadKind) => {
      commitSiteChange((current) => {
        const section = current.sections.find((s) => s.id === sectionId);
        if (!section) return current;
        const nextHtml = mutateSectionHtml(
          document,
          section.html,
          path,
          (el) => {
            el.setAttribute("src", url);
          },
        );
        if (nextHtml === null || nextHtml === section.html) return current;
        return updateSection(current, sectionId, { html: nextHtml });
      }, "image");
      showToast(kind === "profile" ? "Photo updated" : "Image updated");
    },
    [commitSiteChange, showToast],
  );

  const handleReplaceImageFile = useCallback(
    async (
      sectionId: string,
      path: string,
      file: File,
      kind: ImageUploadKind,
    ) => {
      setIsUploadingImage(true);
      try {
        const result = await uploadImageFile(file, kind);
        applyUploadedImageToElement(sectionId, path, result.url, kind);
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : "Unable to upload image.",
        );
      } finally {
        setIsUploadingImage(false);
      }
    },
    [applyUploadedImageToElement, showToast],
  );

  const handleReplaceImageUrl = useCallback(
    async (
      sectionId: string,
      path: string,
      url: string,
      kind: ImageUploadKind,
    ): Promise<boolean> => {
      setIsUploadingImage(true);
      try {
        const result = await importImageFromUrl(url, kind);
        applyUploadedImageToElement(sectionId, path, result.url, kind);
        return true;
      } catch (error) {
        showToast(
          error instanceof Error
            ? error.message
            : "Unable to import image from that link.",
        );
        return false;
      } finally {
        setIsUploadingImage(false);
      }
    },
    [applyUploadedImageToElement, showToast],
  );

  const handleToolbarUploadImageFile = useCallback(
    (file: File) => {
      if (!selection || selection.kind !== "element") return;
      const section = siteRef.current.sections.find(
        (s) => s.id === selection.sectionId,
      );
      if (!section) return;
      const matching = findImagesInSectionHtml(
        document,
        section.id,
        section.name,
        section.html,
      ).find((img) => img.path === selection.path);
      const kind: ImageUploadKind = matching?.kind ?? "project";
      void handleReplaceImageFile(selection.sectionId, selection.path, file, kind);
    },
    [handleReplaceImageFile, selection],
  );

  const handleToolbarImportImageUrl = useCallback(
    async (url: string): Promise<boolean> => {
      if (!selection || selection.kind !== "element") return false;
      const section = siteRef.current.sections.find(
        (s) => s.id === selection.sectionId,
      );
      if (!section) return false;
      const matching = findImagesInSectionHtml(
        document,
        section.id,
        section.name,
        section.html,
      ).find((img) => img.path === selection.path);
      const kind: ImageUploadKind = matching?.kind ?? "project";
      return handleReplaceImageUrl(selection.sectionId, selection.path, url, kind);
    },
    [handleReplaceImageUrl, selection],
  );

  const siteImages: SiteImageInfo[] = useMemo(() => {
    if (typeof document === "undefined") return [];
    return site.sections.flatMap((section) =>
      findImagesInSectionHtml(
        document,
        section.id,
        section.name,
        section.html,
      ),
    );
  }, [site.sections]);

  const applyProfilePhotoUrl = useCallback(
    (url: string) => {
      const existingProfile = siteImages.find((img) => img.kind === "profile");
      if (existingProfile) {
        applyUploadedImageToElement(
          existingProfile.sectionId,
          existingProfile.path,
          url,
          "profile",
        );
        return;
      }

      const targetSection =
        siteRef.current.sections.find((s) =>
          /^(hero|about|profile|bio|practice)$/i.test(s.id),
        ) ??
        siteRef.current.sections.find((s) => s.id !== "header") ??
        siteRef.current.sections[0];

      if (!targetSection) return;

      commitSiteChange((current) => {
        const sec = current.sections.find((s) => s.id === targetSection.id);
        if (!sec) return current;
        const nextHtml = insertProfilePhotoIntoSectionHtml(
          document,
          sec.html,
          url,
          `${current.page.title.split(/[—–|]/)[0]?.trim() || "Profile"} photo`,
        );
        return updateSection(current, sec.id, { html: nextHtml });
      }, "image");
      showToast("Profile photo added");
    },
    [applyUploadedImageToElement, commitSiteChange, showToast, siteImages],
  );

  const handleUploadProfilePhoto = useCallback(
    async (file: File) => {
      setIsUploadingImage(true);
      try {
        const result = await uploadImageFile(file, "profile");
        applyProfilePhotoUrl(result.url);
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : "Unable to upload photo.",
        );
      } finally {
        setIsUploadingImage(false);
      }
    },
    [applyProfilePhotoUrl, showToast],
  );

  const handleImportProfilePhotoUrl = useCallback(
    async (url: string): Promise<boolean> => {
      setIsUploadingImage(true);
      try {
        const result = await importImageFromUrl(url, "profile");
        applyProfilePhotoUrl(result.url);
        return true;
      } catch (error) {
        showToast(
          error instanceof Error
            ? error.message
            : "Unable to import photo from that link.",
        );
        return false;
      } finally {
        setIsUploadingImage(false);
      }
    },
    [applyProfilePhotoUrl, showToast],
  );

  const applyNewProjectImageUrl = useCallback(
    (url: string, alt: string) => {
      const targetSection =
        (selection
          ? siteRef.current.sections.find((s) => s.id === selection.sectionId)
          : null) ??
        siteRef.current.sections.find((s) =>
          /^(work|projects|portfolio|features|gallery|showcase)$/i.test(s.id),
        ) ??
        siteRef.current.sections.find(
          (s) => s.id !== "header" && s.id !== "footer",
        ) ??
        siteRef.current.sections[0];

      if (!targetSection) return;

      commitSiteChange((current) => {
        const sec = current.sections.find((s) => s.id === targetSection.id);
        if (!sec) return current;
        const nextHtml = insertProjectImageIntoSectionHtml(
          document,
          sec.html,
          url,
          alt,
        );
        return updateSection(current, sec.id, { html: nextHtml });
      }, "image");
      showToast("Project image added");
    },
    [commitSiteChange, selection, showToast],
  );

  const handleAddProjectImageFile = useCallback(
    async (file: File) => {
      setIsUploadingImage(true);
      try {
        const result = await uploadImageFile(file, "project");
        const cleanAlt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
        applyNewProjectImageUrl(result.url, cleanAlt || "Project image");
      } catch (error) {
        showToast(
          error instanceof Error ? error.message : "Unable to upload image.",
        );
      } finally {
        setIsUploadingImage(false);
      }
    },
    [applyNewProjectImageUrl, showToast],
  );

  const handleAddProjectImageUrl = useCallback(
    async (url: string): Promise<boolean> => {
      setIsUploadingImage(true);
      try {
        const result = await importImageFromUrl(url, "project");
        applyNewProjectImageUrl(result.url, "Project image");
        return true;
      } catch (error) {
        showToast(
          error instanceof Error
            ? error.message
            : "Unable to import image from that link.",
        );
        return false;
      } finally {
        setIsUploadingImage(false);
      }
    },
    [applyNewProjectImageUrl, showToast],
  );

  const hiddenElements: HiddenElementInfo[] = useMemo(() => {
    if (typeof document === "undefined") return [];
    return site.sections.flatMap((section) =>
      findHiddenElementsInHtml(
        document,
        section.id,
        section.name,
        section.html,
      ),
    );
  }, [site.sections]);

  const selectedSection = selection
    ? site.sections.find((s) => s.id === selection.sectionId) ?? null
    : null;

  const selectedElementLabel = useMemo(() => {
    if (
      typeof document === "undefined" ||
      !selection ||
      selection.kind !== "element" ||
      !selectedSection
    ) {
      return null;
    }
    return (
      inspectElementInSectionHtml(
        document,
        selectedSection.html,
        selection.path,
      )?.label ?? "Item"
    );
  }, [selectedSection, selection]);

  const hasUnpublishedChanges = useMemo(() => {
    if (!isPublished || !publishedSnapshot) return false;
    return JSON.stringify(site) !== JSON.stringify(publishedSnapshot);
  }, [isPublished, publishedSnapshot, site]);

  const ensurePersistedSiteId = useCallback(async (): Promise<string> => {
    if (persistedSiteIdRef.current) {
      return persistedSiteIdRef.current;
    }

    const response = await fetch("/api/sites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draft: siteRef.current }),
    });

    if (!response.ok) {
      throw new Error("Unable to save your site before publishing.");
    }

    const payload = (await response.json()) as {
      site?: { id?: string; updatedAt?: string };
    };
    const createdId = payload.site?.id;
    if (!createdId) {
      throw new Error("Unable to save your site before publishing.");
    }

    persistedSiteIdRef.current = createdId;
    siteIdRef.current = createdId;
    setSiteId(createdId);
    dirtyRef.current = false;
    setSaveStatus("saved");
    lastSavedAtRef.current = payload.site?.updatedAt ?? null;

    if (
      typeof window !== "undefined" &&
      window.location.pathname === "/editor"
    ) {
      window.history.replaceState(null, "", `/editor/${createdId}`);
    }

    return createdId;
  }, []);

  const handlePublishSite = useCallback(
    async (targetSlug: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const persistedId = await ensurePersistedSiteId();
        if (autosaveTimerRef.current) {
          clearTimeout(autosaveTimerRef.current);
          autosaveTimerRef.current = null;
        }

        const response = await fetch(`/api/sites/${persistedId}/publish`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            slug: targetSlug,
            draft: siteRef.current,
          }),
        });

        const data = (await response.json()) as {
          error?: string;
          slug?: string;
          publishedAt?: string;
          draft?: SiteDocument;
          published?: SiteDocument;
        };

        if (!response.ok) {
          return { ok: false, error: data.error ?? "Unable to publish site." };
        }

        const nextDraft = data.draft ?? siteRef.current;
        const nextPublished = data.published ?? nextDraft;
        siteRef.current = nextDraft;
        setSite(nextDraft);
        setSlug(data.slug ?? targetSlug);
        setIsPublished(true);
        setPublishedAt(data.publishedAt ?? new Date().toISOString());
        setPublishedSnapshot(nextPublished);
        dirtyRef.current = false;
        setSaveStatus("saved");
        showToast(`Published at /s/${data.slug ?? targetSlug}`);
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to publish site right now.",
        };
      }
    },
    [ensurePersistedSiteId, showToast],
  );

  const handleUnpublishSite = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    try {
      const persistedId = persistedSiteIdRef.current;
      if (!persistedId) {
        setIsPublished(false);
        setPublishedAt(null);
        setPublishedSnapshot(null);
        return { ok: true };
      }

      const response = await fetch(`/api/sites/${persistedId}/unpublish`, {
        method: "POST",
      });
      const data = (await response.json()) as {
        error?: string;
        slug?: string | null;
      };

      if (!response.ok) {
        return {
          ok: false,
          error: data.error ?? "Unable to unpublish site.",
        };
      }

      setIsPublished(false);
      setPublishedAt(null);
      setPublishedSnapshot(null);
      if (data.slug !== undefined) {
        setSlug(data.slug);
      }
      showToast("Site unpublished — draft is still saved");
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Unable to unpublish site right now.",
      };
    }
  }, [showToast]);

  const handleSaveSiteSettings = useCallback(
    async (input: {
      slug: string;
      title: string;
      description: string;
    }): Promise<{ ok: boolean; error?: string }> => {
      try {
        const persistedId = await ensurePersistedSiteId();
        if (autosaveTimerRef.current) {
          clearTimeout(autosaveTimerRef.current);
          autosaveTimerRef.current = null;
        }
        // Flush any pending draft changes before applying settings so nothing is overwritten.
        if (dirtyRef.current) {
          await performSave();
        }

        const response = await fetch(`/api/sites/${persistedId}/settings`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input),
        });

        const data = (await response.json()) as {
          error?: string;
          slug?: string | null;
          isPublished?: boolean;
          publishedAt?: string | null;
          draft?: SiteDocument;
          published?: SiteDocument | null;
        };

        if (!response.ok) {
          return {
            ok: false,
            error: data.error ?? "Unable to save site settings.",
          };
        }

        if (data.draft) {
          siteRef.current = data.draft;
          setSite(data.draft);
        }
        if (data.slug !== undefined) {
          setSlug(data.slug);
        }
        if (typeof data.isPublished === "boolean") {
          setIsPublished(data.isPublished);
        }
        if (data.publishedAt !== undefined) {
          setPublishedAt(data.publishedAt);
        }
        if (data.published !== undefined) {
          setPublishedSnapshot(data.published);
        }

        showToast("Site settings saved");
        return { ok: true };
      } catch (error) {
        return {
          ok: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to save settings right now.",
        };
      }
    },
    [ensurePersistedSiteId, performSave, showToast],
  );

  const displayName =
    site.page.title.split(/[—–|]/)[0]?.trim() || site.page.title;

  const bodyClass = previewMode
    ? `${styles.body} ${styles.bodyPv}`
    : rightCollapsed
      ? `${styles.body} ${styles.bodyRc}`
      : styles.body;

  return (
    <div className={styles.app}>
      <header className={styles.top}>
        <Link
          href="/dashboard"
          className={styles.logo}
          title="Back to dashboard"
          aria-label="Back to dashboard"
        >
          <span className={styles.logoMark} aria-hidden="true" />
        </Link>
        <div className={styles.siteId}>
          <b>{displayName}</b>
          <span className={styles.saveStatusRow}>
            {buildStatus ? (
              buildStatus
            ) : saveStatus === "saving" ? (
              "Saving…"
            ) : saveStatus === "unsaved" ? (
              "Unsaved changes"
            ) : saveStatus === "error" ? (
              <>
                <span className={styles.saveStatusError}>Save failed</span>
                <button
                  type="button"
                  className={styles.saveRetryBtn}
                  onClick={() => void performSave()}
                >
                  Retry
                </button>
              </>
            ) : isPublished && slug ? (
              <>
                <a
                  href={`/s/${slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.liveLink}
                >
                  /s/{slug}
                </a>
                {hasUnpublishedChanges ? " · unpublished edits" : " · Live"}
              </>
            ) : saveStatus === "saved" ? (
              "Saved"
            ) : (
              "Draft"
            )}
          </span>
        </div>

        <span className={styles.grow} />

        <div className={styles.devs} role="group" aria-label="Preview size">
          <button
            type="button"
            className={viewport === "desktop" ? styles.on : ""}
            aria-label="Desktop preview"
            aria-pressed={viewport === "desktop"}
            title="Desktop"
            onClick={() => setViewport("desktop")}
          >
            <DesktopIcon />
          </button>
          <button
            type="button"
            className={viewport === "mobile" ? styles.on : ""}
            aria-label="Mobile preview"
            aria-pressed={viewport === "mobile"}
            title="Mobile"
            onClick={() => setViewport("mobile")}
          >
            <MobileIcon />
          </button>
        </div>

        <span className={styles.grow} />

        <button
          type="button"
          className={styles.btn}
          disabled={history.length === 0}
          title="Undo (Ctrl+Z)"
          onClick={handleUndo}
        >
          ↶ Undo
        </button>

        <button
          type="button"
          className={styles.credits}
          title={
            aiCredits === 0
              ? "Out of AI edits — click to upgrade"
              : `${aiEditsUsed}/${aiEditsLimit} AI edits used this month`
          }
          onClick={() =>
            openPaywall(aiCredits <= 0 ? "ai_edit_limit" : "pro_feature")
          }
        >
          <span className={styles.creditsDot} aria-hidden="true" />
          {isBuilding
            ? "Building…"
            : isEditing
              ? "Editing…"
              : aiCredits === 0
                ? "0 AI edits left · Upgrade"
                : `${aiCredits} AI edit${aiCredits === 1 ? "" : "s"} left`}
        </button>

        <button
          type="button"
          className={styles.btn}
          onClick={() => {
            setPreviewMode((prev) => {
              const next = !prev;
              if (next) setSelection(null);
              return next;
            });
          }}
        >
          {previewMode ? "Exit preview" : "Preview"}
        </button>

        <button
          type="button"
          className={styles.ib}
          aria-label="Site settings"
          title="Site settings"
          onClick={() => {
            setPublishModalTab("settings");
            setPublishModalOpen(true);
          }}
        >
          <SettingsIcon />
        </button>

        <button
          type="button"
          className={`${styles.btn} ${styles.btnLime}`}
          disabled={isBusy}
          onClick={() => {
            setPublishModalTab("publish");
            setPublishModalOpen(true);
          }}
        >
          {isPublished && hasUnpublishedChanges ? (
            <>
              <span className={styles.publishDot} aria-hidden="true" />
              Publish changes
            </>
          ) : isPublished ? (
            "Published"
          ) : (
            "Publish"
          )}
        </button>

        <button
          type="button"
          className={styles.ib}
          aria-label="Toggle the Look panel"
          title="Toggle panel"
          onClick={() => setRightCollapsed((prev) => !prev)}
        >
          <PanelToggleIcon />
        </button>
      </header>

      <div className={bodyClass}>
        <aside className={styles.left} aria-label="Agent">
          <div className={styles.head}>
            <b>Agent</b>
            <span>edits your page data, never code</span>
          </div>
          <div className={styles.msgs}>
            {messages.map((entry) => {
              if (entry.kind === "user") {
                return (
                  <div key={entry.id} className={styles.msgUser}>
                    {entry.scopeLabel ? (
                      <em className={styles.msgUserScope}>@{entry.scopeLabel}</em>
                    ) : null}
                    {entry.text}
                  </div>
                );
              }
              if (entry.kind === "change") {
                return (
                  <div
                    key={entry.id}
                    className={`${styles.changeCard} ${
                      entry.undone ? styles.changeCardUndone : ""
                    }`}
                  >
                    <header className={styles.changeHead}>
                      <span className={styles.changeHeadMeta}>
                        <span>
                          {entry.undone
                            ? "Undone"
                            : `${entry.changes.length} change${
                                entry.changes.length === 1 ? "" : "s"
                              }`}
                        </span>
                        <span className={styles.changeModel}>{entry.model}</span>
                      </span>
                      {!entry.undone ? (
                        <button
                          type="button"
                          className={styles.changeUndoBtn}
                          onClick={() =>
                            handleUndoChangeCard(entry.id, entry.beforeSite)
                          }
                        >
                          Undo
                        </button>
                      ) : null}
                    </header>
                    {entry.reply ? (
                      <div className={styles.changeReply}>{entry.reply}</div>
                    ) : null}
                    <ul className={styles.changeList}>
                      {entry.changes.map((change, idx) => (
                        <li key={`${change.tool}-${idx}`}>
                          <code>{change.tool}</code>
                          <span>{change.summary}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              }
              if (entry.kind === "brief") {
                return (
                  <div key={entry.id} className={styles.briefCard}>
                    <div className={styles.briefHead}>
                      <b>Design brief</b>
                      <span>{entry.model}</span>
                    </div>
                    <div className={styles.briefBody}>
                      <div className={styles.briefRow}>
                        <span className={styles.briefLabel}>Who it&apos;s for</span>
                        <span>{entry.brief.audience}</span>
                      </div>
                      <div className={styles.briefRow}>
                        <span className={styles.briefLabel}>Visual direction</span>
                        <span>{entry.brief.direction}</span>
                        <div className={styles.briefTokens}>
                          <span
                            className={styles.briefSwatch}
                            style={{ background: entry.brief.theme.bg }}
                            title={`Background ${entry.brief.theme.bg}`}
                          />
                          <span
                            className={styles.briefSwatch}
                            style={{ background: entry.brief.theme.surface }}
                            title={`Surface ${entry.brief.theme.surface}`}
                          />
                          <span
                            className={styles.briefSwatch}
                            style={{ background: entry.brief.theme.accent }}
                            title={`Accent ${entry.brief.theme.accent}`}
                          />
                          <span className={styles.briefFontTag}>
                            {entry.brief.theme.displayFont} /{" "}
                            {entry.brief.theme.bodyFont}
                          </span>
                        </div>
                      </div>
                      <div className={styles.briefRow}>
                        <span className={styles.briefLabel}>
                          Sections ({entry.brief.sections.length})
                        </span>
                        <ul className={styles.briefSections}>
                          {entry.brief.sections.map((section) => {
                            const status =
                              entry.sectionStates[section.id] ?? "pending";
                            const itemClass =
                              status === "done"
                                ? `${styles.briefSectionItem} ${styles.briefSectionItemDone}`
                                : status === "building"
                                  ? `${styles.briefSectionItem} ${styles.briefSectionItemBuilding}`
                                  : styles.briefSectionItem;
                            return (
                              <li key={section.id} className={itemClass}>
                                <span
                                  className={styles.briefDot}
                                  aria-hidden="true"
                                >
                                  {status === "done" ? (
                                    "✓"
                                  ) : status === "building" ? (
                                    <span className={styles.briefDotPulse} />
                                  ) : (
                                    "○"
                                  )}
                                </span>
                                <span>{section.name}</span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  </div>
                );
              }
              if (entry.kind === "error") {
                return (
                  <div key={entry.id} className={styles.errorCard} role="alert">
                    <span>{entry.message}</span>
                    {entry.retryPrompt ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          if (entry.retryMode === "build") {
                            void startAiBuild(
                              entry.retryPrompt!,
                              entry.retryTemplate ?? null,
                            );
                          } else {
                            void startAiEdit(
                              entry.retryPrompt!,
                              entry.retrySelection,
                            );
                          }
                        }}
                      >
                        Try again
                      </button>
                    ) : null}
                  </div>
                );
              }
              return (
                <div
                  key={entry.id}
                  className={styles.msg}
                  style={
                    entry.muted
                      ? { color: "var(--ed-muted)", fontSize: 12.5 }
                      : undefined
                  }
                >
                  {entry.text}
                </div>
              );
            })}

            {isBusy && buildStatus ? (
              <div className={styles.typingRow} role="status">
                <span className={styles.typingDots} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
                <span>{buildStatus}</span>
              </div>
            ) : null}
            <div ref={msgsEndRef} />
          </div>
          <div className={styles.composer}>
            <div className={styles.ctx}>
              {selectedSection ? (
                <>
                  Editing only{" "}
                  <b>
                    @
                    {selection?.kind === "element"
                      ? `${selectedElementLabel ?? "Item"} in ${selectedSection.name}`
                      : selectedSection.name}
                  </b>
                  <button type="button" onClick={() => setSelection(null)}>
                    Clear
                  </button>
                </>
              ) : (
                "Click anything on the page to edit just that, or ask for a change."
              )}
            </div>
            {!isBusy ? (
              <div className={styles.chips}>
                {(selectedSection ? SELECTION_EDIT_CHIPS : PAGE_EDIT_CHIPS).map(
                  (label) => (
                    <button
                      key={label}
                      type="button"
                      className={styles.chip}
                      onClick={() => void startAiEdit(label)}
                    >
                      {label}
                    </button>
                  ),
                )}
              </div>
            ) : null}
            <form className={styles.composerBox} onSubmit={handlePromptSubmit}>
              <input
                type="text"
                value={promptInput}
                disabled={isBusy}
                onChange={(event) => setPromptInput(event.target.value)}
                placeholder={
                  isBuilding
                    ? "Building your site…"
                    : isEditing
                      ? "Applying your edit…"
                      : selectedSection
                        ? `Ask to change @${
                            selection?.kind === "element"
                              ? (selectedElementLabel ?? "item")
                              : selectedSection.name
                          }…`
                        : "Ask for a change…"
                }
                aria-label="Ask the agent for a change"
                autoComplete="off"
              />
              {isBusy ? (
                <button
                  type="button"
                  className={styles.btn}
                  onClick={handleStopAi}
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!promptInput.trim()}
                  className={`${styles.btn} ${styles.btnLime}`}
                >
                  Send
                </button>
              )}
            </form>
          </div>
        </aside>

        <EditorCanvas
          ref={canvasRef}
          site={site}
          initialCss={initialCss}
          tailwindBaseCss={tailwindBaseCss}
          viewport={viewport}
          previewMode={previewMode}
          previewAccent={previewAccent}
          selection={selection}
          isUploadingImage={isUploadingImage}
          onSelect={setSelection}
          onCommitText={handleCommitText}
          onToggleBold={handleToggleBold}
          onToggleItalic={handleToggleItalic}
          onSetAlign={handleSetAlign}
          onSaveLink={handleSaveLink}
          onUploadImageFile={handleToolbarUploadImageFile}
          onImportImageUrl={handleToolbarImportImageUrl}
          onDropImageOnElement={(sectionId, path, file, kind) => {
            void handleReplaceImageFile(sectionId, path, file, kind);
          }}
          onHideElement={handleHideElement}
          onSelectParentSection={() => {
            if (selection) {
              setSelection({ kind: "section", sectionId: selection.sectionId });
            }
          }}
          onMoveSection={(dir) => {
            if (selection) handleMoveSectionById(selection.sectionId, dir);
          }}
          onDuplicateSection={() => {
            if (selection) handleDuplicateSectionById(selection.sectionId);
          }}
          onDeleteSection={() => {
            if (selection) handleDeleteSectionById(selection.sectionId);
          }}
          onHideSection={() => {
            if (selection) handleToggleSectionVisible(selection.sectionId);
          }}
          onUndo={handleUndo}
        />

        <RightPanel
          site={site}
          activeTab={activeTab}
          hiddenElements={hiddenElements}
          siteImages={siteImages}
          isUploadingImage={isUploadingImage}
          onTabChange={setActiveTab}
          onPreviewAccent={setPreviewAccent}
          onCommitAccent={handleCommitAccent}
          onSelectFonts={handleSelectFonts}
          onSelectCorners={handleSelectCorners}
          onSelectMode={handleSelectMode}
          onSelectSection={handleSelectSectionFromPanel}
          onToggleSectionVisible={handleToggleSectionVisible}
          onMoveSection={handleMoveSectionById}
          onDuplicateSection={handleDuplicateSectionById}
          onDeleteSection={handleDeleteSectionById}
          onShowHiddenElement={handleShowHiddenElement}
          onUploadProfilePhoto={(file) => void handleUploadProfilePhoto(file)}
          onImportProfilePhotoUrl={handleImportProfilePhotoUrl}
          onReplaceImageFile={(sectionId, path, file, kind) =>
            void handleReplaceImageFile(sectionId, path, file, kind)
          }
          onReplaceImageUrl={handleReplaceImageUrl}
          onAddProjectImageFile={(file) => void handleAddProjectImageFile(file)}
          onAddProjectImageUrl={handleAddProjectImageUrl}
          onSelectImage={handleSelectImageFromPanel}
        />
      </div>

      <PublishModal
        open={publishModalOpen}
        initialTab={publishModalTab}
        site={site}
        siteId={siteId === SAMPLE_SITE_ID ? null : siteId}
        slug={slug}
        isPublished={isPublished}
        publishedAt={publishedAt}
        hasUnpublishedChanges={hasUnpublishedChanges}
        canManageSite={canManageSite}
        onClose={() => setPublishModalOpen(false)}
        onPublish={handlePublishSite}
        onUnpublish={handleUnpublishSite}
        onSaveSettings={handleSaveSiteSettings}
        onCopyLink={(label) => showToast(label)}
      />

      <PaywallModal
        open={paywallOpen}
        reason={paywallReason}
        plan={initialPlan}
        aiEditsUsed={aiEditsUsed}
        aiEditsLimit={aiEditsLimit}
        onClose={() => setPaywallOpen(false)}
      />

      {toast ? (
        <div className={styles.toast} role="status">
          {toast}
        </div>
      ) : null}
    </div>
  );
}
