import { Suspense } from "react";
import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { getAiEditUsage, resolvePlanFromHas } from "@/lib/billing";
import type { EventPayload } from "@/lib/events";
import { PricingClient } from "./pricing-client";

export const metadata: Metadata = {
  title: "Pricing — Folio",
  description: "Free to start. Upgrade to Pro for 200 monthly AI edits, no badge, and full view history.",
};

type CheckoutSource = EventPayload<"checkout_started">["source"];

function parseSource(raw: string | string[] | undefined): CheckoutSource {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === "paywall" || value === "settings") {
    return value;
  }
  return "pricing";
}

async function PricingContent({
  searchParams,
}: {
  searchParams: Promise<{ source?: string | string[] }>;
}) {
  const [params, { userId, has }] = await Promise.all([searchParams, auth()]);
  const source = parseSource(params.source);

  if (!userId) {
    return (
      <PricingClient
        isSignedIn={false}
        plan="free"
        usage={null}
        source={source}
      />
    );
  }

  const plan = resolvePlanFromHas(has);
  const usage = await getAiEditUsage(userId, plan);

  return (
    <PricingClient
      isSignedIn
      plan={plan}
      usage={{
        used: usage.used,
        limit: usage.limit,
        remaining: usage.remaining,
      }}
      source={source}
    />
  );
}

export default function PricingPage({
  searchParams,
}: {
  searchParams: Promise<{ source?: string | string[] }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#151e16] text-[#f3f7f2] grid place-items-center p-6">
          <p className="text-sm text-white/55">Loading plans…</p>
        </main>
      }
    >
      <PricingContent searchParams={searchParams} />
    </Suspense>
  );
}
