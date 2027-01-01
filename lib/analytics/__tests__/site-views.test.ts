import { describe, expect, it, vi } from "vitest";
import {
  aggregateSiteViewRows,
  formatSourceLabel,
  normalizePostHogApiHost,
  querySiteViews,
} from "../site-views";

describe("lib/analytics/site-views", () => {
  it("normalizes PostHog ingest subdomains to the Query API host", () => {
    expect(normalizePostHogApiHost("https://us.i.posthog.com")).toBe(
      "https://us.posthog.com",
    );
    expect(normalizePostHogApiHost("https://eu.i.posthog.com/")).toBe(
      "https://eu.posthog.com",
    );
    expect(normalizePostHogApiHost("https://us.posthog.com")).toBe(
      "https://us.posthog.com",
    );
    expect(normalizePostHogApiHost(undefined)).toBe("https://us.posthog.com");
  });

  it("formats raw utm_source and referrer hostnames into clean labels", () => {
    expect(formatSourceLabel("linkedin")).toBe("LinkedIn");
    expect(formatSourceLabel("www.linkedin.com")).toBe("LinkedIn");
    expect(formatSourceLabel("lnkd.in")).toBe("LinkedIn");
    expect(formatSourceLabel("github.com")).toBe("GitHub");
    expect(formatSourceLabel("www.example.org")).toBe("example.org");
    expect(formatSourceLabel("")).toBe("Direct");
    expect(formatSourceLabel(null)).toBe("Direct");
  });

  it("aggregates totals, merges equivalent sources, and caps top sources at 3", () => {
    const result = aggregateSiteViewRows(
      ["site_a", "site_b"],
      [
        ["site_a", "linkedin", 20],
        ["site_a", "www.linkedin.com", 5],
        ["site_a", "github.com", 18],
        ["site_a", "Direct", 12],
        ["site_a", "example.org", 4],
        ["site_other", "Direct", 99],
      ],
    );

    expect(result.site_a).toEqual({
      totalViews: 59,
      topSources: [
        { label: "LinkedIn", views: 25 },
        { label: "GitHub", views: 18 },
        { label: "Direct", views: 12 },
      ],
    });
    expect(result.site_b).toEqual({
      totalViews: 0,
      topSources: [],
    });
    expect(result.site_other).toBeUndefined();
  });

  it("queries last 7 days for Free users and full history for Pro users", async () => {
    const mockFetch = vi.fn(async () =>
      new Response(
        JSON.stringify({
          results: [
            ["site_1", "linkedin", 14],
            ["site_1", "Direct", 6],
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const config = {
      apiHost: "https://us.posthog.com",
      projectId: "999999",
      personalApiKey: "phx_test_key",
    };

    const freeSummary = await querySiteViews(["site_1"], "7d", {
      config,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    const [url, freeInit] = mockFetch.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe("https://us.posthog.com/api/projects/999999/query/");
    expect((freeInit.headers as Record<string, string>).Authorization).toBe(
      "Bearer phx_test_key",
    );
    const freeBody = JSON.parse(String(freeInit.body)) as {
      query: { kind: string; query: string; values: { site_ids: string[] } };
    };
    expect(freeBody.query.kind).toBe("HogQLQuery");
    expect(freeBody.query.query).toContain("INTERVAL 7 DAY");
    expect(freeBody.query.values.site_ids).toEqual(["site_1"]);
    expect(freeSummary).toEqual({
      status: "ok",
      window: "7d",
      windowDays: 7,
      bySiteId: {
        site_1: {
          totalViews: 20,
          topSources: [
            { label: "LinkedIn", views: 14 },
            { label: "Direct", views: 6 },
          ],
        },
      },
    });

    const proSummary = await querySiteViews(["site_1"], "all", {
      config,
      fetchImpl: mockFetch as unknown as typeof fetch,
    });

    const [, proInit] = mockFetch.mock.calls[1] as unknown as [
      string,
      RequestInit,
    ];
    const proBody = JSON.parse(String(proInit.body)) as {
      query: { query: string };
    };
    expect(proBody.query.query).not.toContain("INTERVAL");
    expect(proSummary.window).toBe("all");
    expect(proSummary.windowDays).toBeNull();
    expect(proSummary.bySiteId.site_1.totalViews).toBe(20);
  });

  it("returns unconfigured when credentials are missing and error on HTTP failure", async () => {
    const unconfigured = await querySiteViews(["site_1"], "7d", {
      config: null,
    });
    expect(unconfigured).toEqual({
      status: "unconfigured",
      window: "7d",
      windowDays: 7,
      bySiteId: {},
    });

    const failingFetch = vi.fn(
      async () => new Response("Unauthorized", { status: 401 }),
    );
    const errored = await querySiteViews(["site_1"], "all", {
      config: {
        apiHost: "https://us.posthog.com",
        projectId: "999999",
        personalApiKey: "phx_bad",
      },
      fetchImpl: failingFetch as unknown as typeof fetch,
    });
    expect(errored).toEqual({
      status: "error",
      window: "all",
      windowDays: null,
      bySiteId: {},
    });
  });
});
