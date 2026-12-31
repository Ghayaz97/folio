import posthog from "posthog-js";
import { getBaseProperties } from "./lib/events";

// Leave a missing token unset and the client uninitialized rather than passing an empty or placeholder key.
const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim();

// Published sites live at /s/<name> and must never load PostHog (the server reports their views instead).
const isPublishedSite = window.location.pathname.startsWith("/s/");

if (isPublishedSite) {
  // Intentionally skip PostHog on published sites.
} else if (token) {
  posthog.init(token, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
    // Include the defaults option as required by PostHog
    defaults: "2026-08-30",
    // Enables capturing unhandled exceptions via Error Tracking
    capture_exceptions: true,
    // Turn on debug in development mode
    debug: process.env.NODE_ENV === "development",
  });
  // Tag every browser event (including autocapture and exceptions) with base properties.
  posthog.register(getBaseProperties());
} else if (process.env.NODE_ENV === "development") {
  console.error(
    "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is configured"
  );
}
