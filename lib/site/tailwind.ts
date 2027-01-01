import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { compile } from "tailwindcss";
import {
  buildThemeCss,
  extractClassCandidates,
  FOLIO_THEME_INLINE_CSS,
} from "./tailwind-core";
import type { SiteTheme } from "./types";

export {
  FOLIO_THEME_INLINE_CSS,
  buildThemeCss,
  buildThemeVariablesCss,
  createSiteCssCompiler,
  extractClassCandidates,
  type SiteCssCompiler,
} from "./tailwind-core";

const MAX_CSS_CACHE_ENTRIES = 200;

let baseCssPromise: Promise<string> | null = null;
const compiledUtilitiesCache = new Map<string, string>();

/**
 * Reads Tailwind's self-contained `index.css` (theme + preflight + utilities
 * layer) and caches it in memory. Server-only; the editor page passes the
 * result to the browser.
 */
export async function readTailwindBaseCss(): Promise<string> {
  if (!baseCssPromise) {
    baseCssPromise = (async () => {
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
    })().catch((error) => {
      baseCssPromise = null;
      throw error;
    });
  }

  return baseCssPromise;
}

function getCachedUtilities(key: string): string | undefined {
  const hit = compiledUtilitiesCache.get(key);
  if (hit !== undefined) {
    // Refresh LRU order.
    compiledUtilitiesCache.delete(key);
    compiledUtilitiesCache.set(key, hit);
  }
  return hit;
}

function setCachedUtilities(key: string, css: string): void {
  if (compiledUtilitiesCache.has(key)) {
    compiledUtilitiesCache.delete(key);
  } else if (compiledUtilitiesCache.size >= MAX_CSS_CACHE_ENTRIES) {
    const oldestKey = compiledUtilitiesCache.keys().next().value;
    if (oldestKey !== undefined) {
      compiledUtilitiesCache.delete(oldestKey);
    }
  }
  compiledUtilitiesCache.set(key, css);
}

/**
 * Compiles only the Tailwind CSS v4 utilities referenced in `html` together
 * with Tailwind preflight and the site's theme custom properties.
 *
 * Uses a fresh Tailwind v4 compiler per cache miss (behind a bounded LRU cache
 * keyed by sorted candidate tokens) because Tailwind v4's `compiler.build()` is
 * additive and reusing a singleton leaks CSS across tenants and grows memory
 * unboundedly.
 */
export async function compileSiteCss(
  theme: SiteTheme,
  html: string,
): Promise<string> {
  const sortedCandidates = extractClassCandidates(html).sort();
  const cacheKey = createHash("sha256")
    .update(sortedCandidates.join("\n"))
    .digest("hex");

  let tailwindCss = getCachedUtilities(cacheKey);
  if (tailwindCss === undefined) {
    const baseCss = await readTailwindBaseCss();
    const compiler = await compile(`${baseCss}\n${FOLIO_THEME_INLINE_CSS}`);
    tailwindCss = compiler.build(sortedCandidates);
    setCachedUtilities(cacheKey, tailwindCss);
  }

  return `${tailwindCss}\n${buildThemeCss(theme)}`;
}
