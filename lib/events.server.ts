import { PostHog } from "posthog-node";
import {
  getBaseProperties,
  type EventName,
  type EventPayload,
} from "./events";

let posthogServer: PostHog | null = null;
let posthogViewsServer: PostHog | null = null;
let hasWarnedMissingToken = false;

function getPostHogViewsServerClient(): PostHog | null {
  const viewsToken = process.env.POSTHOG_VIEWS_PROJECT_TOKEN?.trim();
  if (!viewsToken) {
    return getPostHogServerClient();
  }

  if (!posthogViewsServer) {
    posthogViewsServer = new PostHog(viewsToken, {
      host:
        process.env.POSTHOG_VIEWS_HOST?.trim() ||
        process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() ||
        "https://us.i.posthog.com",
      flushAt: 1,
      flushInterval: 0,
      requestTimeout: 2000,
      fetchRetryCount: 0,
      enableExceptionAutocapture: false,
    });
  }

  return posthogViewsServer;
}

export function getPostHogServerClient(): PostHog | null {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();
  if (!token) {
    if (!hasWarnedMissingToken && process.env.NODE_ENV !== "production") {
      hasWarnedMissingToken = true;
      console.warn(
        "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured"
      );
    }
    return null;
  }

  if (!posthogServer) {
    posthogServer = new PostHog(token, {
      host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim() || "https://us.i.posthog.com",
      flushAt: 1,
      flushInterval: 0,
      requestTimeout: 2000,
      fetchRetryCount: 0,
      enableExceptionAutocapture: process.env.NEXT_RUNTIME === "nodejs",
    });
  }

  return posthogServer;
}

/**
 * Initializes the server client at startup so uncaught exception and unhandled
 * rejection autocapture is registered. Safe to call when PostHog is unconfigured.
 */
export function initServerAnalytics(): void {
  getPostHogServerClient();
}

export type ServerCaptureOptions = {
  /** The stable authenticated user ID, when available. */
  distinctId?: string;
  /** Marks traffic from an AI/test user so it can be separated from real users. */
  simulated?: boolean;
  /** Extra internal/PostHog properties (e.g. `$feature/<flag-key>`). */
  extraProperties?: Record<string, unknown>;
};

/**
 * Server analytics helper. Event names and properties are constrained by the
 * shared `EventMap` in `lib/events.ts`. Flushes before returning because route
 * handlers and server actions can be torn down right after they finish.
 */
export async function captureServerEvent<K extends EventName>(
  event: K,
  properties: EventPayload<K>,
  options: ServerCaptureOptions = {}
): Promise<void> {
  const posthog = getPostHogServerClient();
  if (!posthog) {
    return;
  }

  try {
    posthog.capture({
      distinctId: options.distinctId,
      event,
      properties: {
        ...properties,
        ...options.extraProperties,
        ...getBaseProperties(options.simulated),
      },
    });
    await posthog.flush().catch(() => {});
  } catch {
    // Analytics must never fail or stall the app's own work.
  }
}

/**
 * Sends a published-site view event to PostHog without creating a person
 * profile (`$process_person_profile: false`). Uses the dedicated views PostHog
 * project when `POSTHOG_VIEWS_PROJECT_TOKEN` is configured, falling back to
 * the primary project token otherwise.
 */
export async function captureSiteViewEvent(
  properties: EventPayload<"site_viewed">,
  options: ServerCaptureOptions = {}
): Promise<void> {
  const posthog = getPostHogViewsServerClient();
  if (!posthog) {
    return;
  }

  try {
    posthog.capture({
      distinctId: options.distinctId || `viewer:${properties.slug}`,
      event: "site_viewed",
      properties: {
        ...properties,
        utm_source: properties.source,
        $process_person_profile: false,
        ...getBaseProperties(options.simulated),
      },
    });
    await posthog.flush().catch(() => {});
  } catch {
    // Analytics must never fail or stall the app's own work.
  }
}

export type ServerExceptionOptions = ServerCaptureOptions & {
  properties?: Record<string, unknown>;
  level?: "fatal" | "error" | "warning" | "info" | "debug";
};

/**
 * Sends a server-side handled exception to PostHog error tracking. Request
 * errors that reach Next.js are also captured via `onRequestError`, and
 * uncaught Node.js exceptions via `enableExceptionAutocapture`.
 */
export async function captureServerException(
  error: unknown,
  options: ServerExceptionOptions = {}
): Promise<void> {
  const posthog = getPostHogServerClient();
  if (!posthog) {
    return;
  }

  try {
    posthog.captureException(error, {
      distinctId: options.distinctId,
      properties: {
        ...options.properties,
        ...getBaseProperties(options.simulated),
      },
      ...(options.level ? { level: options.level } : {}),
    });
    await posthog.flush().catch(() => {});
  } catch {
    // Error reporting must never fail or stall the app's own work.
  }
}
