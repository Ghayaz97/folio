import { auth, clerkClient } from "@clerk/nextjs/server";
import {
  getActiveProSubscriptionId,
  resolvePlanFromHas,
} from "@/lib/billing";
import { captureServerEvent } from "@/lib/events.server";

type SyncResult = {
  tracked: boolean;
};

// Serializes concurrent subscription-sync calls for the same user within this
// server process so two simultaneous requests right after upgrading cannot
// double-emit `subscription_started`.
const inFlightByUser = new Map<string, Promise<SyncResult>>();

function hasTrackedProSubscription(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== "object") {
    return false;
  }
  const value = (metadata as Record<string, unknown>).proSubscriptionTrackedAt;
  return typeof value === "string" && value.length > 0;
}

async function syncProSubscription(userId: string): Promise<SyncResult> {
  const client = await clerkClient();
  const user = await client.users.getUser(userId);

  if (hasTrackedProSubscription(user.publicMetadata)) {
    return { tracked: false };
  }

  let checkoutId: string | undefined;
  try {
    const subscription = await client.billing.getUserBillingSubscription(userId);
    checkoutId = getActiveProSubscriptionId(subscription);
  } catch {
    // Proceeding without checkout_id is safe; session `has({ plan: "pro" })`
    // already verified Pro status.
  }

  // Persist the marker in Clerk publicMetadata before sending the analytics
  // event so a retry, page refresh, new tab, or future sign-in never tracks
  // `subscription_started` a second time for this account.
  await client.users.updateUserMetadata(userId, {
    publicMetadata: {
      proSubscriptionTrackedAt: new Date().toISOString(),
    },
  });

  await captureServerEvent(
    "subscription_started",
    {
      plan: "pro",
      interval: "monthly",
      ...(checkoutId ? { checkout_id: checkoutId } : {}),
    },
    { distinctId: userId },
  );

  return { tracked: true };
}

export async function POST() {
  const { isAuthenticated, userId, has } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (resolvePlanFromHas(has) !== "pro") {
    return Response.json({ tracked: false });
  }

  let promise = inFlightByUser.get(userId);
  if (!promise) {
    promise = syncProSubscription(userId).finally(() => {
      inFlightByUser.delete(userId);
    });
    inFlightByUser.set(userId, promise);
  }

  try {
    const result = await promise;
    return Response.json(result);
  } catch {
    return Response.json(
      { error: "Unable to record subscription" },
      { status: 500 },
    );
  }
}
