import type { GenerateContentResponse } from "@google/genai";
import { describe, expect, it, vi } from "vitest";
import { createSite } from "@/lib/site/mutations";
import { FAST_GEMINI_MODEL, type TracedGenerateContentParams } from "../client";
import { runSiteEdit, type TrackAiEditPayload } from "../edit-site";

function fakeResponse(text: string): GenerateContentResponse {
  return { text } as GenerateContentResponse;
}

function makeSampleSite() {
  return createSite({
    page: {
      title: "Maya Okafor — Frontend Engineer",
      description: "Portfolio of Maya Okafor.",
      lang: "en",
      showBadge: true,
    },
    theme: {
      bg: "#FBFAF7",
      surface: "#F1EFE9",
      fg: "#141412",
      muted: "#6E6C66",
      line: "#E6E3DC",
      accent: "#F2542D",
      displayFont: "Fraunces",
      bodyFont: "Inter",
      corners: "soft",
    },
    sections: [
      {
        id: "hero",
        name: "Hero",
        html: '<div class="py-16"><h1 class="font-display text-5xl text-fg">Maya Okafor</h1><p class="mt-4 text-muted">Frontend engineer in Lisbon.</p></div>',
      },
      {
        id: "work",
        name: "Work",
        html: '<div class="py-16"><h2 class="font-display text-3xl text-fg">Selected work</h2></div>',
      },
      {
        id: "contact",
        name: "Contact",
        html: '<div class="py-12"><a href="mailto:maya@okafor.dev">Email me</a></div>',
      },
    ],
  });
}

