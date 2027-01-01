export type FontCategory = "sans" | "serif" | "mono" | "display";
export type FontProvider = "google" | "fontshare";

export type FontDefinition = {
  readonly category: FontCategory;
  readonly weights: readonly number[];
  readonly provider: FontProvider;
  readonly italic?: boolean;
};

/**
 * Curated font catalog ported from `docs/prototype/editor.html`.
 * Theme font names are strictly validated against this map so untrusted input
 * can never inject arbitrary stylesheet URLs or CSS declarations.
 */
export const FONT_CATALOG = {
  Geist: { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  Inter: { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  "Inter Tight": { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  Fraunces: { category: "serif", weights: [400, 500, 600, 700], provider: "google", italic: true },
  Newsreader: { category: "serif", weights: [400, 500, 600, 700], provider: "google", italic: true },
  "Space Grotesk": { category: "sans", weights: [400, 500, 600, 700], provider: "google" },
  "JetBrains Mono": { category: "mono", weights: [400, 500, 700], provider: "google" },
  "EB Garamond": { category: "serif", weights: [400, 500, 600, 700], provider: "google", italic: true },
  Karla: { category: "sans", weights: [400, 500, 600, 700], provider: "google" },
  "Plus Jakarta Sans": { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  Syne: { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  Manrope: { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  Satoshi: { category: "sans", weights: [400, 500, 700, 900], provider: "fontshare" },
  "Cormorant Garamond": { category: "serif", weights: [400, 500, 600, 700], provider: "google", italic: true },
  "Bebas Neue": { category: "display", weights: [400], provider: "google" },
  "Playfair Display": { category: "serif", weights: [400, 500, 600, 700], provider: "google", italic: true },
  "DM Sans": { category: "sans", weights: [400, 500, 600, 700], provider: "google" },
  "Young Serif": { category: "serif", weights: [400], provider: "google" },
  Figtree: { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  "Instrument Serif": { category: "serif", weights: [400], provider: "google", italic: true },
  "Instrument Sans": { category: "sans", weights: [400, 500, 600, 700], provider: "google" },
  "Bricolage Grotesque": { category: "sans", weights: [400, 600, 800], provider: "google" },
  Unbounded: { category: "display", weights: [400, 500, 800], provider: "google" },
  "DM Serif Display": { category: "serif", weights: [400], provider: "google" },
  Lora: { category: "serif", weights: [400, 500, 600, 700], provider: "google", italic: true },
  Outfit: { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  Sora: { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  Archivo: { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  "Archivo Black": { category: "display", weights: [400], provider: "google" },
  "IBM Plex Sans": { category: "sans", weights: [400, 500, 600, 700], provider: "google" },
  "IBM Plex Mono": { category: "mono", weights: [400, 500, 600, 700], provider: "google" },
  "Work Sans": { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  Onest: { category: "sans", weights: [400, 500, 600, 700, 800], provider: "google" },
  Spectral: { category: "serif", weights: [400, 500, 600, 700], provider: "google", italic: true },
  "Crimson Pro": { category: "serif", weights: [400, 500, 600, 700], provider: "google", italic: true },
} as const satisfies Record<string, FontDefinition>;

export type SiteFontName = keyof typeof FONT_CATALOG;

const FONT_FALLBACK: Record<FontCategory, string> = {
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  display: "system-ui, -apple-system, sans-serif",
  sans: "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
};

export function isSiteFontName(value: string): value is SiteFontName {
  return Object.prototype.hasOwnProperty.call(FONT_CATALOG, value);
}

export function getFontStack(name: SiteFontName): string {
  const def = FONT_CATALOG[name];
  return `'${name}', ${FONT_FALLBACK[def.category]}`;
}

export function getFontStylesheetUrl(name: SiteFontName): string {
  const def: FontDefinition = FONT_CATALOG[name];
  if (def.provider === "fontshare") {
    const slug = name.toLowerCase().replace(/\s+/g, "-");
    return `https://api.fontshare.com/v2/css?f[]=${slug}@${def.weights.join(",")}&display=swap`;
  }

  const family = name.replace(/\s+/g, "+");
  if (def.italic) {
    const tuples = [
      ...def.weights.map((w) => `0,${w}`),
      ...def.weights.map((w) => `1,${w}`),
    ];
    return `https://fonts.googleapis.com/css2?family=${family}:ital,wght@${tuples.join(";")}&display=swap`;
  }

  return `https://fonts.googleapis.com/css2?family=${family}:wght@${def.weights.join(";")}&display=swap`;
}

/**
 * How rounded the site's corners are. Every `rounded-*` utility (except
 * `rounded-full` and `rounded-none`) is scaled by the matching factor, so one
 * theme setting softens or sharpens the whole page without rewriting HTML.
 */
export type CornerStyle = "sharp" | "soft" | "round";

export const CORNER_SCALE: Record<CornerStyle, number> = {
  sharp: 0,
  soft: 1,
  round: 1.6,
};

export function isCornerStyle(value: unknown): value is CornerStyle {
  return value === "sharp" || value === "soft" || value === "round";
}

export type SiteTheme = {
  bg: string;
  surface: string;
  fg: string;
  muted: string;
  line: string;
  accent: string;
  displayFont: SiteFontName;
  bodyFont: SiteFontName;
  corners: CornerStyle;
};

export type ThemePresetId = "paper" | "grid" | "studio";

export const THEME_PRESETS: Record<ThemePresetId, SiteTheme> = {
  paper: {
    bg: "#FBFAF7",
    surface: "#F1EFE9",
    fg: "#141412",
    muted: "#6E6C66",
    line: "#E6E3DC",
    accent: "#F2542D",
    displayFont: "Fraunces",
    bodyFont: "Inter",
    corners: "soft",
  },
  grid: {
    bg: "#EEEDE9",
    surface: "#FFFFFF",
    fg: "#121212",
    muted: "#6B6A66",
    line: "#E4E2DC",
    accent: "#3047F0",
    displayFont: "Geist",
    bodyFont: "Geist",
    corners: "soft",
  },
  studio: {
    bg: "#0C0C0D",
    surface: "#18181A",
    fg: "#F4F3EF",
    muted: "#9A9893",
    line: "#2A2A2D",
    accent: "#D6F76B",
    displayFont: "Syne",
    bodyFont: "Manrope",
    corners: "soft",
  },
};

export const DEFAULT_THEME: SiteTheme = { ...THEME_PRESETS.paper };

/**
 * Computes a legible foreground color (`#111111` or `#FFFFFF`) for text placed
 * on top of `hex`, using WCAG relative luminance.
 */
export function onAccent(hex: string): "#111111" | "#FFFFFF" {
  if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
    return "#FFFFFF";
  }

  const channels = [1, 3, 5].map((offset) => {
    const value = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });

  const luminance =
    0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];

  return luminance > 0.32 ? "#111111" : "#FFFFFF";
}

export type SitePageInfo = {
  title: string;
  description: string;
  lang: string;
  ogImage: string | null;
  showBadge: boolean;
};

export const DEFAULT_PAGE_INFO: SitePageInfo = {
  title: "Untitled site",
  description: "",
  lang: "en",
  ogImage: null,
  showBadge: true,
};

export type SiteSection = {
  id: string;
  name: string;
  html: string;
  visible: boolean;
};

export type SiteDocument = {
  version: 1;
  page: SitePageInfo;
  theme: SiteTheme;
  sections: SiteSection[];
};

export type NewSectionInput = {
  id?: string;
  name: string;
  html: string;
  visible?: boolean;
};

export type SectionPatch = {
  name?: string;
  html?: string;
  visible?: boolean;
};

export type CreateSiteInput = {
  page?: Partial<SitePageInfo>;
  theme?: Partial<SiteTheme>;
  sections?: NewSectionInput[];
};

export type SiteOperation =
  | {
      type: "add_section";
      section: NewSectionInput;
      index?: number;
      afterId?: string;
    }
  | {
      type: "update_section";
      sectionId: string;
      patch: SectionPatch;
    }
  | {
      type: "remove_section";
      sectionId: string;
    }
  | {
      type: "reorder_sections";
      orderedIds: string[];
    }
  | {
      type: "duplicate_section";
      sectionId: string;
    }
  | {
      type: "update_theme";
      patch: Partial<SiteTheme>;
    }
  | {
      type: "update_page_info";
      patch: Partial<SitePageInfo>;
    }
  | {
      type: "replace_site";
      site: SiteDocument;
    };

export type RenderedSite = {
  html: string;
  css: string;
  bodyHtml: string;
  fontUrls: string[];
  site: SiteDocument;
};

export const SITE_LIMITS = {
  maxSections: 30,
  maxSectionHtmlBytes: 64_000,
  maxRawSectionHtmlBytes: 256_000,
  maxSectionNameLength: 80,
  maxSectionIdLength: 64,
  maxTitleLength: 120,
  maxDescriptionLength: 300,
} as const;

export type SiteMutationErrorCode =
  | "SECTION_NOT_FOUND"
  | "INVALID_REORDER"
  | "MAX_SECTIONS_EXCEEDED"
  | "INVALID_INDEX"
  | "SECTION_HTML_TOO_LARGE";

export class SiteMutationError extends Error {
  readonly code: SiteMutationErrorCode;

  constructor(code: SiteMutationErrorCode, message: string) {
    super(message);
    this.name = "SiteMutationError";
    this.code = code;
  }
}
