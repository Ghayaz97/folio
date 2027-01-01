import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockAuth,
  mockGetUser,
  mockUpdateUserMetadata,
  mockGetUserBillingSubscription,
  mockCaptureServerEvent,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockGetUser: vi.fn(),
  mockUpdateUserMetadata: vi.fn(),
  mockGetUserBillingSubscription: vi.fn(),
  mockCaptureServerEvent: vi.fn(),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: mockAuth,
  clerkClient: vi.fn(async () => ({
    users: {
      getUser: mockGetUser,
      updateUserMetadata: mockUpdateUserMetadata,
    },
    billing: {
      getUserBillingSubscription: mockGetUserBillingSubscription,
    },
  })),
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {},
}));

vi.mock("@/lib/events.server", () => ({
  captureServerEvent: mockCaptureServerEvent,
}));

import { POST } from "../route";

describe("POST /api/account/subscription-sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValueOnce({
      isAuthenticated: false,
      userId: null,
      has: () => false,
    });

    const response = await POST();
    expect(response.status).toBe(401);
    expect(mockCaptureServerEvent).not.toHaveBeenCalled();
  });

  it("does not track when the user is on the free plan", async () => {
    mockAuth.mockResolvedValueOnce({
      isAuthenticated: true,
      userId: "user_free",
      has: () => false,
    });

    const response = await POST();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ tracked: false });
    expect(mockGetUser).not.toHaveBeenCalled();
    expect(mockCaptureServerEvent).not.toHaveBeenCalled();
  });

  it("tracks subscription_started once when a user becomes Pro", async () => {
    mockAuth.mockResolvedValueOnce({
      isAuthenticated: true,
      userId: "user_pro",
      has: ({ plan }: { plan: string }) => plan === "pro",
    });
    mockGetUser.mockResolvedValueOnce({
      id: "user_pro",
      publicMetadata: {},
    });
    mockGetUserBillingSubscription.mockResolvedValueOnce({
      id: "sub_123",
      status: "active",
      subscriptionItems: [
        { id: "subitem_pro_1", status: "active", plan: { slug: "pro" } },
      ],
    });
    mockUpdateUserMetadata.mockResolvedValueOnce({});
    mockCaptureServerEvent.mockResolvedValueOnce(undefined);

    const response = await POST();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ tracked: true });

    expect(mockUpdateUserMetadata).toHaveBeenCalledWith("user_pro", {
      publicMetadata: {
        proSubscriptionTrackedAt: expect.any(String),
      },
    });
    expect(mockCaptureServerEvent).toHaveBeenCalledWith(
      "subscription_started",
      {
        plan: "pro",
        interval: "monthly",
        checkout_id: "subitem_pro_1",
      },
      { distinctId: "user_pro" },
    );
  });

  it("skips tracking if proSubscriptionTrackedAt is already recorded", async () => {
    mockAuth.mockResolvedValueOnce({
      isAuthenticated: true,
      userId: "user_pro",
      has: ({ plan }: { plan: string }) => plan === "pro",
    });
    mockGetUser.mockResolvedValueOnce({
      id: "user_pro",
      publicMetadata: {
        proSubscriptionTrackedAt: "2027-01-01T10:00:00.000Z",
      },
    });

    const response = await POST();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ tracked: false });
    expect(mockUpdateUserMetadata).not.toHaveBeenCalled();
    expect(mockCaptureServerEvent).not.toHaveBeenCalled();
  });
});
