import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSite, updateSection } from "@/lib/site/mutations";
import type { SiteDocument } from "@/lib/site/types";

type StoredSiteRow = {
  id: string;
  userId: string;
  orgId: string | null;
  title: string;
  slug: string | null;
  draft: unknown;
  published: unknown | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type StoredVersionRow = {
  id: string;
  siteId: string;
  snapshot: unknown;
  createdAt: Date;
};

const { mockStore, mockPrisma } = vi.hoisted(() => {
  let idSeq = 0;
  const sites = new Map<string, StoredSiteRow>();
  const versions = new Map<string, StoredVersionRow>();

  const nextId = (prefix: string) => {
    idSeq += 1;
    return `${prefix}_${String(idSeq).padStart(4, "0")}`;
  };

  const matchesWhere = (
    row: StoredSiteRow,
    where: { id?: string; userId?: string; orgId?: string | null },
  ) => {
    if (where.id !== undefined && row.id !== where.id) return false;
    if (where.userId !== undefined && row.userId !== where.userId) return false;
    if ("orgId" in where && row.orgId !== (where.orgId ?? null)) return false;
    return true;
  };

  const siteDelegate = {
    findMany: vi.fn(
      async ({
        where,
      }: {
        where: { userId?: string; orgId?: string | null };
      }) => {
        return [...sites.values()]
          .filter((s) => matchesWhere(s, where))
          .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
      },
    ),
    findFirst: vi.fn(
      async ({
        where,
        include,
      }: {
        where: { id: string; userId?: string; orgId?: string | null };
        include?: { versions?: { take?: number } };
      }) => {
        const row = sites.get(where.id);
        if (!row || !matchesWhere(row, where)) return null;
        if (!include?.versions) return row;
        const siteVersions = [...versions.values()]
          .filter((v) => v.siteId === row.id)
          .sort(
            (a, b) =>
              b.createdAt.getTime() - a.createdAt.getTime() ||
              b.id.localeCompare(a.id),
          )
          .slice(0, include.versions.take ?? 100);
        return { ...row, versions: siteVersions };
      },
    ),
    findUnique: vi.fn(
      async ({ where }: { where: { id?: string; slug?: string } }) => {
        if (where.id) return sites.get(where.id) ?? null;
        if (where.slug) {
          for (const row of sites.values()) {
            if (row.slug === where.slug) return row;
          }
        }
        return null;
      },
    ),
    create: vi.fn(
      async ({
        data,
      }: {
        data: {
          userId: string;
          orgId?: string | null;
          title: string;
          draft: unknown;
          versions?: { create: { snapshot: unknown } };
        };
      }) => {
        const now = new Date(Date.now() + idSeq * 10);
        const row: StoredSiteRow = {
          id: nextId("site"),
          userId: data.userId,
          orgId: data.orgId ?? null,
          title: data.title,
          slug: null,
          draft: data.draft,
          published: null,
          publishedAt: null,
          createdAt: now,
          updatedAt: now,
        };
        sites.set(row.id, row);

        const createdVersions: StoredVersionRow[] = [];
        if (data.versions?.create) {
          const v: StoredVersionRow = {
            id: nextId("ver"),
            siteId: row.id,
            snapshot: data.versions.create.snapshot,
            createdAt: new Date(now.getTime() + 1),
          };
          versions.set(v.id, v);
          createdVersions.push(v);
        }
        return { ...row, versions: createdVersions };
      },
    ),
    update: vi.fn(
      async ({
        where,
        data,
      }: {
        where: { id: string };
        data: {
          title?: string;
          slug?: string | null;
          draft?: unknown;
          published?: unknown;
          publishedAt?: Date | null;
        };
      }) => {
        const row = sites.get(where.id);
        if (!row) throw new Error("Not found");
        const nextPublished =
          data.published === undefined
            ? row.published
            : data.published === null ||
                (typeof data.published === "object" &&
                  data.published !== null &&
                  "toString" in data.published &&
                  String(data.published) === "DbNull")
              ? null
              : data.published;
        const updated: StoredSiteRow = {
          ...row,
          title: data.title !== undefined ? data.title : row.title,
          slug: data.slug !== undefined ? data.slug : row.slug,
          draft: data.draft !== undefined ? data.draft : row.draft,
          published: nextPublished,
          publishedAt:
            data.publishedAt !== undefined ? data.publishedAt : row.publishedAt,
          updatedAt: new Date(row.updatedAt.getTime() + 1000),
        };
        sites.set(where.id, updated);
        return updated;
      },
    ),
    deleteMany: vi.fn(
      async ({
        where,
      }: {
        where: { id: string; userId?: string; orgId?: string | null };
      }) => {
        const row = sites.get(where.id);
        if (!row || !matchesWhere(row, where)) return { count: 0 };
        sites.delete(where.id);
        for (const [vid, v] of versions.entries()) {
          if (v.siteId === where.id) versions.delete(vid);
        }
        return { count: 1 };
      },
    ),
  };

  const siteVersionDelegate = {
    create: vi.fn(
      async ({ data }: { data: { siteId: string; snapshot: unknown } }) => {
        const v: StoredVersionRow = {
          id: nextId("ver"),
          siteId: data.siteId,
          snapshot: data.snapshot,
          createdAt: new Date(Date.now() + idSeq * 10),
        };
        versions.set(v.id, v);
        return v;
      },
    ),
    findMany: vi.fn(
      async ({
        where,
        skip = 0,
      }: {
        where: { siteId: string };
        skip?: number;
      }) => {
        return [...versions.values()]
          .filter((v) => v.siteId === where.siteId)
          .sort(
            (a, b) =>
              b.createdAt.getTime() - a.createdAt.getTime() ||
              b.id.localeCompare(a.id),
          )
          .slice(skip)
          .map((v) => ({ id: v.id }));
      },
    ),
    deleteMany: vi.fn(
      async ({
        where,
      }: {
        where: { siteId?: string; id: { in: string[] } };
      }) => {
        let count = 0;
        for (const id of where.id.in) {
          const v = versions.get(id);
          if (v && (!where.siteId || v.siteId === where.siteId)) {
            versions.delete(id);
            count += 1;
          }
        }
        return { count };
      },
    ),
  };

  const txClient = {
    site: siteDelegate,
    siteVersion: siteVersionDelegate,
  };

  const prismaClient = {
    ...txClient,
    $transaction: vi.fn(async <T>(fn: (tx: typeof txClient) => Promise<T>) =>
      fn(txClient),
    ),
  };

  return {
    mockStore: {
      reset() {
        idSeq = 0;
        sites.clear();
        versions.clear();
      },
      sites,
      versions,
    },
    mockPrisma: prismaClient,
  };
});

vi.mock("@/lib/db/prisma", () => ({
  prisma: mockPrisma,
}));

import {
  checkSlugAvailability,
  createUserSite,
  deleteUserSite,
  getPublishedSiteBySlug,
  getUserSite,
  listUserSites,
  MAX_SITE_VERSIONS,
  publishUserSite,
  saveUserSiteDraft,
  SitePublishError,
  unpublishUserSite,
  updateUserSiteSettings,
} from "../sites";

function makeDoc(heading: string): SiteDocument {
  return createSite({
    page: { title: `Site ${heading}` },
    sections: [
      {
        id: "hero",
        name: "Hero",
        html: `<div><h1>${heading}</h1></div>`,
      },
    ],
  });
}

describe("lib/db/sites", () => {
  beforeEach(() => {
    mockStore.reset();
    vi.clearAllMocks();
  });

  it("cleans untrusted HTML before creating a site and stores previousDraft as version 1", async () => {
    const previous = makeDoc("Initial");
    const dirtyDraft: SiteDocument = {
      ...previous,
      sections: [
        {
          id: "hero",
          name: "Hero",
          visible: true,
          html: `<div><h1>Updated</h1><script>alert(1)</script></div>`,
        },
      ],
    };

    const created = await createUserSite(
      { userId: "user_1" },
      {
        draft: dirtyDraft,
        previousDraft: previous,
      },
    );

    expect(created.draft.sections[0].html).not.toContain("<script>");
    expect(created.draft.sections[0].html).toContain("Updated");
    expect(created.versions).toHaveLength(1);
    expect(created.versions[0].snapshot.sections[0].html).toContain("Initial");
  });

  it("keeps only the last 20 versions in chronological order for undo after reload", async () => {
    const created = await createUserSite(
      { userId: "user_1" },
      {
        draft: makeDoc("v0"),
      },
    );

    let current = created.draft;
    for (let i = 1; i <= 25; i += 1) {
      const next = updateSection(current, "hero", {
        html: `<div><h1>v${i}</h1></div>`,
      });
      await saveUserSiteDraft({ userId: "user_1" }, created.id, {
        draft: next,
        previousSnapshot: current,
        recordVersion: true,
      });
      current = next;
    }

    const loaded = await getUserSite({ userId: "user_1" }, created.id);
    expect(loaded).not.toBeNull();
    expect(loaded!.draft.sections[0].html).toContain("v25");
    expect(loaded!.versions).toHaveLength(MAX_SITE_VERSIONS);
    // Oldest kept version should be v5 (v0..v4 pruned), newest should be v24.
    expect(loaded!.versions[0].snapshot.sections[0].html).toContain("v5");
    expect(
      loaded!.versions[loaded!.versions.length - 1].snapshot.sections[0].html,
    ).toContain("v24");
  });

  it("trims popped versions on undo without pushing the undone draft back", async () => {
    const created = await createUserSite(
      { userId: "user_1" },
      {
        draft: makeDoc("v0"),
      },
    );
    const v1 = makeDoc("v1");
    const saved = await saveUserSiteDraft({ userId: "user_1" }, created.id, {
      draft: v1,
      previousSnapshot: created.draft,
      recordVersion: true,
    });
    expect(saved?.savedVersionId).toBeTruthy();

    // Undo back to v0, trimming the popped version id.
    const undone = await saveUserSiteDraft({ userId: "user_1" }, created.id, {
      draft: created.draft,
      trimmedVersionIds: [saved!.savedVersionId!],
      recordVersion: false,
    });
    expect(undone?.savedVersionId).toBeNull();

    const loaded = await getUserSite({ userId: "user_1" }, created.id);
    expect(loaded!.draft.sections[0].html).toContain("v0");
    expect(loaded!.versions).toHaveLength(0);
  });

  it("scopes personal sites strictly to the owning Clerk user", async () => {
    const created = await createUserSite(
      { userId: "user_1" },
      { draft: makeDoc("Owner") },
    );

    expect(await listUserSites({ userId: "user_1" })).toHaveLength(1);
    expect(await listUserSites({ userId: "user_2" })).toHaveLength(0);
    expect(await getUserSite({ userId: "user_2" }, created.id)).toBeNull();
    expect(
      await saveUserSiteDraft({ userId: "user_2" }, created.id, {
        draft: makeDoc("Hack"),
      }),
    ).toBeNull();
    expect(await deleteUserSite({ userId: "user_2" }, created.id)).toBe(false);
    expect(await deleteUserSite({ userId: "user_1" }, created.id)).toBe(true);
  });

  it("scopes team sites to the active organization and allows all team members to view and edit", async () => {
    const personalSite = await createUserSite(
      { userId: "user_1", orgId: null },
      { draft: makeDoc("Personal") },
    );
    const teamSite = await createUserSite(
      { userId: "user_1", orgId: "org_acme" },
      { draft: makeDoc("Acme Site") },
    );

    expect(personalSite.orgId).toBeNull();
    expect(teamSite.orgId).toBe("org_acme");

    // Personal workspace only sees personal sites, not team sites.
    const personalList = await listUserSites({ userId: "user_1", orgId: null });
    expect(personalList.map((s) => s.id)).toEqual([personalSite.id]);
    expect(
      await getUserSite({ userId: "user_1", orgId: null }, teamSite.id),
    ).toBeNull();

    // Another member on the same team can see, edit, and update settings on the team site.
    const teamListForMember = await listUserSites({
      userId: "user_2",
      orgId: "org_acme",
    });
    expect(teamListForMember.map((s) => s.id)).toEqual([teamSite.id]);
    expect(
      await getUserSite({ userId: "user_2", orgId: "org_acme" }, teamSite.id),
    ).not.toBeNull();

    const memberSave = await saveUserSiteDraft(
      { userId: "user_2", orgId: "org_acme" },
      teamSite.id,
      { draft: makeDoc("Edited by teammate") },
    );
    expect(memberSave).not.toBeNull();

    // Another team cannot see or edit Acme's site.
    expect(
      await listUserSites({ userId: "user_1", orgId: "org_other" }),
    ).toHaveLength(0);
    expect(
      await getUserSite({ userId: "user_1", orgId: "org_other" }, teamSite.id),
    ).toBeNull();

    // Publishing preserves orgId on the result.
    const published = await publishUserSite(
      { userId: "user_1", orgId: "org_acme" },
      teamSite.id,
      { slug: "acme-site" },
    );
    expect(published.orgId).toBe("org_acme");
  });

  it("publishes draft to published, isolates later draft edits until re-publish, and supports unpublish", async () => {
    const created = await createUserSite(
      { userId: "user_1" },
      { draft: makeDoc("v1") },
    );

    // Before publish, slug is available and public lookup returns null.
    expect(await checkSlugAvailability("maya-okafor")).toEqual({
      available: true,
      slug: "maya-okafor",
    });
    expect(await getPublishedSiteBySlug("maya-okafor")).toBeNull();

    // First publish copies draft -> published.
    const first = await publishUserSite({ userId: "user_1" }, created.id, {
      slug: "maya-okafor",
    });
    expect(first.isFirstPublish).toBe(true);
    expect(first.orgId).toBeNull();
    expect(first.slug).toBe("maya-okafor");

    // Another user cannot claim the same slug, while the owner still can.
    expect(await checkSlugAvailability("maya-okafor")).toMatchObject({
      available: false,
    });
    expect(
      await checkSlugAvailability("maya-okafor", created.id),
    ).toMatchObject({
      available: true,
    });

    // Draft edits do NOT affect the published version.
    const v2 = makeDoc("v2-draft");
    await saveUserSiteDraft({ userId: "user_1" }, created.id, { draft: v2 });
    const liveBeforeRepublish = await getPublishedSiteBySlug("maya-okafor");
    expect(liveBeforeRepublish?.published.sections[0].html).toContain("v1");
    expect(liveBeforeRepublish?.published.sections[0].html).not.toContain(
      "v2-draft",
    );

    const loadedWithDiff = await getUserSite({ userId: "user_1" }, created.id);
    expect(loadedWithDiff?.isPublished).toBe(true);
    expect(loadedWithDiff?.hasUnpublishedChanges).toBe(true);

    // Re-publishing promotes v2-draft and marks isFirstPublish = false.
    const second = await publishUserSite({ userId: "user_1" }, created.id);
    expect(second.isFirstPublish).toBe(false);
    const liveAfterRepublish = await getPublishedSiteBySlug("maya-okafor");
    expect(liveAfterRepublish?.published.sections[0].html).toContain(
      "v2-draft",
    );

    // Unpublish takes the live page offline while preserving the draft and slug.
    const unpublished = await unpublishUserSite({ userId: "user_1" }, created.id);
    expect(unpublished?.isPublished).toBe(false);
    expect(await getPublishedSiteBySlug("maya-okafor")).toBeNull();
    const afterUnpublish = await getUserSite({ userId: "user_1" }, created.id);
    expect(afterUnpublish?.isPublished).toBe(false);
    expect(afterUnpublish?.draft.sections[0].html).toContain("v2-draft");
  });

  it("updates address, share title, and description via site settings without leaking draft edits", async () => {
    const created = await createUserSite(
      { userId: "user_1" },
      { draft: makeDoc("Live") },
    );
    await publishUserSite({ userId: "user_1" }, created.id, {
      slug: "old-name",
    });

    // Edit draft content (unpublished).
    await saveUserSiteDraft({ userId: "user_1" }, created.id, {
      draft: makeDoc("Secret Draft"),
    });

    // Save site settings (new slug, share title, share description).
    const updated = await updateUserSiteSettings(
      { userId: "user_1" },
      created.id,
      {
        slug: "new-name",
        title: "New Share Title",
        description: "New share description",
      },
    );

    expect(updated.slug).toBe("new-name");
    expect(updated.title).toBe("New Share Title");
    expect(updated.description).toBe("New share description");
    expect(updated.hasUnpublishedChanges).toBe(true);

    // Old slug is gone, new slug serves updated metadata with original published sections.
    expect(await getPublishedSiteBySlug("old-name")).toBeNull();
    const live = await getPublishedSiteBySlug("new-name");
    expect(live?.published.page.title).toBe("New Share Title");
    expect(live?.published.page.description).toBe("New share description");
    expect(live?.published.sections[0].html).toContain("Live");
    expect(live?.published.sections[0].html).not.toContain("Secret Draft");

    // Reserved slugs are rejected.
    await expect(
      updateUserSiteSettings({ userId: "user_1" }, created.id, {
        slug: "dashboard",
      }),
    ).rejects.toBeInstanceOf(SitePublishError);
  });
});
