import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NextRequest } from "next/server";
import { createSite } from "@/lib/site/mutations";

const mockGetPublishedSiteBySlug = vi.hoisted(() => vi.fn());
const mockGetUserPlanFromClerk = vi.hoisted(() => vi.fn());

vi.mock("@/lib/db/sites", () => ({
  getPublishedSiteBySlug: mockGetPublishedSiteBySlug,
}));

vi.mock("@/lib/billing", () => ({
  getUserPlanFromClerk: mockGetUserPlanFromClerk,
}));

import { GET } from "../route";

describe("GET /s/[slug]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUserPlanFromClerk.mockResolvedValue("free");
  });

  it("returns a zero-JS 404 HTML page when the site is missing or unpublished", async () => {
    mockGetPublishedSiteBySlug.mockResolvedValueOnce(null);

    const response = await GET({} as NextRequest, {
      params: Promise.resolve({ slug: "missing-site" }),
    });

    expect(response.status).toBe(404);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expect(response.headers.get("Content-Security-Policy")).toContain(
      "script-src 'none'",
    );
    const html = await response.text();
    expect(html).not.toMatch(/<script\b/i);
    expect(html).toContain("Site not found");
  });

  it("renders the published site with the badge for Free owners and only the nonced view-counter script", async () => {
    const published = createSite({
      page: {
        title: "Mei-Ling Zhou — Kiln No. 7",
        description: "Small-batch stoneware pottery in Bellingham, WA.",
      },
      sections: [
        {
          id: "hero",
          name: "Hero",
          html: `<div class="p-8"><h1>Kiln No. 7</h1></div>`,
        },
      ],
    });

    mockGetPublishedSiteBySlug.mockResolvedValueOnce({
      id: "site_1",
      userId: "user_free_1",
      slug: "kiln-no-7",
      published,
      publishedAt: "2027-01-01T12:00:00.000Z",
    });
    mockGetUserPlanFromClerk.mockResolvedValueOnce("free");

    const response = await GET({} as NextRequest, {
      params: Promise.resolve({ slug: "kiln-no-7" }),
    });

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toContain("text/html");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(mockGetUserPlanFromClerk).toHaveBeenCalledWith("user_free_1");

    const csp = response.headers.get("Content-Security-Policy") ?? "";
    const nonceMatch = /script-src 'nonce-([a-z0-9]+)'/i.exec(csp);
    expect(nonceMatch).not.toBeNull();
    const nonce = nonceMatch![1];

    const html = await response.text();
    expect(html).toContain("<title>Mei-Ling Zhou — Kiln No. 7</title>");
    expect(html).toContain(
      '<meta property="og:description" content="Small-batch stoneware pottery in Bellingham, WA.">',
    );
    expect(html).toContain("Kiln No. 7");
    expect(html).toContain("Made with");

    // Exactly one <script> tag, matching the CSP nonce, posting to /api/views.
    const scripts = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) ?? [];
    expect(scripts).toHaveLength(1);
    expect(scripts[0]).toContain(`nonce="${nonce}"`);
    expect(scripts[0]).toContain("/api/views");
    expect(scripts[0]).toContain('"kiln-no-7"');

    // Never loads Next.js, Clerk, or PostHog bundles.
    expect(html).not.toContain("/_next/");
    expect(html).not.toContain("clerk");
    expect(html).not.toContain("posthog");
  });

  it("omits the Made with Folio badge on published pages owned by Pro users", async () => {
    const published = createSite({
      page: {
        title: "Pro Portfolio",
        description: "Owned by a Pro subscriber.",
        showBadge: true,
      },
      sections: [
        {
          id: "hero",
          name: "Hero",
          html: `<div class="p-8"><h1>Pro Portfolio</h1></div>`,
        },
      ],
    });

    mockGetPublishedSiteBySlug.mockResolvedValueOnce({
      id: "site_2",
      userId: "user_pro_1",
      slug: "pro-portfolio",
      published,
      publishedAt: "2027-01-01T12:00:00.000Z",
    });
    mockGetUserPlanFromClerk.mockResolvedValueOnce("pro");

    const response = await GET({} as NextRequest, {
      params: Promise.resolve({ slug: "pro-portfolio" }),
    });

    expect(response.status).toBe(200);
    expect(mockGetUserPlanFromClerk).toHaveBeenCalledWith("user_pro_1");
    const html = await response.text();
    expect(html).toContain("Pro Portfolio");
    expect(html).not.toContain("Made with");
  });
});
