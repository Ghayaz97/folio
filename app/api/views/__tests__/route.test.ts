import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockGetPublishedSiteBySlug, mockCaptureSiteViewEvent } = vi.hoisted(
  () => ({
    mockGetPublishedSiteBySlug: vi.fn(),
    mockCaptureSiteViewEvent: vi.fn(),
  }),
);

vi.mock("@/lib/db/sites", () => ({
  getPublishedSiteBySlug: mockGetPublishedSiteBySlug,
}));

vi.mock("@/lib/events.server", () => ({
  captureSiteViewEvent: mockCaptureSiteViewEvent,
}));

import { POST } from "../route";

describe("POST /api/views", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("records site_viewed with site_id, slug, utm_source, and cleaned external referrer", async () => {
    mockGetPublishedSiteBySlug.mockResolvedValueOnce({
      id: "site_abc",
      slug: "maya-okafor",
    });

    const request = new Request("https://folio.site/api/views", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        host: "folio.site",
      },
      body: JSON.stringify({
        slug: "maya-okafor",
        utm_source: "LinkedIn",
        referrer: "https://www.linkedin.com/feed/update/123",
      }),
    });

    const response = await POST(request);
    expect(response.status).toBe(204);
    expect(mockCaptureSiteViewEvent).toHaveBeenCalledTimes(1);
    expect(mockCaptureSiteViewEvent).toHaveBeenCalledWith(
      {
        site_id: "site_abc",
        slug: "maya-okafor",
        source: "linkedin",
        referrer: "www.linkedin.com",
      },
      expect.objectContaining({
        distinctId: expect.stringMatching(/^viewer:/),
      }),
    );
  });

  it("drops same-host referrers and ignores unpublished slugs", async () => {
    mockGetPublishedSiteBySlug.mockResolvedValueOnce(null);

    const missingReq = new Request("https://folio.site/api/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: "unpublished-site" }),
    });
    const missingRes = await POST(missingReq);
    expect(missingRes.status).toBe(204);
    expect(mockCaptureSiteViewEvent).not.toHaveBeenCalled();

    mockGetPublishedSiteBySlug.mockResolvedValueOnce({
      id: "site_abc",
      slug: "maya-okafor",
    });
    const selfRefReq = new Request("https://folio.site/api/views", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        host: "folio.site",
      },
      body: JSON.stringify({
        slug: "maya-okafor",
        referrer: "https://folio.site/dashboard",
      }),
    });
    await POST(selfRefReq);
    expect(mockCaptureSiteViewEvent).toHaveBeenCalledWith(
      {
        site_id: "site_abc",
        slug: "maya-okafor",
        source: null,
        referrer: null,
      },
      expect.any(Object),
    );
  });
});
