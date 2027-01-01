import sanitizeHtml from "sanitize-html";
import {
  DEFAULT_PAGE_INFO,
  DEFAULT_THEME,
  SITE_LIMITS,
  SiteMutationError,
  isCornerStyle,
  isSiteFontName,
  type NewSectionInput,
  type SiteDocument,
  type SitePageInfo,
  type SiteSection,
  type SiteTheme,
} from "./types";

export type SanitizeOptions = {
  /**
   * Expected Vercel Blob store hostname (e.g. `<store-id>.public.blob.vercel-storage.com`).
   * Defaults to the store configured via `NEXT_PUBLIC_BLOB_HOST` or `BLOB_READ_WRITE_TOKEN`.
   */
  blobStoreHost?: string;
};

const VERCEL_BLOB_HOST_RE = /^[a-z0-9-]+\.public\.blob\.vercel-storage\.com$/;
const BLOB_TOKEN_STORE_RE = /^vercel_blob_rw_([a-z0-9]+)_/i;
const APP_TEMPLATE_IMAGE_PATH_RE =
  /^\/templates\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+\.(?:jpg|jpeg|png|webp|avif)$/i;

const ALLOWED_TAGS: string[] = [
  "div",
  "section",
  "article",
  "aside",
  "header",
  "footer",
  "nav",
  "main",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "p",
  "span",
  "a",
  "ul",
  "ol",
  "li",
  "dl",
  "dt",
  "dd",
  "figure",
  "figcaption",
  "blockquote",
  "pre",
  "code",
  "strong",
  "b",
  "em",
  "i",
  "small",
  "mark",
  "u",
  "s",
  "sub",
  "sup",
  "time",
  "br",
  "hr",
  "img",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "details",
  "summary",
  "address",
  "abbr",
];

/**
 * Tags whose entire subtree (including inner text) must be discarded rather than
 * unwrapped as visible text.
 */
const NON_TEXT_TAGS: string[] = [
  "script",
  "style",
  "textarea",
  "option",
  "optgroup",
  "noscript",
  "iframe",
  "frame",
  "frameset",
  "object",
  "embed",
  "applet",
  "form",
  "input",
  "select",
  "button",
  "fieldset",
  "legend",
  "datalist",
  "output",
  "template",
  "svg",
  "math",
  "title",
  "xmp",
  "portal",
];

const GLOBAL_ATTRIBUTES: string[] = [
  "class",
  "id",
  "role",
  "aria-label",
  "aria-labelledby",
  "aria-describedby",
  "aria-hidden",
  "aria-current",
  "title",
  "lang",
  "dir",
];

const ALLOWED_ATTRIBUTES: Record<string, string[]> = {
  "*": GLOBAL_ATTRIBUTES,
  a: ["href", "target", "rel"],
  img: ["src", "alt", "width", "height", "loading", "decoding"],
  time: ["datetime"],
  details: ["open"],
  th: ["colspan", "rowspan", "scope"],
  td: ["colspan", "rowspan"],
};

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const FRAGMENT_HREF_RE = /^#([a-zA-Z0-9_-][a-zA-Z0-9_.:-]*)?$/;
const SAFE_DOM_ID_RE = /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/;
const POSITIVE_INT_RE = /^[1-9][0-9]{0,4}$/;
const HEX_6_RE = /^#[0-9a-fA-F]{6}$/;
const HEX_3_RE = /^#[0-9a-fA-F]{3}$/;
const BCP47_LANG_RE = /^[a-zA-Z]{2,3}(?:-[a-zA-Z0-9]{2,8}){0,2}$/;

