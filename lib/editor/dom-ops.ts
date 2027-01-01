/**
 * Pure helpers for the visual editor: Tailwind class toggles, element paths
 * within a section, and HTML fragment mutations. Every change produced here is
 * then passed through `updateSection` in `lib/site/mutations.ts` so the safety
 * layer cleans it before it ever enters `SiteDocument`.
 */

import type { SiteFontName } from "@/lib/site/types";

export type TextAlign = "left" | "center" | "right";

export type FontPairing = {
  readonly id: string;
  readonly label: string;
  readonly displayFont: SiteFontName;
  readonly bodyFont: SiteFontName;
};

export const FONT_PAIRINGS: readonly FontPairing[] = [
  { id: "modern", label: "Modern", displayFont: "Geist", bodyFont: "Geist" },
  { id: "swiss", label: "Swiss", displayFont: "Inter Tight", bodyFont: "Inter" },
  { id: "editorial", label: "Editorial", displayFont: "Fraunces", bodyFont: "Inter" },
  { id: "tech", label: "Tech", displayFont: "Space Grotesk", bodyFont: "JetBrains Mono" },
  { id: "classic", label: "Classic", displayFont: "EB Garamond", bodyFont: "Karla" },
  { id: "friendly", label: "Friendly", displayFont: "Plus Jakarta Sans", bodyFont: "Plus Jakarta Sans" },
  { id: "bold", label: "Bold", displayFont: "Syne", bodyFont: "Manrope" },
  { id: "studio", label: "Studio", displayFont: "Satoshi", bodyFont: "Satoshi" },
  { id: "elegant", label: "Elegant", displayFont: "Cormorant Garamond", bodyFont: "Manrope" },
  { id: "magazine", label: "Magazine", displayFont: "Playfair Display", bodyFont: "DM Sans" },
];

export const ACCENT_SWATCHES: readonly { name: string; hex: string }[] = [
  { name: "Tomato", hex: "#F2542D" },
  { name: "Cobalt", hex: "#3047F0" },
  { name: "Jade", hex: "#0E9F6E" },
  { name: "Violet", hex: "#7B61FF" },
  { name: "Amber", hex: "#E8A317" },
  { name: "Rose", hex: "#E5487D" },
];

export const MODE_PALETTES = {
  light: {
    bg: "#FBFAF7",
    surface: "#F1EFE9",
    fg: "#141412",
    muted: "#6E6C66",
    line: "#E6E3DC",
  },
  dark: {
    bg: "#0C0C0D",
    surface: "#18181A",
    fg: "#F4F3EF",
    muted: "#9A9893",
    line: "#2A2A2D",
  },
} as const;