describe("lib/ai/edit-site", () => {
  it("uses the faster Gemini model, applies only requested site-function changes, sanitizes HTML, and tracks the edit", async () => {
    const calls: TracedGenerateContentParams[] = [];
    const tracked: TrackAiEditPayload[] = [];

    const mockClient = {
      generateContent: vi.fn(async (params: TracedGenerateContentParams) => {
        calls.push(params);
        return fakeResponse(
          JSON.stringify({
            reply: "Switched to dark mode and updated the hero headline.",
            changes: [
              {
                tool: "update_theme",
                summary: "Theme: switched to dark mode with emerald accent",
                theme: {
                  bg: "#0C0C0D",
                  surface: "#18181A",
                  fg: "#F4F3EF",
                  accent: "#0E9F6E",
                },
              },
              {
                tool: "update_section",
                summary: "Hero: made the headline punchier",
                sectionId: "hero",
                html: '<section id="hero"><div class="py-16"><h1 class="font-display text-6xl text-fg" onclick="evil()">Maya builds fast web apps</h1><script>alert(1)</script></div></section>',
              },
            ],
          }),
        );
      }),
    };

    const initialSite = makeSampleSite();
    const result = await runSiteEdit({
      instruction: "Make it darker with a green accent and punchier hero headline",
      site: initialSite,
      siteId: "site_abc",
      userId: "user_123",
      creditsRemaining: 10,
      traceId: "trace_edit_1",
      client: mockClient,
      trackEdit: async (payload) => {
        tracked.push(payload);
      },
    });

    // Uses the faster Gemini model and traces in PostHog LLM analytics.
    expect(calls).toHaveLength(1);
    expect(calls[0].model).toBe(FAST_GEMINI_MODEL);
    expect(calls[0].posthogDistinctId).toBe("user_123");
    expect(calls[0].posthogTraceId).toBe("trace_edit_1");
    expect(calls[0].posthogProperties?.step).toBe("chat_edit");
    expect(calls[0].posthogProperties?.scope).toBe("page");

    // Applies only requested changes and leaves untouched sections intact.
    expect(result.changes).toHaveLength(2);
    expect(result.site.theme.bg).toBe("#0C0C0D");
    expect(result.site.theme.accent).toBe("#0E9F6E");
    expect(result.site.theme.displayFont).toBe("Fraunces");
    expect(result.site.sections[0].html).toContain("Maya builds fast web apps");
    expect(result.site.sections[0].html).not.toContain("<script>");
    expect(result.site.sections[0].html).not.toContain("onclick");
    expect(result.site.sections[1].html).toBe(initialSite.sections[1].html);
    expect(result.site.sections[2].html).toBe(initialSite.sections[2].html);

    // Tracks the applied AI edit and decrements credits.
    expect(result.sectionsChanged).toBe(1);
    expect(result.creditsRemaining).toBe(9);
    expect(tracked).toHaveLength(1);
    expect(tracked[0]).toMatchObject({
      siteId: "site_abc",
      model: FAST_GEMINI_MODEL,
      sectionsChanged: 1,
      sectionCount: 3,
      creditsRemaining: 9,
      userId: "user_123",
    });
  });

  it("enforces section selection scope by blocking out-of-scope theme and other-section operations", async () => {
    const initialSite = makeSampleSite();
    const mockClient = {
      generateContent: vi.fn(async () =>
        fakeResponse(
          JSON.stringify({
            reply: "Updated the Work section.",
            changes: [
              // Model tries to sneak in an out-of-scope theme change and hero edit:
              {
                tool: "update_theme",
                summary: "Changed theme",
                theme: { accent: "#000000" },
              },
              {
                tool: "update_section",
                summary: "Edited hero",
                sectionId: "hero",
                html: "<div>Hijacked hero</div>",
              },
              // In-scope edit for the selected section:
              {
                tool: "update_section",
                summary: "Work: renamed heading to Recent projects",
                sectionId: "work",
                html: '<div class="py-16"><h2 class="font-display text-3xl text-fg">Recent projects</h2></div>',
              },
            ],
          }),
        ),
      ),
    };

    const result = await runSiteEdit({
      instruction: "Rename the heading to Recent projects",
      site: initialSite,
      siteId: "site_abc",
      userId: "user_123",
      selection: { kind: "section", sectionId: "work" },
      client: mockClient,
      trackEdit: async () => {},
    });

    expect(result.changes).toHaveLength(1);
    expect(result.changes[0]).toMatchObject({
      tool: "update_section",
      sectionId: "work",
    });
    expect(result.site.theme.accent).toBe(initialSite.theme.accent);
    expect(result.site.sections[0].html).toBe(initialSite.sections[0].html);
    expect(result.site.sections[1].html).toContain("Recent projects");
  });

  it("scopes element selection edits strictly to the selected element and sanitizes replacement HTML", async () => {
    const initialSite = makeSampleSite();
    const tracked: TrackAiEditPayload[] = [];
    const selectedOuterHtml =
      '<h1 class="font-display text-5xl text-fg">Maya Okafor</h1>';

    const mockClient = {
      generateContent: vi.fn(async () =>
        fakeResponse(
          JSON.stringify({
            reply: "Made the headline larger and bolder.",
            changed: true,
            summary: "Headline: larger and bold",
            html: '<h1 class="font-display text-6xl font-bold text-fg" onmouseover="bad()">Maya Okafor</h1>',
          }),
        ),
      ),
    };

    const result = await runSiteEdit({
      instruction: "Make it bigger and bold",
      site: initialSite,
      siteId: "site_abc",
      userId: "user_123",
      creditsRemaining: 8,
      selection: {
        kind: "element",
        sectionId: "hero",
        path: "0.0",
        label: "Headline",
        outerHtml: selectedOuterHtml,
      },
      client: mockClient,
      trackEdit: async (payload) => {
        tracked.push(payload);
      },
    });

    expect(result.elementPatch).toEqual({
      sectionId: "hero",
      path: "0.0",
      html: '<h1 class="font-display text-6xl font-bold text-fg">Maya Okafor</h1>',
      hide: undefined,
    });
    expect(result.site.sections[0].html).toContain(
      "font-display text-6xl font-bold text-fg",
    );
    expect(result.site.sections[0].html).toContain("Frontend engineer in Lisbon.");
    expect(result.site.sections[1].html).toBe(initialSite.sections[1].html);
    expect(tracked).toHaveLength(1);
    expect(tracked[0].creditsRemaining).toBe(7);
  });

  it("does not track or spend credits when no changes are applied", async () => {
    const tracked: TrackAiEditPayload[] = [];
    const mockClient = {
      generateContent: vi.fn(async () =>
        fakeResponse(
          JSON.stringify({
            reply: "Nothing needed changing.",
            changes: [],
          }),
        ),
      ),
    };

    const result = await runSiteEdit({
      instruction: "Do nothing",
      site: makeSampleSite(),
      siteId: "site_abc",
      userId: "user_123",
      creditsRemaining: 10,
      client: mockClient,
      trackEdit: async (payload) => {
        tracked.push(payload);
      },
    });

    expect(result.changes).toHaveLength(0);
    expect(result.creditsRemaining).toBe(10);
    expect(tracked).toHaveLength(0);
  });
});
