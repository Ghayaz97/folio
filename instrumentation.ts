import { createOnRequestError } from "@posthog/next";
import { getBaseProperties } from "./lib/events";

export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerPostHogLogs } = await import("./instrumentation-node");
    registerPostHogLogs();

    const { initServerAnalytics } = await import("./lib/events.server");
    initServerAnalytics();
  }
}

// Captures Server Component, Route Handler and Server Action errors in PostHog
// error tracking, with environment/simulated properties attached.
export const onRequestError = createOnRequestError({
  projectToken: process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN?.trim(),
  host: process.env.NEXT_PUBLIC_POSTHOG_HOST?.trim(),
  beforeCapture: () => ({ ...getBaseProperties() }),
});
