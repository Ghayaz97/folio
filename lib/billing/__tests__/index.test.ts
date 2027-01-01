import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockFindUnique,
  mockUpsert,
  mockUpdateMany,
  mockTransaction,
  mockGetUserBillingSubscription,
  mockGetPostHogServerClient,
  mockGetFeatureFlagResult,
} = vi.hoisted(() => ({
  mockFindUnique: vi.fn(),
  mockUpsert: vi.fn(),
  mockUpdateMany: vi.fn(),
  mockTransaction: vi.fn(),
  mockGetUserBillingSubscription: vi.fn(),
  mockGetPostHogServerClient: vi.fn(),
  mockGetFeatureFlagResult: vi.fn(),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {
    aiEditUsage: {
      findUnique: mockFindUnique,
    },
    $transaction: mockTransaction,
  },
}));

vi.mock("@/lib/events.server", () => ({
  getPostHogServerClient: mockGetPostHogServerClient,
}));

vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: vi.fn(async () => ({
    billing: {
      getUserBillingSubscription: mockGetUserBillingSubscription,
    },
  })),
}));

import {
  consumeAiEdit,
  FREE_AI_ALLOWANCE_FLAG_KEY,
  FREE_AI_EDIT_LIMIT,
  getActiveProSubscriptionId,
  getAiEditLimit,
  getAiEditUsage,
  getCurrentUsageMonth,
  getFreeAiEditLimit,
  getUserPlanFromClerk,
  hasActiveProSubscription,
  PRO_AI_EDIT_LIMIT,
  PRO_PLAN_KEY,
  resolveAiEditLimit,
  resolvePlanFromHas,
} from "../index";

