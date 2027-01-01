import { cacheLife } from "next/cache";
import {
  querySiteViews,
  type SiteViewsSummary,
  type SiteViewsWindow,
} from "./site-views";

/**
 * Cached server-only lookup of published-site views and top sources (7-day
 * window for Free users, full history for Pro users).
 */
export async function getCachedSiteViews(
  sortedSiteIds: readonly string[],
  window: SiteViewsWindow,
): Promise<SiteViewsSummary> {
  "use cache";
  cacheLife({
    stale: 180, // 3 minutes
    revalidate: 300, // 5 minutes
    expire: 600, // 10 minutes
  });

  return querySiteViews(sortedSiteIds, window);
}
