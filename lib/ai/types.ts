import type {
  SiteDocument,
  SiteOperation,
  SitePageInfo,
  SiteSection,
  SiteTheme,
} from "@/lib/site/types";

export type BuildInputType = "prompt" | "resume";

export type DesignBriefSection = {
  id: string;
  name: string;
  purpose: string;
};

export type DesignBrief = {
  audience: string;
  direction: string;
  inputType: BuildInputType;
  page: Pick<SitePageInfo, "title" | "description" | "lang">;
  theme: SiteTheme;
  sections: DesignBriefSection[];
};

export type BuildStreamEvent =
  | {
      type: "brief";
      siteId: string;
      traceId: string;
      model: string;
      brief: DesignBrief;
      site: SiteDocument;
    }
  | {
      type: "section_start";
      index: number;
      total: number;
      id: string;
      name: string;
      purpose: string;
    }
  | {
      type: "section_ready";
      index: number;
      total: number;
      section: SiteSection;
    }
  | {
      type: "complete";
      siteId: string;
      traceId: string;
      model: string;
      inputType: BuildInputType;
      sectionCount: number;
      durationMs: number;
    }
  | {
      type: "error";
      message: string;
    };

/**
 * Selection context passed from the editor when the user has clicked a section
 * or a specific element on the page. Chat edits are strictly scoped to this.
 */
export type EditSelectionTarget =
  | {
      kind: "section";
      sectionId: string;
    }
  | {
      kind: "element";
      sectionId: string;
      path: string;
      label: string;
      outerHtml: string;
    };

export type AiEditToolName =
  | "update_section"
  | "add_section"
  | "remove_section"
  | "reorder_sections"
  | "duplicate_section"
  | "update_theme"
  | "update_page_info";

export type AiAppliedChange = {
  tool: AiEditToolName;
  summary: string;
  sectionId?: string;
};

export type AiElementPatch = {
  sectionId: string;
  path: string;
  /** Replacement outerHTML (sanitized), or null when hiding the element. */
  html: string | null;
  hide?: boolean;
};

export type AiEditResponse = {
  siteId: string;
  traceId: string;
  model: string;
  reply: string;
  changes: AiAppliedChange[];
  /** Operations to apply through `applySiteOperation` on the client. */
  operations: SiteOperation[];
  /** Present when an element-level selection was edited. */
  elementPatch: AiElementPatch | null;
  /** Updated site document (when operations were applied server-side). */
  site: SiteDocument;
  sectionsChanged: number;
  creditsRemaining: number;
  durationMs: number;
};
