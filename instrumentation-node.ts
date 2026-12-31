import { BatchLogRecordProcessor, LoggerProvider } from "@opentelemetry/sdk-logs";
import { OTLPLogExporter } from "@opentelemetry/exporter-logs-otlp-http";
import { SeverityNumber } from "@opentelemetry/api-logs";
import { resourceFromAttributes } from "@opentelemetry/resources";

// Dedicated PostHog logger. Only lines emitted through this logger are exported;
// the app's existing console/logging output is untouched.
// Server-side only (loaded from instrumentation.ts when NEXT_RUNTIME === 'nodejs').
export function registerPostHogLogs() {
  const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = process.env.NEXT_PUBLIC_POSTHOG_HOST;

  if (!token || !host) {
    if (process.env.NODE_ENV !== "production") {
      const missing = !token ? "NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN" : "NEXT_PUBLIC_POSTHOG_HOST";
      console.warn(
        `${missing} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missing} is configured`
      );
    }
    return;
  }

  const loggerProvider = new LoggerProvider({
    resource: resourceFromAttributes({ "service.name": "folio" }),
    processors: [
      new BatchLogRecordProcessor({
        exporter: new OTLPLogExporter({
          url: `${host.replace(/\/+$/, "")}/i/v1/logs`,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }),
      }),
    ],
  });

  // Take the logger from the provider we built, not the global logs API.
  const logger = loggerProvider.getLogger("folio-server");

  logger.emit({
    body: "Folio server started",
    severityNumber: SeverityNumber.INFO,
    attributes: {
      runtime: "nodejs",
      environment: process.env.NODE_ENV ?? "unknown",
    },
  });

  // Flush only at shutdown, with a bounded wait. Never block startup on delivery.
  let shuttingDown = false;
  const onShutdown = (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.emit({
      body: "Folio server shutting down",
      severityNumber: SeverityNumber.INFO,
      attributes: { signal },
    });
    Promise.race([
      loggerProvider.shutdown(),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]).catch(() => {});
  };
  process.once("SIGTERM", () => onShutdown("SIGTERM"));
}
