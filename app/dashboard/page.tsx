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

  const [user, sites, aiUsage, activeOrgName] = await Promise.all([
    currentUser(),
    listUserSites({ userId, orgId: activeOrgId }),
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

  const sortedSiteIds = sites.map((site) => site.id).sort();
  const siteViews = await getCachedSiteViews(
    sortedSiteIds,
    plan === "pro" ? "all" : "7d",
  );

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
