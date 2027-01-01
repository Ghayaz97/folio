import { auth, clerkClient, currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { getCachedSiteViews } from "@/lib/analytics/site-views-cached";
import { getAiEditUsage, resolvePlanFromHas } from "@/lib/billing";
import { listUserSites } from "@/lib/db/sites";
import { DashboardClient } from "./dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard — Folio",
};

export default async function DashboardPage() {
  const { userId, orgId, has } = await auth.protect();
  const activeOrgId = orgId ?? null;
  const canManageSite = !activeOrgId || has({ role: "org:admin" });
  const plan = resolvePlanFromHas(has);

  const viewsWindow = plan === "pro" ? ("all" as const) : ("7d" as const);
  const sitesPromise = listUserSites({ userId, orgId: activeOrgId });
  const siteViewsPromise = sitesPromise.then((loadedSites) => {
    const publishedSiteIds = loadedSites
      .filter((site) => site.isPublished)
      .map((site) => site.id)
      .sort();
    return getCachedSiteViews(publishedSiteIds, viewsWindow).catch(() => ({
      status: "error" as const,
      window: viewsWindow,
      windowDays: viewsWindow === "7d" ? (7 as const) : null,
      bySiteId: {},
    }));
  });

  const [user, sites, siteViews, aiUsage, activeOrgName] = await Promise.all([
    currentUser(),
    sitesPromise,
    siteViewsPromise,
    getAiEditUsage(userId, plan),
    activeOrgId
      ? clerkClient()
          .then((client) =>
            client.organizations.getOrganization({
              organizationId: activeOrgId,
            }),
          )
          .then((org) => org.name)
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  const firstName = user?.firstName ?? null;
  const email = user?.primaryEmailAddress?.emailAddress ?? null;

  return (
    <DashboardClient
      key={activeOrgId ?? "personal"}
      firstName={firstName}
      email={email}
      activeOrgId={activeOrgId}
      activeOrgName={activeOrgName}
      canManageSite={canManageSite}
      plan={plan}
      aiUsage={{
        used: aiUsage.used,
        limit: aiUsage.limit,
        remaining: aiUsage.remaining,
      }}
      initialSites={sites}
      siteViews={siteViews}
    />
  );
}