export function getThemeMode(bgHex: string): "light" | "dark" {
  if (!/^#[0-9a-fA-F]{6}$/.test(bgHex)) return "light";
  const r = Number.parseInt(bgHex.slice(1, 3), 16);
  const g = Number.parseInt(bgHex.slice(3, 5), 16);
  const b = Number.parseInt(bgHex.slice(5, 7), 16);
  return (r + g + b) / 3 < 110 ? "dark" : "light";
}

/** Marker class added when the user hides an individual element via toolbar. */
export const EDITOR_HIDDEN_CLASS = "hidden!";

const FONT_WEIGHT_CLASSES = new Set([
  "font-thin",
  "font-extralight",
  "font-light",
  "font-normal",
  "font-medium",
  "font-semibold",
  "font-bold",
  "font-extrabold",
  "font-black",
]);

const BOLD_WEIGHT_CLASSES = new Set([
  "font-semibold",
  "font-bold",
  "font-extrabold",
  "font-black",
]);

const TEXT_ALIGN_CLASSES = new Set([
  "text-left",
  "text-center",
  "text-right",
  "text-justify",
]);

function splitClasses(className: string): string[] {
  return className.split(/\s+/).filter(Boolean);
}

export function isBoldClassList(className: string): boolean {
  return splitClasses(className).some((cls) => BOLD_WEIGHT_CLASSES.has(cls));
}

export function isItalicClassList(className: string): boolean {
  return splitClasses(className).includes("italic");
}

export function getAlignFromClassList(className: string): TextAlign {
  const tokens = splitClasses(className);
  if (tokens.includes("text-center")) return "center";
  if (tokens.includes("text-right")) return "right";
  return "left";
}

export function toggleBoldClassList(className: string): string {
  const tokens = splitClasses(className);
  const currentlyBold = tokens.some((cls) => BOLD_WEIGHT_CLASSES.has(cls));
  const filtered = tokens.filter((cls) => !FONT_WEIGHT_CLASSES.has(cls));
  filtered.push(currentlyBold ? "font-normal" : "font-bold");
  return filtered.join(" ");
}

export function toggleItalicClassList(className: string): string {
  const tokens = splitClasses(className);
  const currentlyItalic = tokens.includes("italic");
  const filtered = tokens.filter(
    (cls) => cls !== "italic" && cls !== "not-italic",
  );
  if (!currentlyItalic) {
    filtered.push("italic");
  }
  return filtered.join(" ");
}

export function setAlignClassList(
  className: string,
  align: TextAlign,
): string {
  const tokens = splitClasses(className).filter(
    (cls) => !TEXT_ALIGN_CLASSES.has(cls),
  );
  if (align === "center") tokens.push("text-center");
  else if (align === "right") tokens.push("text-right");
  else tokens.push("text-left");
  return tokens.join(" ");
}

export function hideElementClassList(className: string): string {
  const tokens = splitClasses(className);
  if (!tokens.includes(EDITOR_HIDDEN_CLASS)) {
    tokens.push(EDITOR_HIDDEN_CLASS);
  }
  return tokens.join(" ");
}

export function showElementClassList(className: string): string {
  return splitClasses(className)
    .filter((cls) => cls !== EDITOR_HIDDEN_CLASS)
    .join(" ");
}

export function isHiddenElementClassList(className: string): boolean {
  return splitClasses(className).includes(EDITOR_HIDDEN_CLASS);
}

/**
 * Normalizes a user-entered link value (e.g. `github.com/maya`,
 * `maya@okafor.dev`, `#work`, `https://example.com`) into a valid href string.
 */
const inertDocCache = new WeakMap<Document, Document>();

/**
 * Parses an HTML fragment inside an inert Document (no browsing context),
 * preventing inline event handlers or eager image/resource fetches from
 * executing in the active app document while manipulating editor HTML.
 */
function parseInertFragment(doc: Document, html: string): HTMLDivElement {
  let inert = inertDocCache.get(doc);
  if (!inert) {
    inert =
      typeof doc.implementation?.createHTMLDocument === "function"
        ? doc.implementation.createHTMLDocument("")
        : doc;
    inertDocCache.set(doc, inert);
  }
  const wrapper = inert.createElement("div");
  wrapper.innerHTML = html;
  return wrapper;
}

export function normalizeUserHref(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^(?:https?:\/\/|mailto:|tel:|#)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return `mailto:${trimmed}`;
  }
  return `https://${trimmed}`;
}

/**
 * Computes a deterministic dot-separated element-child path from `root` to
 * `target` (e.g. `"0.2.1"`). Returns `null` if `target` is not inside `root`.
 */
export function getElementPath(root: Element, target: Element): string | null {
  if (target === root) return "";
  const indices: number[] = [];
  let current: Element | null = target;

  while (current && current !== root) {
    const parent: Element | null = current.parentElement;
    if (!parent) return null;
    const index = Array.prototype.indexOf.call(parent.children, current);
    if (index === -1) return null;
    indices.unshift(index);
    current = parent;
  }

  return current === root ? indices.join(".") : null;
}

/**
 * Resolves a dot-separated element-child path back to an `Element` inside
 * `root`. Returns `null` if the path is invalid.
 */
export function resolveElementPath(root: Element, path: string): Element | null {
  if (!path) return root;
  const parts = path.split(".");
  let current: Element = root;

  for (const part of parts) {
    const idx = Number.parseInt(part, 10);
    if (!Number.isInteger(idx) || idx < 0 || idx >= current.children.length) {
      return null;
    }
    current = current.children[idx];
  }

  return current;
}

const INLINE_FORMATTING_TAGS = new Set([
  "EM",
  "I",
  "STRONG",
  "B",
  "U",
  "S",
  "MARK",
  "SUB",
  "SUP",
  "CODE",
  "ABBR",
]);

const EDITABLE_TEXT_TAGS = new Set([
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "P",
  "A",
  "LI",
  "DT",
  "DD",
  "BLOCKQUOTE",
  "FIGCAPTION",
  "SMALL",
  "TIME",
  "ADDRESS",
  "SPAN",
]);

const BLOCK_TEXT_TAGS = new Set([
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "P",
  "LI",
  "DT",
  "DD",
  "BLOCKQUOTE",
  "FIGCAPTION",
  "DIV",
]);

export function supportsTextAlign(tagName: string): boolean {
  return BLOCK_TEXT_TAGS.has(tagName.toUpperCase());
}

function hasDirectText(el: Element): boolean {
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === 3 && (node.textContent ?? "").trim().length > 0) {
      return true;
    }
  }
  return false;
}

