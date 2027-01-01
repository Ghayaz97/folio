import { clerkClient } from "@clerk/nextjs/server";
import { io } from "next/cache";
import type { PlanId } from "@/lib/events";
import { getPostHogServerClient } from "@/lib/events.server";
import { prisma } from "@/lib/db/prisma";

/** Plan slug configured in Clerk Dashboard -> Billing -> Plans (User Plans). */
export const PRO_PLAN_KEY = "pro";

export const FREE_AI_ALLOWANCE_FLAG_KEY = "free-ai-allowance";
export const FREE_AI_EDIT_LIMIT = 10;
export const PRO_AI_EDIT_LIMIT = 200;

export type HasCheck = (params: { plan: string }) => boolean;

export type AiEditUsageStatus = {
  plan: PlanId;
  month: string;
  used: number;
  limit: number;
  remaining: number;
};

export type ConsumeAiEditResult =
  | {
      allowed: true;
      plan: PlanId;
      month: string;
      used: number;
      limit: number;
      remaining: number;
    }
  | {
      allowed: false;
      plan: PlanId;
      month: string;
      used: number;
      limit: number;
      remaining: 0;
    };

/**
 * Returns the UTC billing month key (`YYYY-MM`) used to count AI edits per
 * user and calendar month.
 */
export function getCurrentUsageMonth(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function getAiEditLimit(plan: PlanId): number {
  return plan === "pro" ? PRO_AI_EDIT_LIMIT : FREE_AI_EDIT_LIMIT;
}

function parseFreeAiAllowancePayload(payload: unknown): number | null {
  if (typeof payload === "number") {
    return Number.isFinite(payload) && payload > 0 ? Math.floor(payload) : null;
  }
  if (typeof payload === "string" && payload.trim() !== "") {
    const parsed = Number(payload.trim());
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : null;
  }
  return null;
}

/**
 * Reads the free monthly AI edit allowance from PostHog's `free-ai-allowance`
 * feature flag payload on the server. Falls back to `FREE_AI_EDIT_LIMIT` (10)
 * when PostHog is unconfigured, unreachable, the flag is off, or its payload
 * is missing or invalid.
 */
export async function getFreeAiEditLimit(userId: string): Promise<number> {
  if (!userId) return FREE_AI_EDIT_LIMIT;

  const posthog = getPostHogServerClient();
  if (!posthog) return FREE_AI_EDIT_LIMIT;

  try {
    const result = await posthog.getFeatureFlagResult(
      FREE_AI_ALLOWANCE_FLAG_KEY,
      userId,
    );
    if (typeof posthog.flush === "function") {
      await posthog.flush().catch(() => {});
    }
    if (!result?.enabled) {
      return FREE_AI_EDIT_LIMIT;
    }
    return parseFreeAiAllowancePayload(result.payload) ?? FREE_AI_EDIT_LIMIT;
  } catch {
    return FREE_AI_EDIT_LIMIT;
  }
}

/**
 * Resolves the monthly AI edit limit for `userId` and `plan`. Pro users use
 * `PRO_AI_EDIT_LIMIT`; free users read the `free-ai-allowance` PostHog flag
 * with a fallback to `FREE_AI_EDIT_LIMIT`.
 */
export async function resolveAiEditLimit(
  userId: string,
  plan: PlanId,
): Promise<number> {
  if (plan === "pro") {
    return PRO_AI_EDIT_LIMIT;
  }
  return getFreeAiEditLimit(userId);
}

/**
 * Derives the user's plan solely from Clerk's session `has()` check.
 */
export function resolvePlanFromHas(has: HasCheck | undefined | null): PlanId {
  return has?.({ plan: PRO_PLAN_KEY }) ? "pro" : "free";
}

type ClerkSubscriptionLike = {
  status?: string | null;
  subscriptionItems?: ReadonlyArray<{
    id?: string | null;
    status?: string | null;
    plan?: { slug?: string | null } | null;
  }> | null;
};

/**
 * Determines whether a Clerk `BillingSubscription` object grants the `pro` plan.
 */
export function hasActiveProSubscription(
  subscription: ClerkSubscriptionLike | null | undefined,
): boolean {
  if (!subscription) return false;
  const items = subscription.subscriptionItems ?? [];
  return items.some(
    (item) =>
      item.status === "active" &&
      item.plan?.slug?.toLowerCase() === PRO_PLAN_KEY,
  );
}

/**
 * Returns the active Pro subscription item ID (or subscription ID) if present,
 * used as `checkout_id` when recording `subscription_started`.
 */
export function getActiveProSubscriptionId(
  subscription:
    | (ClerkSubscriptionLike & { id?: string | null })
    | null
    | undefined,
): string | undefined {
  if (!subscription) return undefined;
  const activeItem = (subscription.subscriptionItems ?? []).find(
    (item) =>
      item.status === "active" &&
      item.plan?.slug?.toLowerCase() === PRO_PLAN_KEY,
  );
  if (activeItem?.id) return activeItem.id;
  if (activeItem && subscription.id) return subscription.id;
  return undefined;
}

/**
 * Reads a specific user's plan directly from Clerk's Billing API (used on
 * public published pages `/s/[slug]` where the visitor is not the site owner).
 * Falls back to `"free"` when the user has no subscription or Clerk cannot be
 * reached.
 */
export async function getUserPlanFromClerk(userId: string): Promise<PlanId> {
  if (!userId) return "free";
  try {
    const client = await clerkClient();
    const subscription = await client.billing.getUserBillingSubscription(userId);
    return hasActiveProSubscription(subscription) ? "pro" : "free";
  } catch {
    return "free";
  }
}

/**
 * Reads the user's AI edit usage for the current UTC month without modifying it.
 */
export async function getAiEditUsage(
  userId: string,
  plan: PlanId,
  now?: Date,
): Promise<AiEditUsageStatus> {
  if (!now) {
    await io();
  }
  const month = getCurrentUsageMonth(now ?? new Date());
  const [limit, row] = await Promise.all([
    resolveAiEditLimit(userId, plan),
    prisma.aiEditUsage.findUnique({
      where: { userId_month: { userId, month } },
      select: { count: true },
    }),
  ]);

  const used = row?.count ?? 0;
  return {
    plan,
    month,
    used,
    limit,
    remaining: Math.max(0, limit - used),
  };
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

/**
 * Atomically checks and consumes one AI edit for `userId` in the current UTC
 * month. Returns `{ allowed: false }` when the user has reached their plan's
 * monthly allowance. Retries once on first-of-month concurrent `P2002` upsert races.
 */
export async function consumeAiEdit(
  userId: string,
  plan: PlanId,
  now: Date = new Date(),
): Promise<ConsumeAiEditResult> {
  const month = getCurrentUsageMonth(now);
  const limit = await resolveAiEditLimit(userId, plan);

  const attemptConsume = () =>
    prisma.$transaction(async (tx) => {
      await tx.aiEditUsage.upsert({
        where: { userId_month: { userId, month } },
        create: { userId, month, count: 0 },
        update: {},
      });

      const updated = await tx.aiEditUsage.updateMany({
        where: {
          userId,
          month,
          count: { lt: limit },
        },
        data: {
          count: { increment: 1 },
        },
      });

      const current = await tx.aiEditUsage.findUnique({
        where: { userId_month: { userId, month } },
        select: { count: true },
      });
      const used = current?.count ?? limit;

      if (updated.count === 0) {
        return {
          allowed: false as const,
          plan,
          month,
          used,
          limit,
          remaining: 0 as const,
        };
      }

      return {
        allowed: true as const,
        plan,
        month,
        used,
        limit,
        remaining: Math.max(0, limit - used),
      };
    });

  try {
    return await attemptConsume();
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return attemptConsume();
    }
    throw error;
  }
}

/**
 * Refunds one previously consumed AI edit credit (e.g. when Gemini fails,
 * the request is aborted, or an AI edit applies zero changes). Never drops
 * below zero.
 */
export async function refundAiEdit(
  userId: string,
  month: string = getCurrentUsageMonth(),
): Promise<void> {
  if (!userId || !month) return;
  try {
    await prisma.aiEditUsage.updateMany({
      where: {
        userId,
        month,
        count: { gt: 0 },
      },
      data: {
        count: { decrement: 1 },
      },
    });
  } catch {
    // Refund failures must not mask the original response.
  }
}
