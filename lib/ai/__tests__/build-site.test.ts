import type { GenerateContentResponse } from "@google/genai";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockCaptureServerEvent,
  mockGetPostHogServerClient,
  mockGetFeatureFlagResult,
} = vi.hoisted(() => ({
  mockCaptureServerEvent: vi.fn(),
  mockGetPostHogServerClient: vi.fn(),
  mockGetFeatureFlagResult: vi.fn(),
}));

vi.mock("@/lib/events.server", () => ({
  captureServerEvent: mockCaptureServerEvent,
  getPostHogServerClient: mockGetPostHogServerClient,
}));

import {
  inferInputType,
  normalizeDesignBrief,
  stripCodeFences,
  unwrapOuterSectionTag,
} from "../brief";
import {
  FIRST_DRAFT_MODEL_FLAG_KEY,
  resolveFirstDraftModel,
  runSiteBuild,
} from "../build-site";
import {
  FAST_GEMINI_MODEL,
  STRONG_GEMINI_MODEL,
  type TracedGenerateContentParams,
} from "../client";
import type { BuildStreamEvent } from "../types";

function fakeResponse(text: string): GenerateContentResponse {
  return { text } as GenerateContentResponse;
}

describe("lib/ai/brief", () => {
  it("distinguishes short prompts from pasted resumes", () => {
    expect(
      inferInputType("Portfolio for a frontend engineer in Lisbon."),
    ).toBe("prompt");

    expect(
      inferInputType(
        [
          "Maya Okafor",
          "Experience",
          "Senior Frontend Engineer, Northwind (2022 - Present)",
          "Education",
          "B.S. Computer Science, University of Lisbon",
          "Skills: React, TypeScript, CSS",
        ].join("\n"),
      ),
    ).toBe("resume");
  });

  it("strips markdown fences and redundant outer section tags", () => {
    expect(stripCodeFences("```html\n<div>Hello</div>\n```")).toBe(
      "<div>Hello</div>",
    );
    expect(
      unwrapOuterSectionTag(
        '```html\n<section id="hero"><div class="py-12"><h1>Hi</h1></div></section>\n```',
      ),
    ).toBe('<div class="py-12"><h1>Hi</h1></div>');
  });

  it("normalizes untrusted brief payloads against font, color, and section rules", () => {
    const brief = normalizeDesignBrief(
      {
        audience: "  <b>Designers</b> & founders  ",
        direction: "Minimal editorial look",
        theme: {
          bg: "#fff",
          accent: "not-a-color",
          displayFont: "EvilFont" as never,
          bodyFont: "Inter",
          corners: "round",
        },
        sections: [
          { id: "Hero!!", name: "Hero", purpose: "Intro" },
          { id: "hero", name: "Hero Again", purpose: "Duplicate id test" },
        ],
      },
      "Simple portfolio",
    );

    expect(brief.audience).toBe("Designers & founders");
    expect(brief.theme.bg).toBe("#FFFFFF");
    expect(brief.theme.accent).toBe("#F2542D"); // fallback default
    expect(brief.theme.displayFont).toBe("Fraunces"); // fallback default
    expect(brief.theme.bodyFont).toBe("Inter");
    expect(brief.theme.corners).toBe("round");
    expect(brief.sections.map((s) => s.id)).toEqual(["hero", "hero-2"]);
  });
});

