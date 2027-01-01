import { compile } from "tailwindcss";
import {
  CORNER_SCALE,
  getFontStack,
  onAccent,
  type SiteTheme,
} from "./types";

/**
 * Environment-agnostic half of the site CSS pipeline. The server feeds it
 * Tailwind's `index.css` read from disk; the editor feeds it the same file
 * (sent down once by the page) so the canvas compiles exactly the CSS the
 * published page will get, instantly, in the browser.
 */

type TailwindCompiler = Awaited<ReturnType<typeof compile>>;

const RADIUS_TOKENS: readonly [string, string][] = [
  ["--radius", "0.25rem"],
  ["--radius-xs", "0.125rem"],
  ["--radius-sm", "0.25rem"],
  ["--radius-md", "0.375rem"],
  ["--radius-lg", "0.5rem"],
  ["--radius-xl", "0.75rem"],
  ["--radius-2xl", "1rem"],
  ["--radius-3xl", "1.5rem"],
  ["--radius-4xl", "2rem"],
];

export const FOLIO_THEME_INLINE_CSS = `
@theme inline {
  --color-bg: var(--bg);
  --color-surface: var(--surface);
  --color-fg: var(--fg);
  --color-muted: var(--muted);
  --color-line: var(--line);
  --color-accent: var(--accent);
  --color-on-accent: var(--on-accent);
  --font-display: var(--font-display);
  --font-body: var(--font-body);
${RADIUS_TOKENS.map(
  ([name, value]) => `  ${name}: calc(${value} * var(--corner-scale, 1));`,
).join("\n")}
}
`;

export type SiteCssCompiler = {
  /** Compiles only the utilities used in `html`, plus preflight and theme. */
  build(theme: SiteTheme, html: string): string;
};

export async function createSiteCssCompiler(
  tailwindBaseCss: string,
): Promise<SiteCssCompiler> {
  const compiler: TailwindCompiler = await compile(
    `${tailwindBaseCss}\n${FOLIO_THEME_INLINE_CSS}`,
  );

  return {
    build(theme, html) {
      const tailwindCss = compiler.build(extractClassCandidates(html));
      return `${tailwindCss}\n${buildThemeCss(theme)}`;
    },
  };
}

const CLASS_ATTR_RE = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

function decodeClassEntities(value: string): string {
  if (!value.includes("&")) return value;
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&quot;|&#34;|&#x22;/gi, '"');
}

/**
 * Extracts unique Tailwind utility class candidates from sanitized HTML.
 * Decodes HTML entities (e.g. `&amp;` from sanitize-html) so Tailwind
 * arbitrary variants like `[&::-webkit-details-marker]:hidden` compile.
 */
export function extractClassCandidates(html: string): string[] {
  const candidates = new Set<string>();
  CLASS_ATTR_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = CLASS_ATTR_RE.exec(html)) !== null) {
    const raw = decodeClassEntities(match[1] ?? match[2] ?? "");
    for (const token of raw.split(/\s+/)) {
      if (token) {
        candidates.add(token);
      }
    }
  }

  return Array.from(candidates);
}

/** Just the `:root` custom properties for a theme (cheap to swap live). */
export function buildThemeVariablesCss(theme: SiteTheme): string {
  const contrast = onAccent(theme.accent);
  const displayStack = getFontStack(theme.displayFont);
  const bodyStack = getFontStack(theme.bodyFont);
  const cornerScale = CORNER_SCALE[theme.corners] ?? 1;

  return `:root {
  --bg: ${theme.bg};
  --surface: ${theme.surface};
  --fg: ${theme.fg};
  --muted: ${theme.muted};
  --line: ${theme.line};
  --accent: ${theme.accent};
  --on-accent: ${contrast};
  --font-display: ${displayStack};
  --font-body: ${bodyStack};
  --corner-scale: ${cornerScale};
}`;
}

/**
 * Generates `:root` CSS custom properties and layered base rules for a site's
 * validated theme tokens.
 */
export function buildThemeCss(theme: SiteTheme): string {
  return `${buildThemeVariablesCss(theme)}

@layer base {
  html {
    scroll-behavior: smooth;
  }

  body {
    background-color: var(--bg);
    color: var(--fg);
    font-family: var(--font-body);
    -webkit-font-smoothing: antialiased;
    text-rendering: optimizeLegibility;
  }

  :focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    html {
      scroll-behavior: auto;
    }

    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
}`;
}
