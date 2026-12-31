import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { compile } from "tailwindcss";
import { getFontStack, onAccent, type SiteTheme } from "./types";

type TailwindCompiler = Awaited<ReturnType<typeof compile>>;

const FOLIO_THEME_INLINE_CSS = `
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
}
`;

let compilerPromise: Promise<TailwindCompiler> | null = null;

async function readTailwindBaseCss(): Promise<string> {
  const candidates: string[] = [];

  try {
    const req = createRequire(import.meta.url);
    const pkgPath = req.resolve("tailwindcss/package.json");
    candidates.push(path.join(path.dirname(pkgPath), "index.css"));
  } catch {
    // Fall back to resolving relative to process.cwd()
  }

  candidates.push(
    path.join(process.cwd(), "node_modules", "tailwindcss", "index.css"),
  );

  let lastError: unknown = null;
  for (const filePath of candidates) {
    try {
      return await readFile(filePath, "utf8");
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(
    `Unable to locate tailwindcss/index.css: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`,
  );
}

function getCompiler(): Promise<TailwindCompiler> {
  if (!compilerPromise) {
    compilerPromise = (async () => {
      const baseCss = await readTailwindBaseCss();
      return compile(`${baseCss}\n${FOLIO_THEME_INLINE_CSS}`);
    })().catch((error) => {
      compilerPromise = null;
      throw error;
    });
  }
  return compilerPromise;
}

const CLASS_ATTR_RE = /\bclass\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

/**
 * Extracts unique Tailwind utility class candidates from sanitized HTML.
 */
export function extractClassCandidates(html: string): string[] {
  const candidates = new Set<string>();
  CLASS_ATTR_RE.lastIndex = 0;

  let match: RegExpExecArray | null;
  while ((match = CLASS_ATTR_RE.exec(html)) !== null) {
    const raw = match[1] ?? match[2] ?? "";
    for (const token of raw.split(/\s+/)) {
      if (token) {
        candidates.add(token);
      }
    }
  }

  return Array.from(candidates);
}

/**
 * Generates `:root` CSS custom properties and layered base rules for a site's
 * validated theme tokens.
 */
export function buildThemeCss(theme: SiteTheme): string {
  const contrast = onAccent(theme.accent);
  const displayStack = getFontStack(theme.displayFont);
  const bodyStack = getFontStack(theme.bodyFont);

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
}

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

/**
 * Compiles only the Tailwind CSS v4 utilities referenced in `html` together
 * with Tailwind preflight and the site's theme custom properties.
 */
export async function compileSiteCss(
  theme: SiteTheme,
  html: string,
): Promise<string> {
  const compiler = await getCompiler();
  const candidates = extractClassCandidates(html);
  const tailwindCss = compiler.build(candidates);
  const themeCss = buildThemeCss(theme);

  return `${tailwindCss}\n${themeCss}`;
}