/**
 * Given a clicked element inside a `<section>`, decides whether the click
 * targets an editable text/link element or the enclosing section itself.
 */
export function findEditableTarget(
  sectionEl: Element,
  clickedEl: Element,
): Element | null {
  let current: Element | null = clickedEl;

  while (current && current !== sectionEl) {
    const tag = current.tagName.toUpperCase();

    // Decorative icons/dots inside buttons or badges -> bubble up to parent
    if (current.getAttribute("aria-hidden") === "true") {
      current = current.parentElement;
      continue;
    }

    // Inline formatting tags (e.g. <em> inside <h1>) -> bubble up to heading/paragraph
    if (INLINE_FORMATTING_TAGS.has(tag)) {
      current = current.parentElement;
      continue;
    }

    // <span> inside an <a> or <p> or heading -> bubble up to that parent
    if (tag === "SPAN" && current.parentElement && current.parentElement !== sectionEl) {
      const parentTag = current.parentElement.tagName.toUpperCase();
      if (
        parentTag === "A" ||
        parentTag === "P" ||
        /^H[1-6]$/.test(parentTag)
      ) {
        current = current.parentElement;
        continue;
      }
    }

    if (tag === "IMG") {
      return current;
    }

    if (EDITABLE_TEXT_TAGS.has(tag)) {
      // Skip list items that are structural wrappers containing nested block elements
      if (tag === "LI" && !hasDirectText(current)) {
        const hasBlockChild = Array.from(current.children).some((child) =>
          ["DIV", "P", "H1", "H2", "H3", "H4", "ARTICLE", "SECTION"].includes(
            child.tagName.toUpperCase(),
          ),
        );
        if (hasBlockChild) {
          return null;
        }
      }
      return current;
    }

    // A <div> that directly contains text (e.g., status pill badge) is editable
    if (tag === "DIV" && hasDirectText(current)) {
      return current;
    }

    // Otherwise clicking a structural container selects the whole section
    return null;
  }

  return null;
}

const PROFILE_IMAGE_HINT_RE = /\b(avatar|portrait|headshot|profile|founder|author)\b/i;
const PROFILE_SECTION_RE = /^(about|bio|profile|practice|author|intro)$/i;

export function classifyImageElement(
  el: Element,
  sectionId?: string,
): "profile" | "project" {
  const alt = el.getAttribute("alt") ?? "";
  const src = el.getAttribute("src") ?? "";
  const cls = el.getAttribute("class") ?? "";

  if (
    PROFILE_IMAGE_HINT_RE.test(alt) ||
    PROFILE_IMAGE_HINT_RE.test(src) ||
    splitClasses(cls).includes("rounded-full")
  ) {
    return "profile";
  }

  if (sectionId && PROFILE_SECTION_RE.test(sectionId)) {
    return "profile";
  }

  return "project";
}

