/**
 * Server-only helper for reading published-site view counts and top
 * referrers/utm_sources from PostHog's Query API using a personal API key.
 * Free users see the last 7 days; Pro users see their full view history.
 */

export type SiteViewsWindow = "7d" | "all";

export type SiteViewSource = {
  label: string;
  views: number;
};

export type SiteViewsStats = {
  totalViews: number;
  topSources: SiteViewSource[];
};

export type SiteViewsSummary = {
  status: "ok" | "unconfigured" | "error";
  window: SiteViewsWindow;
  windowDays: 7 | null;
  bySiteId: Record<string, SiteViewsStats>;
};

export type PostHogViewsQueryConfig = {
  apiHost: string;
  projectId: string;
  personalApiKey: string;
};

const SAFE_SITE_ID_RE = /^[a-zA-Z0-9_-]{1,64}$/;
const DEFAULT_API_HOST = "https://us.posthog.com";
const MAX_TOP_SOURCES = 3;
const QUERY_TIMEOUT_MS = 4000;

const KNOWN_SOURCE_LABELS: Record<string, string> = {
  direct: "Direct",
  linkedin: "LinkedIn",
  "linkedin.com": "LinkedIn",
  "lnkd.in": "LinkedIn",
  github: "GitHub",
  "github.com": "GitHub",
  instagram: "Instagram",
  "instagram.com": "Instagram",
  "l.instagram.com": "Instagram",
  x: "X",
  "x.com": "X",
  twitter: "X",
  "twitter.com": "X",
  "t.co": "X",
  google: "Google",
  "google.com": "Google",
  youtube: "YouTube",
  "youtube.com": "YouTube",
  "youtu.be": "YouTube",
  substack: "Substack",
  "substack.com": "Substack",
  reddit: "Reddit",
  "reddit.com": "Reddit",
  "news.ycombinator.com": "Hacker News",
  hackernews: "Hacker News",
  hn: "Hacker News",
  producthunt: "Product Hunt",
  "producthunt.com": "Product Hunt",
};

/**
 * Converts a PostHog ingest host (e.g. `https://us.i.posthog.com`) into the
 * corresponding Query API host (`https://us.posthog.com`), trimming trailing
 * slashes.
 */
export function normalizePostHogApiHost(rawHost: string | undefined): string {
  const trimmed = rawHost?.trim();
  if (!trimmed) return DEFAULT_API_HOST;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return DEFAULT_API_HOST;
    }
    const hostname = parsed.hostname
      .toLowerCase()
      .replace(/^([a-z0-9-]+)\.i\.posthog\.com$/, "$1.posthog.com");
    parsed.hostname = hostname;
    return parsed.origin;
  } catch {
    return DEFAULT_API_HOST;
  }
}

/**
 * Reads server-only credentials for querying the second PostHog project.
 * Returns `null` when either the project ID or personal API key is missing.
 */
export function resolveViewsQueryConfig(): PostHogViewsQueryConfig | null {
  const personalApiKey = process.env.POSTHOG_PERSONAL_API_KEY?.trim();
  const projectId = process.env.POSTHOG_VIEWS_PROJECT_ID?.trim();

  if (!personalApiKey || !projectId) {
    return null;
  }

  const apiHost = normalizePostHogApiHost(
    process.env.POSTHOG_VIEWS_HOST || process.env.NEXT_PUBLIC_POSTHOG_HOST,
  );

  return {
    apiHost,
    projectId,
    personalApiKey,
  };
}

/**
 * Turns a raw `utm_source` or referrer hostname into a clean display label.
 */
export function formatSourceLabel(raw: string | null | undefined): string {
  const cleaned = (raw ?? "")
    .trim()
    .toLowerCase()
    .replace(/^www\./, "");

  if (!cleaned) return "Direct";
  return KNOWN_SOURCE_LABELS[cleaned] ?? cleaned;
}

const SITE_VIEWS_7D_HOGQL = `
SELECT
  properties.site_id AS site_id,
  coalesce(
    nullIf(toString(properties.utm_source), ''),
    nullIf(toString(properties.source), ''),
    nullIf(toString(properties.referrer), ''),
    'Direct'
  ) AS origin,
  count() AS views
FROM events
WHERE event = 'site_viewed'
  AND timestamp >= now() - INTERVAL 7 DAY
  AND properties.site_id IN {site_ids}
GROUP BY site_id, origin
ORDER BY site_id ASC, views DESC
LIMIT 500
`.trim();

