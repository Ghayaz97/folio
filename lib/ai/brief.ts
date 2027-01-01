import {
  cleanPageInfo,
  cleanPlainText,
  cleanSectionId,
  cleanTheme,
  makeUniqueSectionId,
} from "@/lib/site/sanitize";
import {
  DEFAULT_PAGE_INFO,
  DEFAULT_THEME,
  SITE_LIMITS,
  type SiteTheme,
} from "@/lib/site/types";
import type {
  BuildInputType,
  DesignBrief,
  DesignBriefSection,
} from "./types";

const RESUME_SIGNALS = [
  /\b(experience|work history|employment)\b/i,
  /\b(education|university|b\.?s\.?|m\.?s\.?|bachelor|master)\b/i,
  /\b(skills|technologies|certifications)\b/i,
  /\b(20\d{2}\s*[-–—]\s*(20\d{2}|present|current))\b/i,
];

/**
 * Heuristically detects whether a user pasted a resume/CV rather than a short
 * descriptive prompt.
 */
export function inferInputType(prompt: string): BuildInputType {
  const trimmed = prompt.trim();
  const lines = trimmed.split(/\r?\n/).filter((line) => line.trim().length > 0);
  let signalHits = 0;
  for (const pattern of RESUME_SIGNALS) {
    if (pattern.test(trimmed)) {
      signalHits += 1;
    }
  }
  if (signalHits >= 2 || (trimmed.length >= 600 && lines.length >= 6)) {
    return "resume";
  }
  return "prompt";
}

/**
 * Strips leading/trailing Markdown code fences (e.g. ```html ... ```) if a
 * model wraps its response in them.
 */
export function stripCodeFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = /^```(?:[a-zA-Z0-9_-]+)?\s*\r?\n([\s\S]*?)\r?\n?```$/i.exec(
    trimmed,
  );
  if (fenceMatch) {
    return fenceMatch[1].trim();
  }
  return trimmed;
}

/**
 * Removes an outer `<section ...>...</section>` wrapper if the model emitted
 * one despite being asked for inner markup only, since `sectionMarkup` adds
 * the outer `<section>` element automatically.
 */
export function unwrapOuterSectionTag(html: string): string {
  const trimmed = stripCodeFences(html).trim();
  const match = /^<section\b[^>]*>([\s\S]*)<\/section>$/i.exec(trimmed);
  if (!match) return trimmed;
  // Only unwrap if there isn't a closing </section> earlier inside.
  if (match[1].toLowerCase().includes("</section>")) {
    return trimmed;
  }
  return match[1].trim();
}

export type RawBriefPayload = {
  audience?: unknown;
  direction?: unknown;
  inputType?: unknown;
  page?: {
    title?: unknown;
    description?: unknown;
    lang?: unknown;
  };
  theme?: Partial<SiteTheme> & Record<string, unknown>;
  sections?: Array<{
    id?: unknown;
    name?: unknown;
    purpose?: unknown;
  }>;
};

const DEFAULT_SECTIONS: DesignBriefSection[] = [
  {
    id: "header",
    name: "Header",
    purpose: "Site name, navigation links to page sections, and a primary action link.",
  },
  {
    id: "hero",
    name: "Hero",
    purpose: "Main headline, value proposition, and primary call-to-action links.",
  },
  {
    id: "highlights",
    name: "Highlights",
    purpose: "Key work, features, or offerings presented in a clean grid.",
  },
  {
    id: "about",
    name: "About",
    purpose: "Background story, details, and what makes this offering distinct.",
  },
  {
    id: "contact",
    name: "Contact",
    purpose: "Clear next step, email or social links, and closing note.",
  },
];

/**
 * Validates and normalizes raw JSON returned by the design-brief model call
 * into a safe, well-formed `DesignBrief`.
 */
export function normalizeDesignBrief(
  raw: RawBriefPayload,
  originalPrompt: string,
): DesignBrief {
  const audience =
    cleanPlainText(raw.audience, 240) ||
    "Visitors looking to learn more and get in touch.";
  const direction =
    cleanPlainText(raw.direction, 320) ||
    "Clean editorial layout with generous spacing, clear typographic hierarchy, and a single crisp accent color.";

  const inputType: BuildInputType =
    raw.inputType === "resume" || raw.inputType === "prompt"
      ? raw.inputType
      : inferInputType(originalPrompt);

  const cleanedPage = cleanPageInfo(
    {
      title: typeof raw.page?.title === "string" ? raw.page.title : undefined,
      description:
        typeof raw.page?.description === "string"
          ? raw.page.description
          : undefined,
      lang: typeof raw.page?.lang === "string" ? raw.page.lang : undefined,
      showBadge: true,
    },
    DEFAULT_PAGE_INFO,
  );

  const theme = cleanTheme(raw.theme, DEFAULT_THEME);

  const rawSections = Array.isArray(raw.sections) ? raw.sections : [];
  const seenIds = new Set<string>();
  const sections: DesignBriefSection[] = [];

  for (const item of rawSections.slice(0, Math.min(8, SITE_LIMITS.maxSections))) {
    if (!item || typeof item !== "object") continue;
    const name = cleanPlainText(item.name, SITE_LIMITS.maxSectionNameLength);
    if (!name) continue;
    const baseId = cleanSectionId(
      typeof item.id === "string" && item.id.trim() ? item.id : name,
      `section-${sections.length + 1}`,
    );
    const id = makeUniqueSectionId(baseId, seenIds);
    seenIds.add(id);
    const purpose =
      cleanPlainText(item.purpose, 240) || `Present the ${name.toLowerCase()} content clearly.`;
    sections.push({ id, name, purpose });
  }

  return {
    audience,
    direction,
    inputType,
    page: {
      title: cleanedPage.title,
      description: cleanedPage.description,
      lang: cleanedPage.lang,
    },
    theme,
    sections: sections.length >= 2 ? sections : DEFAULT_SECTIONS,
  };
}
