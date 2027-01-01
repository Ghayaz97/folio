import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSite } from "@/lib/site/mutations";

const {
  mockAuth,
  mockPublishUserSite,
  mockUnpublishUserSite,
  mockDeleteUserSite,
  mockCaptureServerEvent,
} = vi.hoisted(() => ({
  mockAuth: vi.fn(),
  mockPublishUserSite: vi.fn(),
  mockUnpublishUserSite: vi.fn(),
  mockDeleteUserSite: vi.fn(),
  mockCaptureServerEvent: vi.fn(async () => {}),
}));

vi.mock("@clerk/nextjs/server", () => ({
  auth: mockAuth,
}));

vi.mock("@/lib/db/prisma", () => ({
  prisma: {},
}));

vi.mock("@/lib/db/sites", async () => {
  const actual = await vi.importActual<typeof import("@/lib/db/sites")>(
    "@/lib/db/sites",
  );
  return {
    ...actual,
    publishUserSite: mockPublishUserSite,
    unpublishUserSite: mockUnpublishUserSite,
    deleteUserSite: mockDeleteUserSite,
  };
});

vi.mock("@/lib/events.server", () => ({
  captureServerEvent: mockCaptureServerEvent,
  captureServerException: vi.fn(async () => {}),
}));

import { DELETE as deleteSiteRoute } from "../[id]/route";
import { POST as publishSiteRoute } from "../[id]/publish/route";
import { POST as unpublishSiteRoute } from "../[id]/unpublish/route";

const SAMPLE_DOC = createSite({ page: { title: "Acme" } });

function makeContext(id = "site_1") {
  return { params: Promise.resolve({ id }) };
}

describe("team site permissions and publish analytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks non-admin team members from publishing, unpublishing, and deleting team sites", async () => {
    mockAuth.mockResolvedValue({
      isAuthenticated: true,
      userId: "user_member",
      orgId: "org_acme",
      has: vi.fn(() => false),
    });

    const publishRes = await publishSiteRoute(
      new Request("http://localhost/api/sites/site_1/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: "acme" }),
      }),
      makeContext(),
    );
    expect(publishRes.status).toBe(403);
    expect(mockPublishUserSite).not.toHaveBeenCalled();

    const unpublishRes = await unpublishSiteRoute(
      new Request("http://localhost/api/sites/site_1/unpublish", {
        method: "POST",
      }),
      makeContext(),
    );
    expect(unpublishRes.status).toBe(403);
    expect(mockUnpublishUserSite).not.toHaveBeenCalled();

    const deleteRes = await deleteSiteRoute(
      new Request("http://localhost/api/sites/site_1", { method: "DELETE" }),
      makeContext(),
    );
    expect(deleteRes.status).toBe(403);
    expect(mockDeleteUserSite).not.toHaveBeenCalled();
  });

  it("allows team admins to publish, unpublish, and delete team sites and records is_team_site=true", async () => {
    mockAuth.mockResolvedValue({
      isAuthenticated: true,
      userId: "user_admin",
      orgId: "org_acme",
      has: vi.fn((params: { role?: string; plan?: string }) =>
        params.role === "org:admin",
      ),
    });

    mockPublishUserSite.mockResolvedValue({
      id: "site_1",
      orgId: "org_acme",
      slug: "acme",
      title: "Acme",
      publishedAt: "2027-01-01T00:00:00.000Z",
      isFirstPublish: true,
      draft: SAMPLE_DOC,
      published: SAMPLE_DOC,
    });
    mockUnpublishUserSite.mockResolvedValue({
      id: "site_1",
      slug: "acme",
      isPublished: false,
      publishedAt: null,
    });
    mockDeleteUserSite.mockResolvedValue(true);

    const publishRes = await publishSiteRoute(
      new Request("http://localhost/api/sites/site_1/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: "acme" }),
      }),
      makeContext(),
    );
    expect(publishRes.status).toBe(200);
    expect(mockPublishUserSite).toHaveBeenCalledWith(
      { userId: "user_admin", orgId: "org_acme" },
      "site_1",
      { slug: "acme", draft: undefined },
    );
    expect(mockCaptureServerEvent).toHaveBeenCalledWith(
      "site_published",
      {
        site_id: "site_1",
        is_first_publish: true,
        plan: "free",
        is_team_site: true,
      },
      { distinctId: "user_admin" },
    );

    const unpublishRes = await unpublishSiteRoute(
      new Request("http://localhost/api/sites/site_1/unpublish", {
        method: "POST",
      }),
      makeContext(),
    );
    expect(unpublishRes.status).toBe(200);

    const deleteRes = await deleteSiteRoute(
      new Request("http://localhost/api/sites/site_1", { method: "DELETE" }),
      makeContext(),
    );
    expect(deleteRes.status).toBe(200);
  });

  it("allows personal accounts to publish and records is_team_site=false", async () => {
    mockAuth.mockResolvedValue({
      isAuthenticated: true,
      userId: "user_personal",
      orgId: null,
      has: vi.fn(() => false),
    });

    mockPublishUserSite.mockResolvedValue({
      id: "site_2",
      orgId: null,
      slug: "personal-site",
      title: "Personal",
      publishedAt: "2027-01-01T00:00:00.000Z",
      isFirstPublish: true,
      draft: SAMPLE_DOC,
      published: SAMPLE_DOC,
    });

    const publishRes = await publishSiteRoute(
      new Request("http://localhost/api/sites/site_2/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: "personal-site" }),
      }),
      makeContext("site_2"),
    );
    expect(publishRes.status).toBe(200);
    expect(mockCaptureServerEvent).toHaveBeenCalledWith(
      "site_published",
      {
        site_id: "site_2",
        is_first_publish: true,
        plan: "free",
        is_team_site: false,
      },
      { distinctId: "user_personal" },
    );
  });
});
