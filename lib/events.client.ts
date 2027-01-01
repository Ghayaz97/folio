import posthog from "posthog-js";
import {
  getBaseProperties,
  type EventName,
  type EventPayload,
} from "./events";

const IDENTIFIED_USER_KEY = "folio_posthog_identified_user";
const IDENTIFIED_PROPS_KEY = "folio_posthog_identified_props";

export type BrowserCaptureOptions = {
  /** Marks traffic from an AI/test user so it can be separated from real users. */
  simulated?: boolean;
};

/**
 * Browser analytics helper. Event names and properties are constrained by the
 * shared `EventMap` in `lib/events.ts`.
 */
export function captureBrowserEvent<K extends EventName>(
  event: K,
  properties: EventPayload<K>,
  options: BrowserCaptureOptions = {}
): void {
  if (typeof window === "undefined" || !posthog.__loaded) {
    return;
  }

  try {
    posthog.capture(event, {
      ...properties,
      ...getBaseProperties(options.simulated),
    });
  } catch {
    // Analytics must never break the app.
  }
}

/**
 * Links the browser's anonymous PostHog session to the authenticated Clerk user
 * ID. Skips redundant identify calls within the same browser session so page
 * reloads don't emit duplicate `$set` events.
 */
export function identifyBrowserUser(
  userId: string,
  properties?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined" || !posthog.__loaded || !userId) {
    return;
  }

  try {
    const previousUserId = window.sessionStorage.getItem(IDENTIFIED_USER_KEY);
    const hasProps = Boolean(properties && Object.keys(properties).length > 0);
    const serializedProps = hasProps ? JSON.stringify(properties) : "";

    if (previousUserId === userId && posthog.get_distinct_id() === userId) {
      const previousProps =
        window.sessionStorage.getItem(IDENTIFIED_PROPS_KEY) ?? "";
      if (hasProps && serializedProps !== previousProps && properties) {
        posthog.setPersonProperties(properties);
        window.sessionStorage.setItem(IDENTIFIED_PROPS_KEY, serializedProps);
      }
      return;
    }

    posthog.identify(userId, hasProps ? properties : undefined);
    window.sessionStorage.setItem(IDENTIFIED_USER_KEY, userId);
    window.sessionStorage.setItem(IDENTIFIED_PROPS_KEY, serializedProps);
  } catch {
    // Analytics must never break the app.
  }
}

/**
 * Resets PostHog identity after a user signs out so subsequent visitors on the
 * same browser start with a fresh anonymous ID. Leaves unauthenticated sessions
 * untouched so pre-signup events stay linked through sign-up.
 */
export function resetBrowserUser(): void {
  if (typeof window === "undefined" || !posthog.__loaded) {
    return;
  }

  try {
    const previousUserId = window.sessionStorage.getItem(IDENTIFIED_USER_KEY);
    if (!previousUserId) {
      return;
    }

    window.sessionStorage.removeItem(IDENTIFIED_USER_KEY);
    window.sessionStorage.removeItem(IDENTIFIED_PROPS_KEY);
    posthog.reset();
    posthog.register(getBaseProperties());
  } catch {
    // Analytics must never break the app.
  }
}

/**
 * Sends a handled browser exception to PostHog error tracking. This mirrors the
 * `$exception` capture used by `app/global-error.tsx` and the automatic
 * `capture_exceptions` browser capture.
 */
export function captureBrowserException(
  error: unknown,
  properties: Record<string, unknown> = {},
  options: BrowserCaptureOptions = {}
): void {
  if (typeof window === "undefined" || !posthog.__loaded) {
    return;
  }

  try {
    posthog.captureException(error, {
      ...properties,
      ...getBaseProperties(options.simulated),
    });
  } catch {
    // Error reporting must never break the app.
  }
}