describe("lib/billing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetPostHogServerClient.mockReturnValue({
      getFeatureFlagResult: mockGetFeatureFlagResult,
    });
    mockGetFeatureFlagResult.mockResolvedValue({
      key: FREE_AI_ALLOWANCE_FLAG_KEY,
      enabled: true,
      variant: undefined,
      payload: 10,
    });
    mockTransaction.mockImplementation(
      async (callback: (tx: unknown) => Promise<unknown>) =>
        callback({
          aiEditUsage: {
            upsert: mockUpsert,
            updateMany: mockUpdateMany,
            findUnique: mockFindUnique,
          },
        }),
    );
  });

  it("formats UTC calendar months and returns hard-coded plan limits", () => {
    expect(getCurrentUsageMonth(new Date("2027-01-15T12:00:00Z"))).toBe(
      "2027-01",
    );
    expect(getCurrentUsageMonth(new Date("2027-11-01T00:00:00Z"))).toBe(
      "2027-11",
    );
    expect(getAiEditLimit("free")).toBe(FREE_AI_EDIT_LIMIT);
    expect(getAiEditLimit("pro")).toBe(PRO_AI_EDIT_LIMIT);
    expect(FREE_AI_EDIT_LIMIT).toBe(10);
    expect(PRO_AI_EDIT_LIMIT).toBe(200);
  });

  it("reads the pro plan key from Clerk's has() check", () => {
    const hasPro = vi.fn(({ plan }: { plan: string }) => plan === PRO_PLAN_KEY);
    const hasFree = vi.fn(() => false);

    expect(resolvePlanFromHas(hasPro)).toBe("pro");
    expect(hasPro).toHaveBeenCalledWith({ plan: "pro" });
    expect(resolvePlanFromHas(hasFree)).toBe("free");
    expect(resolvePlanFromHas(undefined)).toBe("free");
  });

  it("detects active Pro subscriptions from Clerk Billing objects", () => {
    const activePro = {
      id: "sub_1",
      status: "active",
      subscriptionItems: [
        { id: "subitem_pro_1", status: "active", plan: { slug: "pro" } },
      ],
    };
    const canceledPro = {
      id: "sub_2",
      status: "canceled",
      subscriptionItems: [
        { id: "subitem_pro_2", status: "canceled", plan: { slug: "pro" } },
      ],
    };
    const freeSub = {
      id: "sub_3",
      status: "active",
      subscriptionItems: [
        { id: "subitem_free", status: "active", plan: { slug: "free_user" } },
      ],
    };

    expect(hasActiveProSubscription(activePro)).toBe(true);
    expect(getActiveProSubscriptionId(activePro)).toBe("subitem_pro_1");
    expect(hasActiveProSubscription(canceledPro)).toBe(false);
    expect(getActiveProSubscriptionId(canceledPro)).toBeUndefined();
    expect(hasActiveProSubscription(freeSub)).toBe(false);
  });

  it("resolves user plan from Clerk Billing API and falls back to free on error", async () => {
    mockGetUserBillingSubscription.mockResolvedValueOnce({
      id: "sub_1",
      status: "active",
      subscriptionItems: [
        { id: "item_1", status: "active", plan: { slug: "pro" } },
      ],
    });
    expect(await getUserPlanFromClerk("user_pro")).toBe("pro");

    mockGetUserBillingSubscription.mockRejectedValueOnce(new Error("404"));
    expect(await getUserPlanFromClerk("user_free")).toBe("free");
  });

  it("reads monthly AI edit usage without mutating it", async () => {
    mockFindUnique.mockResolvedValueOnce({ count: 4 });
    const usage = await getAiEditUsage(
      "user_1",
      "free",
      new Date("2027-01-20T00:00:00Z"),
    );

    expect(usage).toEqual({
      plan: "free",
      month: "2027-01",
      used: 4,
      limit: 10,
      remaining: 6,
    });
  });

  it("consumes an AI edit when under limit and blocks when exhausted", async () => {
    mockUpsert.mockResolvedValue({});
    mockUpdateMany.mockResolvedValueOnce({ count: 1 });
    mockFindUnique.mockResolvedValueOnce({ count: 10 });

    const allowed = await consumeAiEdit(
      "user_1",
      "free",
      new Date("2027-01-20T00:00:00Z"),
    );
    expect(allowed).toEqual({
      allowed: true,
      plan: "free",
      month: "2027-01",
      used: 10,
      limit: 10,
      remaining: 0,
    });

    mockUpdateMany.mockResolvedValueOnce({ count: 0 });
    mockFindUnique.mockResolvedValueOnce({ count: 10 });

    const blocked = await consumeAiEdit(
      "user_1",
      "free",
      new Date("2027-01-20T00:00:00Z"),
    );
    expect(blocked).toEqual({
      allowed: false,
      plan: "free",
      month: "2027-01",
      used: 10,
      limit: 10,
      remaining: 0,
    });
  });

  it("reads the free AI allowance from the PostHog flag payload and falls back to 10", async () => {
    mockGetFeatureFlagResult.mockResolvedValueOnce({
      key: FREE_AI_ALLOWANCE_FLAG_KEY,
      enabled: true,
      variant: undefined,
      payload: 25,
    });
    expect(await getFreeAiEditLimit("user_1")).toBe(25);
    expect(mockGetFeatureFlagResult).toHaveBeenCalledWith(
      "free-ai-allowance",
      "user_1",
    );

    // Numeric string payload
    mockGetFeatureFlagResult.mockResolvedValueOnce({
      key: FREE_AI_ALLOWANCE_FLAG_KEY,
      enabled: true,
      variant: undefined,
      payload: "15",
    });
    expect(await getFreeAiEditLimit("user_1")).toBe(15);

    // Flag disabled -> fallback to 10
    mockGetFeatureFlagResult.mockResolvedValueOnce({
      key: FREE_AI_ALLOWANCE_FLAG_KEY,
      enabled: false,
      variant: undefined,
      payload: 25,
    });
    expect(await getFreeAiEditLimit("user_1")).toBe(10);

    // Invalid payload -> fallback to 10
    mockGetFeatureFlagResult.mockResolvedValueOnce({
      key: FREE_AI_ALLOWANCE_FLAG_KEY,
      enabled: true,
      variant: undefined,
      payload: 0,
    });
    expect(await getFreeAiEditLimit("user_1")).toBe(10);

    // PostHog unreachable -> fallback to 10
    mockGetFeatureFlagResult.mockRejectedValueOnce(new Error("timeout"));
    expect(await getFreeAiEditLimit("user_1")).toBe(10);

    // PostHog unconfigured -> fallback to 10
    mockGetPostHogServerClient.mockReturnValueOnce(null);
    expect(await getFreeAiEditLimit("user_1")).toBe(10);

    // Pro plan skips flag evaluation
    mockGetFeatureFlagResult.mockClear();
    expect(await resolveAiEditLimit("user_pro", "pro")).toBe(PRO_AI_EDIT_LIMIT);
    expect(mockGetFeatureFlagResult).not.toHaveBeenCalled();
  });

  it("uses the dynamic PostHog flag limit in getAiEditUsage and consumeAiEdit", async () => {
    mockGetFeatureFlagResult.mockResolvedValueOnce({
      key: FREE_AI_ALLOWANCE_FLAG_KEY,
      enabled: true,
      variant: undefined,
      payload: 20,
    });
    mockFindUnique.mockResolvedValueOnce({ count: 12 });

    const usage = await getAiEditUsage(
      "user_1",
      "free",
      new Date("2027-01-20T00:00:00Z"),
    );
    expect(usage).toEqual({
      plan: "free",
      month: "2027-01",
      used: 12,
      limit: 20,
      remaining: 8,
    });

    mockGetFeatureFlagResult.mockResolvedValueOnce({
      key: FREE_AI_ALLOWANCE_FLAG_KEY,
      enabled: true,
      variant: undefined,
      payload: 5,
    });
    mockUpsert.mockResolvedValue({});
    mockUpdateMany.mockResolvedValueOnce({ count: 0 });
    mockFindUnique.mockResolvedValueOnce({ count: 5 });

    const blocked = await consumeAiEdit(
      "user_1",
      "free",
      new Date("2027-01-20T00:00:00Z"),
    );
    expect(blocked).toEqual({
      allowed: false,
      plan: "free",
      month: "2027-01",
      used: 5,
      limit: 5,
      remaining: 0,
    });
  });
});