const SITE_VIEWS_ALL_HOGQL = `
SELECT
  properties.site_id AS site_id,
  coalesce(
    nullIf(toString(properties.utm_source), ''),
    nullIf(toString(properties.source), ''),
    nullIf(toString(properties.referrer), ''),
    'Direct'
  ) AS origin,
  count() AS views
FROM events
WHERE event = 'site_viewed'
  AND properties.site_id IN {site_ids}
GROUP BY site_id, origin
ORDER BY site_id ASC, views DESC
LIMIT 500
`.trim();

/**
 * Aggregates raw HogQL result rows `[site_id, origin, views]` into per-site
 * 30-day totals and top-3 traffic sources.
 */
export function aggregateSiteViewRows(
  siteIds: readonly string[],
  rows: readonly unknown[],
): Record<string, SiteViewsStats> {
  const allowedIds = new Set(siteIds);
  const perSiteSources = new Map<string, Map<string, number>>();

  for (const siteId of siteIds) {
    perSiteSources.set(siteId, new Map<string, number>());
  }

  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 3) continue;
    const siteId = typeof row[0] === "string" ? row[0] : "";
    if (!allowedIds.has(siteId)) continue;

    const rawOrigin = typeof row[1] === "string" ? row[1] : "";
    const count = Number(row[2]);
    if (!Number.isFinite(count) || count <= 0) continue;

    const label = formatSourceLabel(rawOrigin);
    const sourceMap = perSiteSources.get(siteId)!;
    sourceMap.set(label, (sourceMap.get(label) ?? 0) + Math.floor(count));
  }

  const bySiteId: Record<string, SiteViewsStats> = {};
  for (const [siteId, sourceMap] of perSiteSources.entries()) {
    let totalViews = 0;
    const entries: SiteViewSource[] = [];
    for (const [label, views] of sourceMap.entries()) {
      totalViews += views;
      entries.push({ label, views });
    }
    entries.sort((a, b) => b.views - a.views || a.label.localeCompare(b.label));
    bySiteId[siteId] = {
      totalViews,
      topSources: entries.slice(0, MAX_TOP_SOURCES),
    };
  }

  return bySiteId;
}

/**
 * Queries PostHog's Query API on the server for published-site views and top
 * sources across the given site IDs for either the last 7 days (Free) or full
 * history (Pro). Never throws; returns a typed status object.
 */
export async function querySiteViews(
  rawSiteIds: readonly string[],
  window: SiteViewsWindow = "7d",
  options?: {
    config?: PostHogViewsQueryConfig | null;
    fetchImpl?: typeof fetch;
  },
): Promise<SiteViewsSummary> {
  const windowDays: 7 | null = window === "7d" ? 7 : null;
  const siteIds = Array.from(
    new Set(rawSiteIds.filter((id) => SAFE_SITE_ID_RE.test(id))),
  ).sort();

  if (siteIds.length === 0) {
    return { status: "ok", window, windowDays, bySiteId: {} };
  }

  const config =
    options && "config" in options
      ? options.config
      : resolveViewsQueryConfig();

  if (!config) {
    return { status: "unconfigured", window, windowDays, bySiteId: {} };
  }

  const fetchFn = options?.fetchImpl ?? fetch;
  const endpoint = `${config.apiHost}/api/projects/${encodeURIComponent(config.projectId)}/query/`;
  const hogql = window === "all" ? SITE_VIEWS_ALL_HOGQL : SITE_VIEWS_7D_HOGQL;

  try {
    const response = await fetchFn(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.personalApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: {
          kind: "HogQLQuery",
          query: hogql,
          values: {
            site_ids: siteIds,
          },
        },
        name:
          window === "all"
            ? "folio_dashboard_site_views_all"
            : "folio_dashboard_site_views_7d",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(QUERY_TIMEOUT_MS),
    });

    if (!response.ok) {
      return { status: "error", window, windowDays, bySiteId: {} };
    }

    const payload = (await response.json()) as { results?: unknown };
    const rows = Array.isArray(payload.results) ? payload.results : [];

    return {
      status: "ok",
      window,
      windowDays,
      bySiteId: aggregateSiteViewRows(siteIds, rows),
    };
  } catch {
    return { status: "error", window, windowDays, bySiteId: {} };
  }
}
