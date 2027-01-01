import {
  GoogleGenAI,
  type GenerateContentParameters,
  type GenerateContentResponse,
} from "@google/genai";
import { wrapGoogleGenAI } from "@posthog/ai/gemini";
import { getPostHogServerClient } from "@/lib/events.server";

/**
 * Stronger Google Gemini model used for first-draft site builds.
 * Overridable via `GEMINI_STRONG_MODEL` for testing or model upgrades.
 */
export const STRONG_GEMINI_MODEL =
  process.env.GEMINI_STRONG_MODEL?.trim() || "gemini-3.8-flash";

/**
 * Faster Google Gemini model used for targeted chat edits and overload fallback.
 * Overridable via `GEMINI_FAST_MODEL` for testing or model upgrades.
 */
export const FAST_GEMINI_MODEL =
  process.env.GEMINI_FAST_MODEL?.trim() || "gemini-3.5-flash-lite";

export type TracedGenerateContentParams = GenerateContentParameters & {
  posthogDistinctId?: string;
  posthogTraceId?: string;
  posthogProperties?: Record<string, unknown>;
  posthogPrivacyMode?: boolean;
  posthogCaptureImmediate?: boolean;
};

export type TracedGeminiClient = {
  generateContent(
    params: TracedGenerateContentParams,
  ): Promise<GenerateContentResponse>;
};

export type RetryOptions = {
  /** Total attempts on the primary model before falling back (default: 3). */
  maxAttempts?: number;
  /** Base delay in ms for exponential backoff (default: 800). */
  baseDelayMs?: number;
  /** Fallback model used if the primary model stays overloaded (default: FAST_GEMINI_MODEL). */
  fallbackModel?: string | null;
  /** Custom sleep implementation (overridden in unit tests). */
  sleep?: (ms: number) => Promise<void>;
};

const TRANSIENT_STATUS_CODES = new Set([429, 500, 502, 503, 504]);
const TRANSIENT_MESSAGE_RE =
  /\b(503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|rate limit|temporarily unavailable|try again later)\b/i;

export function isTransientGeminiError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  if (error instanceof Error && error.name === "AbortError") return false;

  const candidate = error as {
    status?: unknown;
    code?: unknown;
    message?: unknown;
  };
  if (
    typeof candidate.status === "number" &&
    TRANSIENT_STATUS_CODES.has(candidate.status)
  ) {
    return true;
  }
  if (
    typeof candidate.code === "number" &&
    TRANSIENT_STATUS_CODES.has(candidate.code)
  ) {
    return true;
  }
  if (
    typeof candidate.message === "string" &&
    TRANSIENT_MESSAGE_RE.test(candidate.message)
  ) {
    return true;
  }
  return false;
}

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(new DOMException("Aborted", "AbortError"));
  }
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function formatOverloadError(error: unknown): Error {
  return new Error(
    "Google Gemini is temporarily experiencing high demand. Please wait a few seconds and click Try again.",
    { cause: error },
  );
}

/**
 * Wraps a `TracedGeminiClient` with exponential backoff retries on transient
 * `503` / `429` spikes, plus automatic fallback to `FAST_GEMINI_MODEL` if the
 * primary model stays overloaded.
 */
export function withGeminiRetry(
  inner: TracedGeminiClient,
  options: RetryOptions = {},
): TracedGeminiClient {
  const maxAttempts = Math.max(1, options.maxAttempts ?? 3);
  const baseDelayMs = Math.max(0, options.baseDelayMs ?? 800);
  const fallbackModel =
    options.fallbackModel === undefined
      ? FAST_GEMINI_MODEL
      : options.fallbackModel;
  const sleep: (ms: number, signal?: AbortSignal) => Promise<void> =
    options.sleep ?? defaultSleep;

  return {
    async generateContent(
      params: TracedGenerateContentParams,
    ): Promise<GenerateContentResponse> {
      const signal = params.config?.abortSignal;
      let lastError: unknown;

      for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
        if (signal?.aborted) {
          throw new DOMException("Aborted", "AbortError");
        }
        try {
          return await inner.generateContent(params);
        } catch (error) {
          lastError = error;
          if (signal?.aborted || !isTransientGeminiError(error)) {
            throw error;
          }
          if (attempt < maxAttempts - 1) {
            const delay = Math.round(
              baseDelayMs * Math.pow(2, attempt) * (0.85 + Math.random() * 0.3),
            );
            await sleep(delay, signal);
          }
        }
      }

      // Primary model remained overloaded; try the fallback model if distinct.
      if (fallbackModel && fallbackModel !== params.model) {
        const fallbackParams: TracedGenerateContentParams = {
          ...params,
          model: fallbackModel,
          posthogProperties: {
            ...(params.posthogProperties ?? {}),
            fallback_from: params.model,
          },
        };

        for (let attempt = 0; attempt < 2; attempt += 1) {
          if (signal?.aborted) {
            throw new DOMException("Aborted", "AbortError");
          }
          try {
            return await inner.generateContent(fallbackParams);
          } catch (error) {
            lastError = error;
            if (signal?.aborted || !isTransientGeminiError(error)) {
              throw error;
            }
            if (attempt === 0) {
              await sleep(baseDelayMs, signal);
            }
          }
        }
      }

      if (isTransientGeminiError(lastError)) {
        throw formatOverloadError(lastError);
      }
      throw lastError;
    },
  };
}

export function getGeminiApiKey(): string | null {
  const key =
    process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  return key || null;
}

/**
 * Creates a Google Gemini client instrumented with `@posthog/ai/gemini` so
 * every model call is traced in PostHog LLM analytics, wrapped with automatic
 * retry/backoff and fallback on `503`/`429` spikes.
 */
export function createTracedGeminiClient(): TracedGeminiClient {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to .env.local to run AI builds.",
    );
  }

  const baseClient = new GoogleGenAI({ apiKey });
  const posthog = getPostHogServerClient();

  const rawClient: TracedGeminiClient = posthog
    ? (() => {
        const wrapped = wrapGoogleGenAI(baseClient, { posthog });
        return {
          generateContent: (params) => wrapped.models.generateContent(params),
        };
      })()
    : {
        generateContent: (params) =>
          baseClient.models.generateContent({
            model: params.model,
            contents: params.contents,
            config: params.config,
          }),
      };

  return withGeminiRetry(rawClient);
}
