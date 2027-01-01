import type { GenerateContentResponse } from "@google/genai";
import { describe, expect, it, vi } from "vitest";
import {
  isTransientGeminiError,
  withGeminiRetry,
  type TracedGenerateContentParams,
} from "../client";

function fakeResponse(text: string): GenerateContentResponse {
  return { text } as GenerateContentResponse;
}

function makeStatusError(status: number, message: string): Error & { status: number } {
  const err = new Error(message) as Error & { status: number };
  err.status = status;
  return err;
}

describe("lib/ai/client retry & fallback", () => {
  it("classifies 503/429 spikes as transient and ignores 400/AbortError", () => {
    expect(isTransientGeminiError(makeStatusError(503, "UNAVAILABLE"))).toBe(true);
    expect(isTransientGeminiError(makeStatusError(429, "RESOURCE_EXHAUSTED"))).toBe(true);
    expect(
      isTransientGeminiError(
        new Error("This model is currently experiencing high demand."),
      ),
    ).toBe(true);

    expect(isTransientGeminiError(makeStatusError(400, "Invalid argument"))).toBe(false);
    expect(isTransientGeminiError(new DOMException("Aborted", "AbortError"))).toBe(false);
  });

  it("retries transient 503 errors with backoff and succeeds on retry", async () => {
    const calls: string[] = [];
    const sleeps: number[] = [];
    const inner = {
      generateContent: vi.fn(async (params: TracedGenerateContentParams) => {
        calls.push(String(params.model));
        if (calls.length < 3) {
          throw makeStatusError(503, "This model is currently experiencing high demand.");
        }
        return fakeResponse("ok");
      }),
    };

    const client = withGeminiRetry(inner, {
      maxAttempts: 3,
      baseDelayMs: 100,
      fallbackModel: "gemini-3.5-flash-lite",
      sleep: async (ms) => {
        sleeps.push(ms);
      },
    });

    const result = await client.generateContent({
      model: "gemini-3.8-flash",
      contents: "Hello",
    });

    expect(result.text).toBe("ok");
    expect(calls).toEqual([
      "gemini-3.8-flash",
      "gemini-3.8-flash",
      "gemini-3.8-flash",
    ]);
    expect(sleeps).toHaveLength(2);
  });

  it("falls back to the fast model when the primary model stays overloaded", async () => {
    const calls: TracedGenerateContentParams[] = [];
    const inner = {
      generateContent: vi.fn(async (params: TracedGenerateContentParams) => {
        calls.push(params);
        if (params.model === "gemini-3.8-flash") {
          throw makeStatusError(503, "UNAVAILABLE");
        }
        return fakeResponse("fallback-ok");
      }),
    };

    const client = withGeminiRetry(inner, {
      maxAttempts: 2,
      baseDelayMs: 10,
      fallbackModel: "gemini-3.5-flash-lite",
      sleep: async () => {},
    });

    const result = await client.generateContent({
      model: "gemini-3.8-flash",
      contents: "Build section",
      posthogProperties: { step: "section" },
    });

    expect(result.text).toBe("fallback-ok");
    expect(calls.map((c) => c.model)).toEqual([
      "gemini-3.8-flash",
      "gemini-3.8-flash",
      "gemini-3.5-flash-lite",
    ]);
    expect(calls[2].posthogProperties).toEqual({
      step: "section",
      fallback_from: "gemini-3.8-flash",
    });
  });

  it("does not retry non-transient errors", async () => {
    const inner = {
      generateContent: vi.fn(async () => {
        throw makeStatusError(400, "Bad request");
      }),
    };

    const client = withGeminiRetry(inner, {
      maxAttempts: 3,
      baseDelayMs: 10,
      sleep: async () => {},
    });

    await expect(
      client.generateContent({ model: "gemini-3.8-flash", contents: "Hi" }),
    ).rejects.toThrow("Bad request");
    expect(inner.generateContent).toHaveBeenCalledTimes(1);
  });

  it("surfaces a clean overload message when both primary and fallback fail", async () => {
    const inner = {
      generateContent: vi.fn(async () => {
        throw makeStatusError(503, "UNAVAILABLE");
      }),
    };

    const client = withGeminiRetry(inner, {
      maxAttempts: 2,
      baseDelayMs: 10,
      fallbackModel: "gemini-3.5-flash-lite",
      sleep: async () => {},
    });

    await expect(
      client.generateContent({ model: "gemini-3.8-flash", contents: "Hi" }),
    ).rejects.toThrow(/temporarily experiencing high demand/i);
  });
});