const DANGEROUS_CLASS_RE =
  /(?:url\s*\(|(?:(?:-webkit-)?image-set)\s*\(|expression\s*\(|@import|javascript:|vbscript:|behavior:|-moz-binding|<\/style)/i;
const FORBIDDEN_CLASS_CHARS_RE = /[<>;"`\\]/;

/**
 * UTF-8 byte length that works on the server and in the browser (the editor
 * runs these same functions client-side, where `Buffer` doesn't exist).
 */
const utf8Encoder = new TextEncoder();
function utf8ByteLength(value: string): number {
  return utf8Encoder.encode(value).length;
}

/**
 * Resolves our app's configured Vercel Blob public hostname from options or
 * environment variables (`NEXT_PUBLIC_BLOB_HOST` or `BLOB_READ_WRITE_TOKEN`).
 */
export function getConfiguredBlobStoreHost(
  options?: SanitizeOptions,
): string | null {
  const fromOption = options?.blobStoreHost?.trim().toLowerCase();
  if (fromOption && VERCEL_BLOB_HOST_RE.test(fromOption)) {
    return fromOption;
  }

  if (typeof process !== "undefined") {
    const publicHost = process.env.NEXT_PUBLIC_BLOB_HOST?.trim().toLowerCase();
    if (publicHost && VERCEL_BLOB_HOST_RE.test(publicHost)) {
      return publicHost;
    }

    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (token) {
      const match = BLOB_TOKEN_STORE_RE.exec(token);
      if (match?.[1]) {
        return `${match[1].toLowerCase()}.public.blob.vercel-storage.com`;
      }
    }
  }

  return null;
}

/**
 * Normalizes a URL string by stripping ASCII control characters and surrounding
 * whitespace, preventing bypasses like `java\tscript:alert(1)`.
 */
function normalizeUrlInput(raw: string): string {
  return raw.replace(CONTROL_CHARS_RE, "").trim();
}

/**
 * Returns `true` only for safe navigation links: `https:`, `http:`, `mailto:`,
 * `tel:`, and in-page `#fragment` anchors. Rejects `javascript:`, `vbscript:`,
 * `data:`, `blob:`, protocol-relative URLs (`//...`), and unknown schemes.
 */
export function isSafeHref(raw: string | undefined | null): boolean {
  if (!raw) return false;
  const cleaned = normalizeUrlInput(raw);
  if (!cleaned) return false;

  if (cleaned.startsWith("#")) {
    return FRAGMENT_HREF_RE.test(cleaned);
  }

  if (cleaned.startsWith("//") || cleaned.startsWith("\\\\")) {
    return false;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.hostname.length > 0;
    }
    if (parsed.protocol === "mailto:") {
      return parsed.pathname.length > 0;
    }
    if (parsed.protocol === "tel:") {
      return parsed.pathname.length > 0;
    }
    return false;
  } catch {
    return false;
  }
}

/**
 * Returns `true` only for app-hosted template images (`/templates/...`) or
 * HTTPS images hosted on our own Vercel Blob store. No other image host is
 * permitted.
 */
export function isSafeImageUrl(
  raw: string | undefined | null,
  options?: SanitizeOptions,
): boolean {
  if (!raw) return false;
  const cleaned = normalizeUrlInput(raw);
  if (!cleaned || cleaned.startsWith("//") || cleaned.startsWith("\\\\")) {
    return false;
  }

  if (APP_TEMPLATE_IMAGE_PATH_RE.test(cleaned)) {
    return true;
  }

  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol !== "https:") {
      return false;
    }
    if (parsed.username || parsed.password || parsed.port) {
      return false;
    }

    const host = parsed.hostname.toLowerCase();
    const configuredBlobHost = getConfiguredBlobStoreHost(options);
    if (configuredBlobHost) {
      return host === configuredBlobHost;
    }

    return VERCEL_BLOB_HOST_RE.test(host);
  } catch {
    return false;
  }
}

/**
 * Filters a space-separated class list, preserving Tailwind utility classes
 * (including responsive prefixes and arbitrary values) while blocking CSS
 * exfiltration vectors like `bg-[url(https://evil.com/p.png)]`.
 */
export function cleanClassList(raw: string | undefined): string {
  if (!raw) return "";

  const tokens = raw.split(/\s+/).filter(Boolean);
  const safeTokens: string[] = [];

  for (const token of tokens) {
    if (token.length > 200) continue;
    if (FORBIDDEN_CLASS_CHARS_RE.test(token)) continue;
    const unescaped = token.replace(/\\/g, "");
    if (DANGEROUS_CLASS_RE.test(unescaped)) continue;
    safeTokens.push(token);
  }

  return safeTokens.join(" ");
}

function decodeBasicEntities(text: string): string {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'");
}

/**
 * Strips all HTML tags (and script/style/iframe subtrees) and returns clean
 * plain text capped to `maxLength`.
 */
export function cleanPlainText(raw: unknown, maxLength: number): string {
  if (typeof raw !== "string") return "";

  const stripped = sanitizeHtml(raw, {
    allowedTags: [],
    allowedAttributes: {},
    nonTextTags: NON_TEXT_TAGS,
  });

  return decodeBasicEntities(stripped)
    .replace(CONTROL_CHARS_RE, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

/**
 * Normalizes a section ID into a safe lowercase slug (`a-z`, `0-9`, `-`).
 */
export function cleanSectionId(raw: unknown, fallback = "section"): string {
  const source = typeof raw === "string" ? raw : "";
  const slug = source
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, SITE_LIMITS.maxSectionIdLength);

  return slug || fallback;
}

export function cleanHexColor(raw: unknown, fallback: string): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();

  if (HEX_6_RE.test(trimmed)) {
    return trimmed.toUpperCase();
  }

  if (HEX_3_RE.test(trimmed)) {
    const [r, g, b] = trimmed.slice(1).split("");
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }

  return fallback;
}

export function cleanTheme(
  input: Partial<SiteTheme> | undefined | null,
  fallback: SiteTheme = DEFAULT_THEME,
): SiteTheme {
  const src = input ?? {};
  return {
    bg: cleanHexColor(src.bg, fallback.bg),
    surface: cleanHexColor(src.surface, fallback.surface),
    fg: cleanHexColor(src.fg, fallback.fg),
    muted: cleanHexColor(src.muted, fallback.muted),
    line: cleanHexColor(src.line, fallback.line),
    accent: cleanHexColor(src.accent, fallback.accent),
    displayFont:
      typeof src.displayFont === "string" && isSiteFontName(src.displayFont)
        ? src.displayFont
        : fallback.displayFont,
    bodyFont:
      typeof src.bodyFont === "string" && isSiteFontName(src.bodyFont)
        ? src.bodyFont
        : fallback.bodyFont,
    corners: isCornerStyle(src.corners)
      ? src.corners
      : isCornerStyle(fallback.corners)
        ? fallback.corners
        : "soft",
  };
}

export function cleanPageInfo(
  input: Partial<SitePageInfo> | undefined | null,
  fallback: SitePageInfo = DEFAULT_PAGE_INFO,
  options?: SanitizeOptions,
): SitePageInfo {
  const src = input ?? {};

  const cleanedTitle =
    src.title !== undefined
      ? cleanPlainText(src.title, SITE_LIMITS.maxTitleLength) ||
        fallback.title ||
        DEFAULT_PAGE_INFO.title
      : fallback.title;

  const cleanedDescription =
    src.description !== undefined
      ? cleanPlainText(src.description, SITE_LIMITS.maxDescriptionLength)
      : fallback.description;

  const rawLang = typeof src.lang === "string" ? src.lang.trim() : "";
  const cleanedLang = BCP47_LANG_RE.test(rawLang)
    ? rawLang
    : fallback.lang || DEFAULT_PAGE_INFO.lang;

  let cleanedOgImage = fallback.ogImage;
  if (src.ogImage === null || src.ogImage === "") {
    cleanedOgImage = null;
  } else if (typeof src.ogImage === "string") {
    const normalized = normalizeUrlInput(src.ogImage);
    cleanedOgImage = isSafeImageUrl(normalized, options) ? normalized : null;
  }

  const showBadge =
    typeof src.showBadge === "boolean" ? src.showBadge : fallback.showBadge;

  return {
    title: cleanedTitle,
    description: cleanedDescription,
    lang: cleanedLang,
    ogImage: cleanedOgImage,
    showBadge,
  };
}

/**
 * Sanitizes a single section's HTML fragment using a strict allowlist.
 * Removes scripts, event handlers, iframes, forms, styles, inline SVGs,
 * JavaScript/data links, untrusted external images, and CSS `url(...)` vectors.
 */
export function cleanSectionHtml(
  rawHtml: string,
  options?: SanitizeOptions,
): string {
  if (typeof rawHtml !== "string") return "";

  if (utf8ByteLength(rawHtml) > SITE_LIMITS.maxRawSectionHtmlBytes) {
    throw new SiteMutationError(
      "SECTION_HTML_TOO_LARGE",
      `Section HTML exceeds maximum input size of ${SITE_LIMITS.maxRawSectionHtmlBytes} bytes.`,
    );
  }

  const cleaned = sanitizeHtml(rawHtml, {
    allowedTags: ALLOWED_TAGS,
    allowedAttributes: ALLOWED_ATTRIBUTES,
    allowedSchemes: ["https", "http", "mailto", "tel"],
    allowedSchemesByTag: {
      img: ["https"],
    },
    allowedSchemesAppliedToAttributes: ["href", "src"],
    allowProtocolRelative: false,
    disallowedTagsMode: "discard",
    nonTextTags: NON_TEXT_TAGS,
    enforceHtmlBoundary: false,
    transformTags: {
      "*": (tagName, attribs) => {
        const next: Record<string, string> = { ...attribs };

        if (next.class !== undefined) {
          const safeClasses = cleanClassList(next.class);
          if (safeClasses) {
            next.class = safeClasses;
          } else {
            delete next.class;
          }
        }

        if (next.id !== undefined && !SAFE_DOM_ID_RE.test(next.id.trim())) {
          delete next.id;
        }

        return { tagName, attribs: next };
      },
      a: (tagName, attribs) => {
        const next: Record<string, string> = { ...attribs };
        const normalizedHref = next.href ? normalizeUrlInput(next.href) : "";

        if (!isSafeHref(normalizedHref)) {
          delete next.href;
          delete next.target;
          delete next.rel;
        } else {
          next.href = normalizedHref;

          const isExternalHttp =
            normalizedHref.startsWith("https://") ||
            normalizedHref.startsWith("http://");

          if (next.target !== "_blank" && next.target !== "_self") {
            delete next.target;
          }

          if (isExternalHttp) {
            next.rel = "noopener noreferrer";
          } else {
            delete next.target;
            delete next.rel;
          }
        }

        if (next.class !== undefined) {
          const safeClasses = cleanClassList(next.class);
          if (safeClasses) {
            next.class = safeClasses;
          } else {
            delete next.class;
          }
        }

        if (next.id !== undefined && !SAFE_DOM_ID_RE.test(next.id.trim())) {
          delete next.id;
        }

        return { tagName, attribs: next };
      },
      img: (tagName, attribs) => {
        const next: Record<string, string> = { ...attribs };
        const normalizedSrc = next.src ? normalizeUrlInput(next.src) : "";

        if (!isSafeImageUrl(normalizedSrc, options)) {
          delete next.src;
        } else {
          next.src = normalizedSrc;
        }

        if (next.width !== undefined && !POSITIVE_INT_RE.test(next.width.trim())) {
          delete next.width;
        }
        if (next.height !== undefined && !POSITIVE_INT_RE.test(next.height.trim())) {
          delete next.height;
        }
        if (next.loading !== "lazy" && next.loading !== "eager") {
          next.loading = "lazy";
        }
        if (next.decoding !== "async" && next.decoding !== "sync") {
          next.decoding = "async";
        }
        if (next.alt === undefined) {
          next.alt = "";
        }

        if (next.class !== undefined) {
          const safeClasses = cleanClassList(next.class);
          if (safeClasses) {
            next.class = safeClasses;
          } else {
            delete next.class;
          }
        }

        if (next.id !== undefined && !SAFE_DOM_ID_RE.test(next.id.trim())) {
          delete next.id;
        }

        return { tagName, attribs: next };
      },
    },
    exclusiveFilter: (frame) => {
      if (frame.tag === "img" && !frame.attribs.src) {
        return true;
      }
      return false;
    },
  }).trim();

  if (utf8ByteLength(cleaned) > SITE_LIMITS.maxSectionHtmlBytes) {
    throw new SiteMutationError(
      "SECTION_HTML_TOO_LARGE",
      `Sanitized section HTML exceeds maximum size of ${SITE_LIMITS.maxSectionHtmlBytes} bytes.`,
    );
  }

  return cleaned;
}

export function cleanSection(
  input: NewSectionInput,
  fallbackId = "section",
  options?: SanitizeOptions,
): SiteSection {
  const safeInput =
    input && typeof input === "object" ? input : { name: "Section", html: "" };
  const name =
    cleanPlainText(safeInput.name, SITE_LIMITS.maxSectionNameLength) ||
    "Section";
  const id = cleanSectionId(safeInput.id ?? name, fallbackId);
  const html = cleanSectionHtml(safeInput.html, options);
  const visible =
    typeof safeInput.visible === "boolean" ? safeInput.visible : true;

  return { id, name, html, visible };
}

export function makeUniqueSectionId(
  desiredId: string,
  existingIds: ReadonlySet<string>,
): string {
  const base = cleanSectionId(desiredId);
  if (!existingIds.has(base)) {
    return base;
  }

  let suffix = 2;
  const buildCandidate = (n: number) => {
    const tail = `-${n}`;
    const trimmedBase = base.slice(
      0,
      Math.max(1, SITE_LIMITS.maxSectionIdLength - tail.length),
    );
    return `${trimmedBase}${tail}`;
  };
  while (existingIds.has(buildCandidate(suffix))) {
    suffix += 1;
  }
  return buildCandidate(suffix);
}

/**
 * Cleans and normalizes an entire `SiteDocument`, enforcing every safety rule
 * across page info, theme tokens, section metadata, and section HTML.
 */
export function cleanSite(
  input: {
    page?: Partial<SitePageInfo>;
    theme?: Partial<SiteTheme>;
    sections?: readonly NewSectionInput[];
  },
  options?: SanitizeOptions,
): SiteDocument {
  const rawSections = Array.isArray(input.sections) ? input.sections : [];
  if (rawSections.length > SITE_LIMITS.maxSections) {
    throw new SiteMutationError(
      "MAX_SECTIONS_EXCEEDED",
      `A site cannot have more than ${SITE_LIMITS.maxSections} sections.`,
    );
  }

  const seenIds = new Set<string>();
  const sections: SiteSection[] = rawSections.map((raw, index) => {
    const cleaned = cleanSection(raw, `section-${index + 1}`, options);
    const uniqueId = makeUniqueSectionId(cleaned.id, seenIds);
    seenIds.add(uniqueId);
    return { ...cleaned, id: uniqueId };
  });

  return {
    version: 1,
    page: cleanPageInfo(input.page, DEFAULT_PAGE_INFO, options),
    theme: cleanTheme(input.theme, DEFAULT_THEME),
    sections,
  };
}