export function describeElement(el: Element): string {
  const tag = el.tagName.toUpperCase();
  if (tag === "IMG") {
    return classifyImageElement(el) === "profile" ? "Photo" : "Image";
  }
  if (tag === "H1") return "Headline";
  if (tag === "H2" || tag === "H3" || tag === "H4") return "Heading";
  if (tag === "A") return "Link";
  if (tag === "P") return "Paragraph";
  if (tag === "LI") return "Item";
  if (tag === "DT" || tag === "DD") return "Stat";
  if (tag === "SPAN") return "Label";
  return "Text";
}

/**
 * Strips editor-only transient classes/attributes before serializing section
 * HTML back into `updateSection`.
 */
export function cleanEditorArtifacts(root: Element): void {
  const targets = [root, ...Array.from(root.querySelectorAll("*"))];
  for (const el of targets) {
    el.removeAttribute("contenteditable");
    el.removeAttribute("spellcheck");
    el.removeAttribute("data-folio-editing");
    el.classList.remove("folio-ed-hov", "folio-ed-sel", "folio-ed-editing");
    if (el.getAttribute("class") === "") {
      el.removeAttribute("class");
    }
  }
}

export type HiddenElementInfo = {
  sectionId: string;
  sectionName: string;
  path: string;
  label: string;
};

/**
 * Mutates one element inside a section's HTML fragment in an isolated
 * detached container and returns the updated HTML string (ready to pass to
 * `updateSection`).
 */
export function mutateSectionHtml(
  doc: Document,
  sectionHtml: string,
  elementPath: string,
  mutate: (el: Element) => void,
): string | null {
  const wrapper = parseInertFragment(doc, sectionHtml);
  const target = resolveElementPath(wrapper, elementPath);
  if (!target || target === wrapper) return null;
  mutate(target);
  cleanEditorArtifacts(wrapper);
  return wrapper.innerHTML;
}

/**
 * Inspects one element inside a section's HTML fragment by its dot-separated
 * path, returning a human-readable label and its cleaned outerHTML.
 */
export function inspectElementInSectionHtml(
  doc: Document,
  sectionHtml: string,
  elementPath: string,
): { label: string; outerHtml: string } | null {
  const wrapper = parseInertFragment(doc, sectionHtml);
  const target = resolveElementPath(wrapper, elementPath);
  if (!target || target === wrapper) return null;
  cleanEditorArtifacts(target);
  return {
    label: describeElement(target),
    outerHtml: target.outerHTML,
  };
}

/**
 * Replaces one element inside a section's HTML fragment at `elementPath` with
 * `replacementHtml` and returns the updated section HTML string.
 */
export function replaceElementInSectionHtml(
  doc: Document,
  sectionHtml: string,
  elementPath: string,
  replacementHtml: string,
): string | null {
  const wrapper = parseInertFragment(doc, sectionHtml);
  const target = resolveElementPath(wrapper, elementPath);
  if (!target || target === wrapper) return null;

  const template = wrapper.ownerDocument.createElement("template");
  template.innerHTML = replacementHtml.trim();
  if (template.content.childNodes.length === 0) {
    return null;
  }

  target.replaceWith(template.content);
  cleanEditorArtifacts(wrapper);
  return wrapper.innerHTML;
}

export type SiteImageInfo = {
  sectionId: string;
  sectionName: string;
  path: string;
  src: string;
  alt: string;
  kind: "profile" | "project";
};

/**
 * Finds all non-hidden `<img>` elements inside a section's HTML fragment.
 */
