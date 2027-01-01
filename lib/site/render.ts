import { BODY_CLASS, bodyMarkup, escapeHtml } from "./markup";
import { cleanSite, type SanitizeOptions } from "./sanitize";
import { compileSiteCss } from "./tailwind";
import {
  FONT_CATALOG,
  getFontStylesheetUrl,
  type RenderedSite,
  type SiteDocument,
  type SiteFontName,
} from "./types";

export type RenderSiteOptions = {
  sanitize?: SanitizeOptions;
  /**
   * Optional server-only snippet injected right before `</body>` (reserved for
   * the lightweight published-site view counter in a later step).
   */
  bodyEndHtml?: string;
  /**
   * Optional plan-enforced override for whether the "Made with Folio" badge is
   * rendered. When omitted, falls back to `site.page.showBadge`.
   */
  showBadge?: boolean;
};

export { escapeHtml };

function escapeStyleContent(css: string): string {
  return css.replace(/<\/style/gi, "<\\/style");
}

function buildFontHeadTags(fonts: readonly SiteFontName[]): {
  tags: string;
  urls: string[];
} {
  const uniqueFonts = Array.from(new Set(fonts));
  const urls = uniqueFonts.map((font) => getFontStylesheetUrl(font));

  const hasGoogle = uniqueFonts.some(
    (font) => FONT_CATALOG[font].provider === "google",
  );
  const hasFontshare = uniqueFonts.some(
    (font) => FONT_CATALOG[font].provider === "fontshare",
  );

  const lines: string[] = [];
  if (hasGoogle) {
    lines.push(`<link rel="preconnect" href="https://fonts.googleapis.com">`);
    lines.push(
      `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`,
    );
  }
  if (hasFontshare) {
    lines.push(`<link rel="preconnect" href="https://api.fontshare.com">`);
  }
  for (const url of urls) {
    lines.push(`<link rel="stylesheet" href="${escapeHtml(url)}">`);
  }

  return { tags: lines.join("\n    "), urls };
}

/**
 * Turns a saved `SiteDocument` into a complete, standalone, zero-JavaScript
 * HTML5 page with compiled Tailwind CSS v4 styles and theme tokens.
 *
 * Always runs `cleanSite` defensively before rendering.
 */
export async function renderSitePage(
  site: SiteDocument,
  options?: RenderSiteOptions,
): Promise<RenderedSite> {
  const cleaned = cleanSite(site, options?.sanitize);
  const effectiveSite =
    options?.showBadge !== undefined
      ? {
          ...cleaned,
          page: { ...cleaned.page, showBadge: options.showBadge },
        }
      : cleaned;
  const bodyHtml = bodyMarkup(effectiveSite);

  const css = await compileSiteCss(
    cleaned.theme,
    `<body class="${BODY_CLASS}">${bodyHtml}</body>`,
  );
  const { tags: fontTags, urls: fontUrls } = buildFontHeadTags([
    cleaned.theme.displayFont,
    cleaned.theme.bodyFont,
  ]);

  const title = escapeHtml(cleaned.page.title);
  const description = escapeHtml(cleaned.page.description);
  const lang = escapeHtml(cleaned.page.lang);

  const metaLines: string[] = [
    `<meta charset="utf-8">`,
    `<meta name="viewport" content="width=device-width, initial-scale=1">`,
    `<title>${title}</title>`,
  ];

  if (cleaned.page.description) {
    metaLines.push(`<meta name="description" content="${description}">`);
  }

  metaLines.push(`<meta property="og:type" content="website">`);
  metaLines.push(`<meta property="og:title" content="${title}">`);

  if (cleaned.page.description) {
    metaLines.push(
      `<meta property="og:description" content="${description}">`,
    );
  }
  if (cleaned.page.ogImage) {
    metaLines.push(
      `<meta property="og:image" content="${escapeHtml(cleaned.page.ogImage)}">`,
    );
  }

  metaLines.push(
    `<meta name="twitter:card" content="${cleaned.page.ogImage ? "summary_large_image" : "summary"}">`,
  );
  metaLines.push(`<meta name="twitter:title" content="${title}">`);
  if (cleaned.page.description) {
    metaLines.push(
      `<meta name="twitter:description" content="${description}">`,
    );
  }
  if (cleaned.page.ogImage) {
    metaLines.push(
      `<meta name="twitter:image" content="${escapeHtml(cleaned.page.ogImage)}">`,
    );
  }

  const bodyEnd = options?.bodyEndHtml ? `\n${options.bodyEndHtml}` : "";

  const html = `<!doctype html>
<html lang="${lang}">
  <head>
    ${metaLines.join("\n    ")}
    ${fontTags}
    <style>${escapeStyleContent(css)}</style>
  </head>
  <body class="${BODY_CLASS}">
    ${bodyHtml}${bodyEnd}
  </body>
</html>`;

  return {
    html,
    css,
    bodyHtml,
    fontUrls,
    site: cleaned,
  };
}
