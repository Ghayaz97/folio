import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import {
  createSiteCssCompiler,
  type SiteCssCompiler,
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

let compilerPromise: Promise<SiteCssCompiler> | null = null;

/**
 * Reads Tailwind's self-contained `index.css` (theme + preflight + utilities
 * layer). Server-only; the editor page passes the result to the browser.
 */
export async function readTailwindBaseCss(): Promise<string> {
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

function getCompiler(): Promise<SiteCssCompiler> {
  if (!compilerPromise) {
    compilerPromise = readTailwindBaseCss()
      .then(createSiteCssCompiler)
      .catch((error) => {
        compilerPromise = null;
        throw error;
      });
  }
  return compilerPromise;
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
  return compiler.build(theme, html);
}
