import { describe, expect, it } from "vitest";
import { createSite, updatePageInfo, updateSection } from "../mutations";
import { renderSitePage } from "../render";
import { createSamplePortfolio } from "../sample-portfolio";
import type { SiteDocument } from "../types";

describe("renderSitePage", () => {
  it("renders the sample portfolio as a zero-JS HTML page with compiled Tailwind CSS", async () => {
    const site = createSamplePortfolio("paper");
    const rendered = await renderSitePage(site);

    expect(rendered.html).toMatch(/^<!doctype html>/i);
    expect(rendered.html).not.toMatch(/<script\b/i);

    // Theme variables & Google Fonts
    expect(rendered.css).toContain("--bg: #FBFAF7;");
    expect(rendered.css).toContain("--accent: #F2542D;");
    expect(rendered.css).toContain("--font-display: 'Fraunces'");
    expect(rendered.html).toContain("fonts.googleapis.com/css2?family=Fraunces");
    expect(rendered.html).toContain("fonts.googleapis.com/css2?family=Inter");

    // Compiled Tailwind utility classes (including responsive & theme tokens)
    expect(rendered.css).toContain(".bg-surface");
    expect(rendered.css).toContain(".text-fg");
    expect(rendered.css).toContain(".bg-accent");
    expect(rendered.css).toContain(".font-display");
    expect(rendered.css).toContain(".md\\:grid-cols-2");

    // Content & Folio badge
    expect(rendered.html).toContain("Maya Okafor");
    expect(rendered.html).toContain("Checkout rebuild");
    expect(rendered.html).toContain("Made with");
  });

  it("compiles arbitrary runtime Tailwind classes that do not exist in app source files", async () => {
    const site = createSite({
      page: { title: "Dynamic classes" },
      sections: [
        {
          id: "dynamic",
          name: "Dynamic",
          html: `<div class="p-[23px] rotate-[17deg] bg-[#123456]">Styled at runtime</div>`,
        },
      ],
    });

    const rendered = await renderSitePage(site);

    expect(rendered.css).toContain("padding: 23px");
    expect(rendered.css).toContain("17deg");
    expect(rendered.css).toContain("#123456");
  });

  it("omits hidden sections and hides the badge when showBadge is false", async () => {
    let site = createSamplePortfolio("studio");
    site = updateSection(site, "experience", { visible: false });
    site = updatePageInfo(site, { showBadge: false });

    const rendered = await renderSitePage(site);

    expect(rendered.html).not.toContain('data-section-id="experience"');
    expect(rendered.html).not.toContain("Halcyon Labs");
    expect(rendered.html).not.toContain("Made with");
  });

  it("defensively cleans raw unsanitized SiteDocument input and escapes metadata", async () => {
    const tampered: SiteDocument = {
      version: 1,
      page: {
        title: `Maya </title><script>alert("title")</script>`,
        description: `" onload="alert(1)`,
        lang: "en",
        ogImage: "https://evil.com/og.png",
        showBadge: false,
      },
      theme: createSite().theme,
      sections: [
        {
          id: "hero",
          name: "Hero",
          html: `<p onclick="alert(1)">Hello</p><script>alert(2)</script><iframe src="https://evil.com"></iframe><a href="javascript:alert(3)">Link</a>`,
          visible: true,
        },
      ],
    };

    const rendered = await renderSitePage(tampered);

    expect(rendered.html).not.toMatch(/<script\b/i);
    expect(rendered.html).not.toMatch(/<iframe\b/i);
    expect(rendered.html).not.toMatch(/\bonclick\s*=/i);
    expect(rendered.html).not.toMatch(/javascript:/i);
    expect(rendered.html).not.toContain("evil.com");
    expect(rendered.html).toContain("&quot; onload=&quot;alert(1)");
    expect(rendered.html).toContain("<p>Hello</p>");
  });
});
