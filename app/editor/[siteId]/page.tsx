import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAiEditUsage, resolvePlanFromHas } from "@/lib/billing";
import { getUserSite } from "@/lib/db/sites";
import { readTailwindBaseCss, renderSitePage } from "@/lib/site";
import { EditorClient } from "../editor-client";

export const metadata: Metadata = {
  title: "Editor — Folio",
};

type SiteEditorPageProps = {
  params: Promise<{ siteId: string }>;
};

export default async function SiteEditorPage({ params }: SiteEditorPageProps) {
  const { userId, orgId, has } = await auth.protect();
  const { siteId } = await params;
  const plan = resolvePlanFromHas(has);

  const [loaded, usage] = await Promise.all([
    getUserSite({ userId, orgId }, siteId),
    getAiEditUsage(userId, plan),
  ]);
  if (!loaded) {
    notFound();
  }

  const canManageSite = !loaded.orgId || has({ role: "org:admin" });

  const [rendered, tailwindBaseCss] = await Promise.all([
    renderSitePage(loaded.draft),
    readTailwindBaseCss(),
  ]);

  return (
    <EditorClient
      initialSite={rendered.site}
      initialSiteId={loaded.id}
      initialSlug={loaded.slug}
      initialIsPublished={loaded.isPublished}
      initialPublishedAt={loaded.publishedAt}
      initialPublishedSite={loaded.published}
      initialHistory={loaded.versions.map((version) => ({
        id: version.id,
        site: version.snapshot,
      }))}
      initialUpdatedAt={loaded.updatedAt}
      initialCss={rendered.css}
      tailwindBaseCss={tailwindBaseCss}
      canManageSite={canManageSite}
      initialPlan={plan}
      initialAiEditsUsed={usage.used}
      initialAiEditsLimit={usage.limit}
      initialAiEditsRemaining={usage.remaining}
    />
  );
}
