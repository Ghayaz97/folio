import type { SiteDocument } from "./types";

/**
 * Markup shared by the published-page renderer (server) and the editor canvas
 * (browser). Pure string helpers only — no Node or DOM APIs.
 */

export const BODY_CLASS =
  "bg-bg text-fg font-body antialiased selection:bg-accent selection:text-on-accent";

export const BADGE_HTML = `<footer class="border-t border-line py-8 px-6 text-center text-xs text-muted">
  <span>Made with <a href="https://folio.site" target="_blank" rel="noopener noreferrer" class="underline underline-offset-4 hover:text-fg transition-colors">Folio</a></span>
</footer>`;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Wraps one section's (already cleaned) HTML in its `<section>` element.
 * `innerHtml` lets the editor pass an annotated copy of the section HTML.
 */
export function sectionMarkup(
  section: { id: string; name: string },
  innerHtml: string,
): string {
  const id = escapeHtml(section.id);
  return `<section id="${id}" data-section-id="${id}" data-section-name="${escapeHtml(
    section.name,
  )}">\n${innerHtml}\n</section>`;
}

/** The `<body>` contents of a page: visible sections, then the badge. */
export function bodyMarkup(
  site: SiteDocument,
  transformSectionHtml: (html: string) => string = (html) => html,
): string {
  const sections = site.sections
    .filter((section) => section.visible)
    .map((section) => sectionMarkup(section, transformSectionHtml(section.html)))
    .join("\n");

  const main = `<main class="min-h-screen">\n${sections}\n</main>`;
  return site.page.showBadge ? `${main}\n${BADGE_HTML}` : main;
}
