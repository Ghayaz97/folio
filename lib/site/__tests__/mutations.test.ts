import { describe, expect, it } from "vitest";
import {
  addSection,
  applySiteOperations,
  createSite,
  duplicateSection,
  removeSection,
  reorderSections,
  replaceSite,
  updatePageInfo,
  updateSection,
  updateTheme,
} from "../mutations";
import { SiteMutationError } from "../types";

describe("site mutation functions", () => {
  it("cleans malicious content on createSite and addSection without mutating input", () => {
    const initial = createSite({
      page: { title: "Maya <script>alert(1)</script>" },
      sections: [
        {
          id: "hero",
          name: "Hero <b>bold</b>",
          html: `<h1 onclick="pwn()">Maya</h1><script>alert(1)</script>`,
        },
      ],
    });

    expect(initial.page.title).toBe("Maya");
    expect(initial.sections[0].name).toBe("Hero bold");
    expect(initial.sections[0].html).toBe("<h1>Maya</h1>");

    const withSecond = addSection(initial, {
      id: "hero", // duplicate id should auto-suffix
      name: "Work",
      html: `<iframe src="https://evil.com"></iframe><a href="javascript:alert(1)">Bad</a><p class="p-4">Good</p>`,
    });

    // Immutability check
    expect(initial.sections).toHaveLength(1);
    expect(withSecond.sections).toHaveLength(2);
    expect(withSecond.sections[1].id).toBe("hero-2");
    expect(withSecond.sections[1].html).not.toContain("iframe");
    expect(withSecond.sections[1].html).not.toContain("javascript:");
    expect(withSecond.sections[1].html).toContain('<p class="p-4">Good</p>');
  });

  it("supports updateSection, duplicateSection, reorderSections, and removeSection", () => {
    let site = createSite({
      sections: [
        { id: "hero", name: "Hero", html: "<h1>Hi</h1>" },
        { id: "work", name: "Work", html: "<p>Projects</p>" },
      ],
    });

    site = updateSection(site, "work", {
      name: "Selected work",
      html: `<p onmouseover="x()">Updated</p>`,
      visible: false,
    });
    expect(site.sections[1]).toEqual({
      id: "work",
      name: "Selected work",
      html: "<p>Updated</p>",
      visible: false,
    });

    site = duplicateSection(site, "hero");
    expect(site.sections.map((s) => s.id)).toEqual([
      "hero",
      "hero-copy",
      "work",
    ]);
    expect(site.sections[1].name).toBe("Hero (copy)");

    site = reorderSections(site, ["work", "hero", "hero-copy"]);
    expect(site.sections.map((s) => s.id)).toEqual([
      "work",
      "hero",
      "hero-copy",
    ]);

    site = removeSection(site, "hero-copy");
    expect(site.sections.map((s) => s.id)).toEqual(["work", "hero"]);
  });

  it("cleans theme and page info updates", () => {
    const site = createSite();
    const themed = updateTheme(site, {
      accent: "#0E9F6E",
      bg: "not-a-color",
      displayFont: "Syne",
    });

    expect(themed.theme.accent).toBe("#0E9F6E");
    expect(themed.theme.bg).toBe(site.theme.bg);
    expect(themed.theme.displayFont).toBe("Syne");

    const updatedPage = updatePageInfo(themed, {
      title: "Portfolio",
      ogImage: "https://store.public.blob.vercel-storage.com/og.png",
      showBadge: false,
    });

    expect(updatedPage.page.title).toBe("Portfolio");
    expect(updatedPage.page.ogImage).toBe(
      "https://store.public.blob.vercel-storage.com/og.png",
    );
    expect(updatedPage.page.showBadge).toBe(false);
  });

  it("applies batched operations and replaceSite through the same safety layer", () => {
    const base = createSite();
    const next = applySiteOperations(base, [
      {
        type: "add_section",
        section: { id: "intro", name: "Intro", html: "<p>Hello</p>" },
      },
      {
        type: "update_section",
        sectionId: "intro",
        patch: { html: `<p>Updated</p><script>bad()</script>` },
      },
      {
        type: "update_theme",
        patch: { accent: "#3047F0" },
      },
    ]);

    expect(next.sections[0].html).toBe("<p>Updated</p>");
    expect(next.theme.accent).toBe("#3047F0");

    const replaced = replaceSite({
      ...next,
      sections: [
        {
          id: "injected",
          name: "Injected",
          html: `<a href="javascript:alert(1)">Click</a>`,
          visible: true,
        },
      ],
    });
    expect(replaced.sections[0].html).not.toContain("javascript:");
  });

  it("throws typed SiteMutationError on unknown section IDs or invalid reorders", () => {
    const site = createSite({
      sections: [
        { id: "a", name: "A", html: "<p>A</p>" },
        { id: "b", name: "B", html: "<p>B</p>" },
      ],
    });

    expect(() => updateSection(site, "missing", { name: "X" })).toThrowError(
      SiteMutationError,
    );
    expect(() => removeSection(site, "missing")).toThrowError(SiteMutationError);
    expect(() => reorderSections(site, ["a"])).toThrowError(SiteMutationError);
    expect(() => reorderSections(site, ["a", "a"])).toThrowError(
      SiteMutationError,
    );
    expect(() => reorderSections(site, ["a", "unknown"])).toThrowError(
      SiteMutationError,
    );
  });
});
