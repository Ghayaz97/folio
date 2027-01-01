import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { getAiEditUsage, resolvePlanFromHas } from "@/lib/billing";
import {
  createSamplePortfolio,
  readTailwindBaseCss,
  renderSitePage,
} from "@/lib/site";
import { EditorClient } from "./editor-client";

export const metadata: Metadata = {
  title: "Editor — Folio",
};

export default async function EditorPage() {
  const { userId, orgId, has } = await auth.protect();
  const plan = resolvePlanFromHas(has);
  const canManageSite = !orgId || has({ role: "org:admin" });

  const sampleSite = createSamplePortfolio("paper");
  const [rendered, tailwindBaseCss, usage] = await Promise.all([
    renderSitePage(sampleSite),
    readTailwindBaseCss(),
    getAiEditUsage(userId, plan),
  ]);

  return (
    <EditorClient
      initialSite={rendered.site}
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