export function findImagesInSectionHtml(
  doc: Document,
  sectionId: string,
  sectionName: string,
  sectionHtml: string,
): SiteImageInfo[] {
  const wrapper = parseInertFragment(doc, sectionHtml);
  const results: SiteImageInfo[] = [];

  for (const img of Array.from(wrapper.querySelectorAll("img"))) {
    const cls = img.getAttribute("class") ?? "";
    if (isHiddenElementClassList(cls)) continue;
    const src = img.getAttribute("src") ?? "";
    if (!src) continue;
    const path = getElementPath(wrapper, img);
    if (!path) continue;
    results.push({
      sectionId,
      sectionName,
      path,
      src,
      alt: img.getAttribute("alt") ?? "",
      kind: classifyImageElement(img, sectionId),
    });
  }

  return results;
}

/**
 * Inserts a profile photo `<img>` at the top of a section (typically Hero or
 * About) when the site does not already have a profile photo element.
 */
export function insertProfilePhotoIntoSectionHtml(
  doc: Document,
  sectionHtml: string,
  src: string,
  alt: string,
): string {
  const wrapper = parseInertFragment(doc, sectionHtml);

  const figure = doc.createElement("div");
  figure.setAttribute("class", "mb-6 flex items-center");
  const img = doc.createElement("img");
  img.setAttribute("src", src);
  img.setAttribute("alt", alt || "Profile photo");
  img.setAttribute(
    "class",
    "h-24 w-24 rounded-full border border-line object-cover shadow-sm",
  );
  figure.appendChild(img);

  const heading = wrapper.querySelector("h1, h2");
  if (heading?.parentElement) {
    heading.parentElement.insertBefore(figure, heading);
  } else if (wrapper.firstElementChild) {
    wrapper.firstElementChild.prepend(figure);
  } else {
    wrapper.prepend(figure);
  }

  cleanEditorArtifacts(wrapper);
  return wrapper.innerHTML;
}

/**
 * Inserts a project image `<img>` into a section — preferring the first
 * `<article>` card without an image, otherwise appending a figure in the
 * section container.
 */
export function insertProjectImageIntoSectionHtml(
  doc: Document,
  sectionHtml: string,
  src: string,
  alt: string,
): string {
  const wrapper = parseInertFragment(doc, sectionHtml);
  const inertDoc = wrapper.ownerDocument;

  const imgBox = inertDoc.createElement("div");
  imgBox.setAttribute(
    "class",
    "mb-4 aspect-[16/10] w-full overflow-hidden rounded-2xl border border-line bg-bg",
  );
  const img = inertDoc.createElement("img");
  img.setAttribute("src", src);
  img.setAttribute("alt", alt || "Project image");
  img.setAttribute("class", "h-full w-full object-cover");
  imgBox.appendChild(img);

  const articleWithoutImg = Array.from(wrapper.querySelectorAll("article")).find(
    (article) => !article.querySelector("img"),
  );

  if (articleWithoutImg) {
    articleWithoutImg.prepend(imgBox);
  } else if (wrapper.firstElementChild) {
    const figure = doc.createElement("figure");
    figure.setAttribute("class", "mt-8");
    figure.appendChild(imgBox);
    wrapper.firstElementChild.appendChild(figure);
  } else {
    wrapper.appendChild(imgBox);
  }

  cleanEditorArtifacts(wrapper);
  return wrapper.innerHTML;
}

/**
 * Finds all elements hidden with `EDITOR_HIDDEN_CLASS` across a section's HTML.
 */
export function findHiddenElementsInHtml(
  doc: Document,
  sectionId: string,
  sectionName: string,
  sectionHtml: string,
): HiddenElementInfo[] {
  const wrapper = parseInertFragment(doc, sectionHtml);
  const results: HiddenElementInfo[] = [];

  for (const el of Array.from(wrapper.querySelectorAll("*"))) {
    const cls = el.getAttribute("class") ?? "";
    if (!isHiddenElementClassList(cls)) continue;
    const path = getElementPath(wrapper, el);
    if (!path) continue;
    const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    const label = text ? text.slice(0, 32) : describeElement(el);
    results.push({ sectionId, sectionName, path, label });
  }

  return results;
}