describe("lib/ai/build-site", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPostHogServerClient.mockReturnValue({
      getFeatureFlagResult: mockGetFeatureFlagResult,
    });
    mockGetFeatureFlagResult.mockResolvedValue({
      key: FIRST_DRAFT_MODEL_FLAG_KEY,
      enabled: true,
      variant: "strong",
      payload: undefined,
    });
  });

  it("runs brief then one section at a time, sanitizes HTML, traces every call, and tracks completion", async () => {
    const calls: TracedGenerateContentParams[] = [];

    const briefJson = JSON.stringify({
      audience: "Coffee enthusiasts looking for a better morning pour-over.",
      direction: "Warm paper tones with Fraunces display headings and burnt orange accent.",
      inputType: "prompt",
      page: {
        title: "Brew Log — Home Coffee Recipes",
        description: "Save and dial in your pour-over coffee recipes.",
        lang: "en",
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
        { id: "header", name: "Header", purpose: "Brand and nav links." },
        { id: "hero", name: "Hero", purpose: "Headline and primary CTA." },
      ],
    });

    const mockClient = {
      generateContent: vi.fn(async (params: TracedGenerateContentParams) => {
        calls.push(params);
        if (calls.length === 1) {
          return fakeResponse(briefJson);
        }
        if (calls.length === 2) {
          return fakeResponse(
            '<header class="py-4"><a href="#hero">Brew Log</a><script>alert(1)</script></header>',
          );
        }
        return fakeResponse(
          '```html\n<section id="hero"><div class="py-20"><h1 onclick="evil()">Dial in every cup</h1><img src="https://evil.example/x.png" alt="x" /></div></section>\n```',
        );
      }),
    };

    const events: BuildStreamEvent[] = [];
    const trackCompletion = vi.fn(async () => {});

    const result = await runSiteBuild({
      prompt: "Landing page for Brew Log, an iOS coffee recipe app.",
      userId: "user_123",
      model: "gemini-3.8-flash",
      siteId: "site_test_1",
      traceId: "trace_test_1",
      client: mockClient,
      onEvent: (event) => {
        events.push(event);
      },
      trackCompletion,
    });

    // Event ordering: brief -> (section_start -> section_ready) x 2 -> complete
    expect(events.map((e) => e.type)).toEqual([
      "brief",
      "section_start",
      "section_ready",
      "section_start",
      "section_ready",
      "complete",
    ]);

    // Every model call traced with PostHog metadata under the same traceId
    expect(calls).toHaveLength(3);
    for (const call of calls) {
      expect(call.model).toBe("gemini-3.8-flash");
      expect(call.posthogDistinctId).toBe("user_123");
      expect(call.posthogTraceId).toBe("trace_test_1");
      expect(call.posthogCaptureImmediate).toBe(true);
    }
    expect(calls[0].posthogProperties?.step).toBe("design_brief");
    expect(calls[1].posthogProperties?.step).toBe("section");
    expect(calls[1].posthogProperties?.section_id).toBe("header");
    expect(calls[2].posthogProperties?.step).toBe("section");
    expect(calls[2].posthogProperties?.section_id).toBe("hero");

    // Sanitized output through shared site functions
    expect(result.site.sections).toHaveLength(2);
    expect(result.site.sections[0].html).not.toContain("<script>");
    expect(result.site.sections[1].html).toContain("Dial in every cup");
    expect(result.site.sections[1].html).not.toContain("onclick");
    expect(result.site.sections[1].html).not.toContain("evil.example");

    // Completion tracked once
    expect(trackCompletion).toHaveBeenCalledTimes(1);
    expect(trackCompletion).toHaveBeenCalledWith(
      expect.objectContaining({
        siteId: "site_test_1",
        model: "gemini-3.8-flash",
        inputType: "prompt",
        sectionCount: 2,
        isTeamSite: false,
        userId: "user_123",
      }),
    );
  });

  it("stops making model calls when aborted", async () => {
    const controller = new AbortController();
    const generateContent = vi.fn(async () => {
      controller.abort();
      return fakeResponse(
        JSON.stringify({
          audience: "Visitors",
          direction: "Clean",
          inputType: "prompt",
          page: { title: "Test", description: "Desc", lang: "en" },
          theme: {
            bg: "#FFFFFF",
            surface: "#F5F5F5",
            fg: "#111111",
            muted: "#666666",
            line: "#E5E5E5",
            accent: "#3047F0",
            displayFont: "Geist",
            bodyFont: "Geist",
            corners: "soft",
          },
          sections: [
            { id: "hero", name: "Hero", purpose: "Top" },
            { id: "contact", name: "Contact", purpose: "Bottom" },
          ],
        }),
      );
    });

    await expect(
      runSiteBuild({
        prompt: "Test site",
        userId: "user_123",
        signal: controller.signal,
        client: { generateContent },
        onEvent: () => {},
        trackCompletion: async () => {},
      }),
    ).rejects.toThrow("Build aborted");

    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("passes a selected template strictly as a visual reference alongside the user prompt", async () => {
    const calls: TracedGenerateContentParams[] = [];

    const briefJson = JSON.stringify({
      audience: "Pottery collectors and café owners in Bellingham, WA.",
      direction: "Stoneware clay paper tones with Newsreader headings.",
      inputType: "prompt",
      page: {
        title: "Mei-Ling Zhou — Kiln No. 7",
        description: "Small-batch Cone 10 stoneware in Bellingham, WA.",
        lang: "en",
      },
      theme: {
        bg: "#EFECE6",
        surface: "#FAF8F4",
        fg: "#1D2421",
        muted: "#636965",
        line: "#1D2421",
        accent: "#A84A28",
        displayFont: "Newsreader",
        bodyFont: "Instrument Sans",
        corners: "sharp",
      },
      sections: [
        { id: "header", name: "Jump bar", purpose: "Top anchor links." },
        { id: "links", name: "Links", purpose: "Kiln drop and shop links." },
      ],
    });

    const mockClient = {
      generateContent: vi.fn(async (params: TracedGenerateContentParams) => {
        calls.push(params);
        if (calls.length === 1) {
          return fakeResponse(briefJson);
        }
        return fakeResponse('<div class="mx-auto max-w-[520px] px-4">Kiln No. 7</div>');
      }),
    };

    const trackCompletion = vi.fn(async () => {});

    await runSiteBuild({
      prompt: "Link-in-bio page for Mei-Ling Zhou, Kiln No. 7 stoneware in Bellingham, WA.",
      template: "link",
      userId: "user_123",
      isTeamSite: true,
      model: "gemini-3.8-flash",
      siteId: "site_test_2",
      traceId: "trace_test_2",
      client: mockClient,
      onEvent: () => {},
      trackCompletion,
    });

    expect(calls).toHaveLength(3);
    // Stage 1 brief prompt keeps the user's prompt and includes the template as visual reference only
    expect(String(calls[0].contents)).toContain("Mei-Ling Zhou, Kiln No. 7 stoneware");
    expect(String(calls[0].contents)).toContain("Visual reference template selected by the user");
    expect(String(calls[0].contents)).toContain("Pocket Zine Bio");
    expect(String(calls[0].contents)).toContain("ONLY as a visual and layout reference");
    expect(calls[0].posthogProperties?.template).toBe("link");

    // Stage 2 section prompts include the template's layout HTML as reference while keeping the user's prompt
    expect(String(calls[2].contents)).toContain("Mei-Ling Zhou, Kiln No. 7 stoneware");
    expect(String(calls[2].contents)).toContain("Visual & layout reference");
    expect(calls[2].posthogProperties?.template).toBe("link");

    expect(trackCompletion).toHaveBeenCalledWith(
      expect.objectContaining({
        template: "link",
        isTeamSite: true,
      }),
    );
  });

  it("picks the model from first-draft-model for prompt-only builds and keeps fast model for templates", async () => {
    // Template builds always use FAST_GEMINI_MODEL and skip the experiment flag
    const templateResolved = await resolveFirstDraftModel({
      userId: "user_1",
      template: "portfolio",
    });
    expect(templateResolved).toEqual({ model: FAST_GEMINI_MODEL });
    expect(mockGetFeatureFlagResult).not.toHaveBeenCalled();

    // Prompt-only build with "fast" variant
    mockGetFeatureFlagResult.mockResolvedValueOnce({
      key: FIRST_DRAFT_MODEL_FLAG_KEY,
      enabled: true,
      variant: "fast",
      payload: undefined,
    });
    expect(
      await resolveFirstDraftModel({ userId: "user_1", template: null }),
    ).toEqual({ model: FAST_GEMINI_MODEL, experimentVariant: "fast" });
    expect(mockGetFeatureFlagResult).toHaveBeenCalledWith(
      "first-draft-model",
      "user_1",
    );

    // Prompt-only build with "strong" variant
    mockGetFeatureFlagResult.mockResolvedValueOnce({
      key: FIRST_DRAFT_MODEL_FLAG_KEY,
      enabled: true,
      variant: "strong",
      payload: undefined,
    });
    expect(
      await resolveFirstDraftModel({ userId: "user_2", template: null }),
    ).toEqual({ model: STRONG_GEMINI_MODEL, experimentVariant: "strong" });

    // Fallback to STRONG_GEMINI_MODEL when PostHog is unreachable
    mockGetFeatureFlagResult.mockRejectedValueOnce(new Error("timeout"));
    expect(
      await resolveFirstDraftModel({ userId: "user_3", template: null }),
    ).toEqual({ model: STRONG_GEMINI_MODEL });
  });

  it("records the experiment variant on site_generated and on every LLM trace call for prompt-only builds", async () => {
    const calls: TracedGenerateContentParams[] = [];
    mockGetFeatureFlagResult.mockResolvedValueOnce({
      key: FIRST_DRAFT_MODEL_FLAG_KEY,
      enabled: true,
      variant: "fast",
      payload: undefined,
    });

    const briefJson = JSON.stringify({
      audience: "Indie founders",
      direction: "Crisp dark mode",
      inputType: "prompt",
      page: { title: "Launchpad", description: "Ship faster.", lang: "en" },
      theme: {
        bg: "#111111",
        surface: "#1A1A1A",
        fg: "#F5F5F5",
        muted: "#999999",
        line: "#2A2A2A",
        accent: "#228549",
        displayFont: "Geist",
        bodyFont: "Geist",
        corners: "soft",
      },
      sections: [
        { id: "header", name: "Header", purpose: "Top nav" },
        { id: "hero", name: "Hero", purpose: "Intro" },
      ],
    });

    const mockClient = {
      generateContent: vi.fn(async (params: TracedGenerateContentParams) => {
        calls.push(params);
        return calls.length === 1
          ? fakeResponse(briefJson)
          : fakeResponse('<div class="py-12"><h1>Launchpad</h1></div>');
      }),
    };

    const result = await runSiteBuild({
      prompt: "Landing page for Launchpad",
      template: null,
      userId: "user_fast",
      siteId: "site_exp_1",
      traceId: "trace_exp_1",
      client: mockClient,
      onEvent: () => {},
    });

    expect(result.model).toBe(FAST_GEMINI_MODEL);
    expect(result.experimentVariant).toBe("fast");

    // Recorded on both design_brief and section LLM trace calls
    expect(calls).toHaveLength(3);
    for (const call of calls) {
      expect(call.model).toBe(FAST_GEMINI_MODEL);
      expect(call.posthogProperties?.experiment_variant).toBe("fast");
      expect(call.posthogProperties?.["$feature/first-draft-model"]).toBe(
        "fast",
      );
    }

    // Recorded on the site_generated event with PostHog experiment attribution
    expect(mockCaptureServerEvent).toHaveBeenCalledWith(
      "site_generated",
      expect.objectContaining({
        site_id: "site_exp_1",
        model: FAST_GEMINI_MODEL,
        experiment_variant: "fast",
      }),
      {
        distinctId: "user_fast",
        extraProperties: {
          "$feature/first-draft-model": "fast",
        },
      },
    );
  });
});
