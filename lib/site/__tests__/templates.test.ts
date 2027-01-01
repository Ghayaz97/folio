import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderSitePage } from "../render";
import { cleanSite } from "../sanitize";
import {
  SITE_TEMPLATES,
  createSiteFromTemplate,
  getSiteTemplate,
  isTemplateId,
} from "../templates";
import { FONT_CATALOG } from "../types";

const PUBLIC_DIR = path.join(process.cwd(), "public");

function extractImgSrcs(html: string): string[] {
  const matches: string[] = [];
  const re = /<img\b[^>]*\bsrc="([^"]+)"/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    matches.push(match[1]);
  }
  return matches;
}

function extractFragmentHrefs(html: string): string[] {
  const matches: string[] = [];
  const re = /<a\b[^>]*\bhref="#([^"]+)"/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    matches.push(match[1]);
  }
  return matches;
}

describe("SITE_TEMPLATES", () => {
  it("exposes portfolio, product, and link-in-bio templates", () => {
    expect(SITE_TEMPLATES.map((t) => t.id)).toEqual([
      "portfolio",
      "product",
      "link-in-bio",
    ]);
    expect(isTemplateId("portfolio")).toBe(true);
    expect(isTemplateId("product")).toBe(true);
    expect(isTemplateId("link-in-bio")).toBe(true);
    expect(isTemplateId("unknown")).toBe(false);
    expect(getSiteTemplate("portfolio").name).toBe("Monograph Portfolio");
  });

  it.each(SITE_TEMPLATES)(
    "$id template has valid theme, local images on disk, working anchors, and renders with zero scripts",
    async (template) => {
      const site = createSiteFromTemplate(template.id);
      const cleaned = cleanSite(site);

      expect(cleaned.version).toBe(1);
      expect(cleaned.sections.length).toBeGreaterThanOrEqual(5);
      expect(Object.keys(FONT_CATALOG)).toContain(cleaned.theme.displayFont);
      expect(Object.keys(FONT_CATALOG)).toContain(cleaned.theme.bodyFont);

      // Every section round-trips cleanly through cleanSite without losing images
      expect(cleaned.sections.map((s) => s.id)).toEqual(
        site.sections.map((s) => s.id),
      );

      const allImagePaths = new Set<string>([template.previewImage]);
      if (cleaned.page.ogImage) {
        allImagePaths.add(cleaned.page.ogImage);
      }

      const sectionIds = new Set(cleaned.sections.map((s) => s.id));

      for (const section of cleaned.sections) {
        expect(section.html.length).toBeGreaterThan(0);
        expect(section.html).not.toContain("images.unsplash.com");
        expect(section.html).not.toMatch(/<script/i);

        for (const src of extractImgSrcs(section.html)) {
          expect(src.startsWith("/templates/")).toBe(true);
          allImagePaths.add(src);
        }

        for (const fragment of extractFragmentHrefs(section.html)) {
          expect(sectionIds.has(fragment)).toBe(true);
        }
      }

      // Every referenced template image exists as a non-empty file in public/
      expect(allImagePaths.size).toBeGreaterThanOrEqual(3);
      for (const imgPath of allImagePaths) {
        const diskPath = path.join(PUBLIC_DIR, imgPath.replace(/^\//, ""));
        expect(existsSync(diskPath)).toBe(true);
        expect(statSync(diskPath).size).toBeGreaterThan(1_000);
      }

      // Renders to a full standalone zero-JS page with compiled CSS
      const rendered = await renderSitePage(cleaned);
      expect(rendered.html).toContain("<!doctype html>");
      expect(rendered.html).not.toMatch(/<script/i);
      expect(rendered.html).not.toContain("images.unsplash.com");
      expect(rendered.css.length).toBeGreaterThan(1_000);
      expect(rendered.fontUrls.length).toBeGreaterThanOrEqual(1);
    },
  );
});
