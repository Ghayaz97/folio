import { auth, clerkClient } from "@clerk/nextjs/server";
import { captureServerEvent } from "@/lib/events.server";

type SyncResult = {
  tracked: boolean;
};

// Serializes concurrent signup-sync calls for the same user within this server
// process so two simultaneous requests right after sign-up cannot double-emit.
const inFlightByUser = new Map<string, Promise<SyncResult>>();

function hasTrackedSignup(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== "object") {
    return false;
  }
  const value = (metadata as Record<string, unknown>).signupTrackedAt;
  return typeof value === "string" && value.length > 0;
}

async function syncNewAccountSignup(
  userId: string,
  hasPrompt: boolean
): Promise<SyncResult> {
  const client = await clerkClient();
  const user = await client.users.getUser(userId);

  if (hasTrackedSignup(user.publicMetadata)) {
    return { tracked: false };
  }

  const externalAccount =
    user.externalAccounts.find(
      (account) => account.verification?.status === "verified"
    ) ?? user.externalAccounts[0];
  const rawProvider = externalAccount?.provider?.trim();
  const provider = rawProvider
    ? rawProvider.replace(/^oauth_/, "")
    : undefined;
  const method = provider ? "oauth" : "email";

  // Persist the marker in Clerk publicMetadata before sending the analytics
  // event so a retry, page refresh, new tab, or future sign-in never tracks
  // `signed_up` a second time for this account.
  await client.users.updateUserMetadata(userId, {
    publicMetadata: {
      signupTrackedAt: new Date().toISOString(),
    },
  });

  await captureServerEvent(
    "signed_up",
    {
      method,
      ...(provider ? { provider } : {}),
      has_prompt: hasPrompt,
    },
    { distinctId: userId }
  );

  return { tracked: true };
}

export async function POST(request: Request) {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let hasPrompt = false;
  try {
    const body = (await request.json()) as { hasPrompt?: unknown };
    hasPrompt = body?.hasPrompt === true;
  } catch {
    // Empty or non-JSON body defaults to `hasPrompt: false`.
  }

  let promise = inFlightByUser.get(userId);
  if (!promise) {
    promise = syncNewAccountSignup(userId, hasPrompt).finally(() => {
      inFlightByUser.delete(userId);
    });
    inFlightByUser.set(userId, promise);
  }

  try {
    const result = await promise;
    return Response.json(result);
  } catch {
    return Response.json(
      { error: "Unable to record sign-up" },
      { status: 500 }
    );
  }
}
