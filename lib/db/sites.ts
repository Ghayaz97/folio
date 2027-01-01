import { Prisma } from "@/lib/generated/prisma/client";
import { updatePageInfo } from "@/lib/site/mutations";
import { cleanSite } from "@/lib/site/sanitize";
import { normalizeSlug, validateSlug } from "@/lib/site/slug";
import type { SiteDocument, SiteFontName } from "@/lib/site/types";
import { prisma } from "./prisma";

export const MAX_SITE_VERSIONS = 20;

export type SitePublishErrorCode = "INVALID_SLUG" | "SLUG_TAKEN" | "NOT_FOUND";

export class SitePublishError extends Error {
  readonly code: SitePublishErrorCode;

  constructor(code: SitePublishErrorCode, message: string) {
    super(message);
    this.name = "SitePublishError";
    this.code = code;
  }
}

export type SiteScope = {
  userId: string;
  orgId?: string | null;
};

export type SiteThemePreview = {
  bg: string;
  surface: string;
  fg: string;
  accent: string;
  displayFont: SiteFontName;
};

export type SiteSummary = {
  id: string;
  orgId: string | null;
  title: string;
  description: string;
  slug: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  sectionCount: number;
  theme: SiteThemePreview;
  createdAt: string;
  updatedAt: string;
};

export type SiteVersionEntry = {
  id: string;
  snapshot: SiteDocument;
  createdAt: string;
};

export type LoadedSite = {
  id: string;
  orgId: string | null;
  title: string;
  slug: string | null;
  draft: SiteDocument;
  published: SiteDocument | null;
  isPublished: boolean;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  versions: SiteVersionEntry[];
  createdAt: string;
  updatedAt: string;
};

export type SlugAvailabilityResult = {
  available: boolean;
  slug: string;
  reason?: string;
};

export type PublishSiteResult = {
  id: string;
  orgId: string | null;
  slug: string;
  title: string;
  publishedAt: string;
  isFirstPublish: boolean;
  draft: SiteDocument;
  published: SiteDocument;
};

export type UnpublishSiteResult = {
  id: string;
  slug: string | null;
  isPublished: false;
  publishedAt: null;
};

export type UpdateSiteSettingsInput = {
  slug?: string;
  title?: string;
  description?: string;
};

export type UpdateSiteSettingsResult = {
  id: string;
  slug: string | null;
  title: string;
  description: string;
  isPublished: boolean;
  publishedAt: string | null;
  updatedAt: string;
  draft: SiteDocument;
  published: SiteDocument | null;
  hasUnpublishedChanges: boolean;
};

export type PublishedSiteRecord = {
  id: string;
  userId: string;
  orgId: string | null;
  slug: string;
  published: SiteDocument;
  publishedAt: string;
};

export type SaveDraftInput = {
  draft: SiteDocument;
  /**
   * Snapshot to record as a historical version when `recordVersion` is true.
   * Defaults to the currently stored `site.draft` in the database.
   */
  previousSnapshot?: SiteDocument | null;
  /**
   * Database version IDs that were popped by Undo since the last save.
   */
  trimmedVersionIds?: string[];
  /**
   * Whether to append a new version snapshot (true for edits, false for pure undo).
   */
  recordVersion?: boolean;
};

export type SaveDraftResult = {
  id: string;
  title: string;
  updatedAt: string;
  savedVersionId: string | null;
};

function toJsonValue(doc: SiteDocument): Prisma.InputJsonValue {
  return doc as unknown as Prisma.InputJsonValue;
}

export function normalizeStoredSite(raw: unknown): SiteDocument {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return cleanSite({});
  }
  return cleanSite(raw as Parameters<typeof cleanSite>[0]);
}

export function isSiteDocumentPayload(value: unknown): value is SiteDocument {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<SiteDocument>;
  return (
    candidate.version === 1 &&
    typeof candidate.page === "object" &&
    candidate.page !== null &&
    typeof candidate.theme === "object" &&
    candidate.theme !== null &&
    Array.isArray(candidate.sections)
  );
}

function hasDraftDiff(
  draft: SiteDocument,
  published: SiteDocument | null,
): boolean {
  if (!published) return false;
  return JSON.stringify(draft) !== JSON.stringify(published);
}

function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  );
}

function normalizeOrgId(orgId?: string | null): string | null {
  if (typeof orgId !== "string") return null;
  const trimmed = orgId.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildSiteOwnerWhere(scope: SiteScope): Prisma.SiteWhereInput {
  const orgId = normalizeOrgId(scope.orgId);
  if (orgId) {
    return { orgId };
  }
  return { userId: scope.userId, orgId: null };
}

function toSiteSummary(row: {
  id: string;
  orgId: string | null;
  title: string;
  slug: string | null;
  draft: unknown;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): SiteSummary {
  const doc = normalizeStoredSite(row.draft);
  const isPublished = row.publishedAt !== null && Boolean(row.slug);
  return {
    id: row.id,
    orgId: row.orgId,
    title: row.title || doc.page.title,
    description: doc.page.description,
    slug: row.slug,
    isPublished,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    sectionCount: doc.sections.filter((s) => s.visible).length,
    theme: {
      bg: doc.theme.bg,
      surface: doc.theme.surface,
      fg: doc.theme.fg,
      accent: doc.theme.accent,
      displayFont: doc.theme.displayFont,
    },
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listUserSites(scope: SiteScope): Promise<SiteSummary[]> {
  const rows = await prisma.site.findMany({
    where: buildSiteOwnerWhere(scope),
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      orgId: true,
      title: true,
      slug: true,
      draft: true,
      publishedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return rows.map(toSiteSummary);
}

export async function getUserSite(
  scope: SiteScope,
  siteId: string,
): Promise<LoadedSite | null> {
  const row = await prisma.site.findFirst({
    where: { id: siteId, ...buildSiteOwnerWhere(scope) },
    include: {
      versions: {
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take: MAX_SITE_VERSIONS,
      },
    },
  });

  if (!row) return null;

  // Versions are fetched newest-first for the `take` limit, then reversed to
  // oldest-first so the array maps directly to the editor's undo stack.
  const versions: SiteVersionEntry[] = [...row.versions]
    .reverse()
    .map((version) => ({
      id: version.id,
      snapshot: normalizeStoredSite(version.snapshot),
      createdAt: version.createdAt.toISOString(),
    }));

  const draft = normalizeStoredSite(row.draft);
  const published =
    row.published !== null ? normalizeStoredSite(row.published) : null;
  const isPublished = published !== null && row.publishedAt !== null && Boolean(row.slug);

  return {
    id: row.id,
    orgId: row.orgId,
    title: row.title,
    slug: row.slug,
    draft,
    published,
    isPublished,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    hasUnpublishedChanges: hasDraftDiff(draft, published),
    versions,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function createUserSite(
  scope: SiteScope,
  input: {
    draft: SiteDocument;
    previousDraft?: SiteDocument | null;
  },
): Promise<LoadedSite> {
  const cleanedDraft = cleanSite(input.draft);
  const cleanedPrevious = input.previousDraft
    ? cleanSite(input.previousDraft)
    : null;
  const shouldStoreInitialVersion =
    cleanedPrevious !== null &&
    JSON.stringify(cleanedPrevious) !== JSON.stringify(cleanedDraft);
  const orgId = normalizeOrgId(scope.orgId);

  const created = await prisma.site.create({
    data: {
      userId: scope.userId,
      orgId,
      title: cleanedDraft.page.title,
      draft: toJsonValue(cleanedDraft),
      ...(shouldStoreInitialVersion && cleanedPrevious
        ? {
            versions: {
              create: {
                snapshot: toJsonValue(cleanedPrevious),
              },
            },
          }
        : {}),
    },
    include: {
      versions: {
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      },
    },
  });

  return {
    id: created.id,
    orgId: created.orgId,
    title: created.title,
    slug: created.slug,
    draft: cleanedDraft,
    published: null,
    isPublished: false,
    publishedAt: null,
    hasUnpublishedChanges: false,
    versions: created.versions.map((version) => ({
      id: version.id,
      snapshot: normalizeStoredSite(version.snapshot),
      createdAt: version.createdAt.toISOString(),
    })),
    createdAt: created.createdAt.toISOString(),
    updatedAt: created.updatedAt.toISOString(),
  };
}

export async function saveUserSiteDraft(
  scope: SiteScope,
  siteId: string,
  input: SaveDraftInput,
): Promise<SaveDraftResult | null> {
  const cleanedDraft = cleanSite(input.draft);
  const cleanedDraftJson = JSON.stringify(cleanedDraft);
  const trimmedVersionIds = (input.trimmedVersionIds ?? []).filter(
    (id): id is string => typeof id === "string" && id.trim().length > 0,
  );
  const recordVersion = input.recordVersion !== false;

  return prisma.$transaction(async (tx) => {
    const existing = await tx.site.findFirst({
      where: { id: siteId, ...buildSiteOwnerWhere(scope) },
      select: { id: true, draft: true },
    });

    if (!existing) {
      return null;
    }

    if (trimmedVersionIds.length > 0) {
      await tx.siteVersion.deleteMany({
        where: {
          siteId: existing.id,
          id: { in: trimmedVersionIds },
        },
      });
    }

    let savedVersionId: string | null = null;
    if (recordVersion) {
      const snapshotToStore = normalizeStoredSite(
        input.previousSnapshot ?? existing.draft,
      );
      if (JSON.stringify(snapshotToStore) !== cleanedDraftJson) {
        const createdVersion = await tx.siteVersion.create({
          data: {
            siteId: existing.id,
            snapshot: toJsonValue(snapshotToStore),
          },
          select: { id: true },
        });
        savedVersionId = createdVersion.id;

        // Keep only the last MAX_SITE_VERSIONS (20) versions per site.
        const staleVersions = await tx.siteVersion.findMany({
          where: { siteId: existing.id },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          skip: MAX_SITE_VERSIONS,
          select: { id: true },
        });

        if (staleVersions.length > 0) {
          await tx.siteVersion.deleteMany({
            where: {
              id: { in: staleVersions.map((v) => v.id) },
            },
          });
        }
      }
    }

    const updated = await tx.site.update({
      where: { id: existing.id },
      data: {
        title: cleanedDraft.page.title,
        draft: toJsonValue(cleanedDraft),
      },
      select: {
        id: true,
        title: true,
        updatedAt: true,
      },
    });

    return {
      id: updated.id,
      title: updated.title,
      updatedAt: updated.updatedAt.toISOString(),
      savedVersionId,
    };
  });
}

export async function deleteUserSite(
  scope: SiteScope,
  siteId: string,
): Promise<boolean> {
  const result = await prisma.site.deleteMany({
    where: { id: siteId, ...buildSiteOwnerWhere(scope) },
  });
  return result.count > 0;
}

export async function checkSlugAvailability(
  rawSlug: string,
  excludeSiteId?: string,
  scope?: SiteScope,
): Promise<SlugAvailabilityResult> {
  const validation = validateSlug(rawSlug);
  if (!validation.ok) {
    return {
      available: false,
      slug: validation.slug,
      reason: validation.error,
    };
  }

  const existing = await prisma.site.findUnique({
    where: { slug: validation.slug },
    select: { id: true, userId: true, orgId: true },
  });

  const isOwnedExcludedSite =
    Boolean(existing && excludeSiteId && existing.id === excludeSiteId) &&
    (!scope ||
      (scope.orgId
        ? existing?.orgId === scope.orgId
        : existing?.userId === scope.userId && existing?.orgId === null));

  if (existing && !isOwnedExcludedSite) {
    return {
      available: false,
      slug: validation.slug,
      reason: "That address is already taken.",
    };
  }

  return {
    available: true,
    slug: validation.slug,
  };
}

export async function publishUserSite(
  scope: SiteScope,
  siteId: string,
  input: {
    slug?: string;
    draft?: SiteDocument;
  } = {},
): Promise<PublishSiteResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.site.findFirst({
        where: { id: siteId, ...buildSiteOwnerWhere(scope) },
        select: {
          id: true,
          orgId: true,
          slug: true,
          draft: true,
          published: true,
          publishedAt: true,
        },
      });

      if (!existing) {
        throw new SitePublishError("NOT_FOUND", "Site not found.");
      }

      const targetRawSlug = input.slug !== undefined ? input.slug : existing.slug ?? "";
      const validation = validateSlug(targetRawSlug);
      if (!validation.ok) {
        throw new SitePublishError("INVALID_SLUG", validation.error);
      }

      const conflicting = await tx.site.findUnique({
        where: { slug: validation.slug },
        select: { id: true },
      });
      if (conflicting && conflicting.id !== existing.id) {
        throw new SitePublishError(
          "SLUG_TAKEN",
          "That address is already taken.",
        );
      }

      const cleanedDraft = input.draft
        ? cleanSite(input.draft)
        : normalizeStoredSite(existing.draft);
      const isFirstPublish =
        existing.published === null && existing.publishedAt === null;
      const now = new Date();

      const updated = await tx.site.update({
        where: { id: existing.id },
        data: {
          title: cleanedDraft.page.title,
          slug: validation.slug,
          draft: toJsonValue(cleanedDraft),
          published: toJsonValue(cleanedDraft),
          publishedAt: now,
        },
        select: {
          id: true,
          orgId: true,
          slug: true,
          title: true,
          publishedAt: true,
        },
      });

      return {
        id: updated.id,
        orgId: updated.orgId,
        slug: updated.slug ?? validation.slug,
        title: updated.title,
        publishedAt: (updated.publishedAt ?? now).toISOString(),
        isFirstPublish,
        draft: cleanedDraft,
        published: cleanedDraft,
      };
    });
  } catch (error) {
    if (error instanceof SitePublishError) {
      throw error;
    }
    if (isUniqueConstraintError(error)) {
      throw new SitePublishError(
        "SLUG_TAKEN",
        "That address is already taken.",
      );
    }
    throw error;
  }
}

export async function unpublishUserSite(
  scope: SiteScope,
  siteId: string,
): Promise<UnpublishSiteResult | null> {
  const existing = await prisma.site.findFirst({
    where: { id: siteId, ...buildSiteOwnerWhere(scope) },
    select: { id: true, slug: true },
  });

  if (!existing) {
    return null;
  }

  const updated = await prisma.site.update({
    where: { id: existing.id },
    data: {
      published: Prisma.DbNull,
      publishedAt: null,
    },
    select: { id: true, slug: true },
  });

  return {
    id: updated.id,
    slug: updated.slug,
    isPublished: false,
    publishedAt: null,
  };
}

export async function updateUserSiteSettings(
  scope: SiteScope,
  siteId: string,
  input: UpdateSiteSettingsInput,
): Promise<UpdateSiteSettingsResult> {
  try {
    return await prisma.$transaction(async (tx) => {
      const existing = await tx.site.findFirst({
        where: { id: siteId, ...buildSiteOwnerWhere(scope) },
        select: {
          id: true,
          title: true,
          slug: true,
          draft: true,
          published: true,
          publishedAt: true,
        },
      });

      if (!existing) {
        throw new SitePublishError("NOT_FOUND", "Site not found.");
      }

      let nextSlug = existing.slug;
      if (input.slug !== undefined) {
        const trimmed = input.slug.trim();
        if (trimmed.length === 0) {
          if (existing.published !== null) {
            throw new SitePublishError(
              "INVALID_SLUG",
              "A published site must have an address. Unpublish first to clear it.",
            );
          }
          nextSlug = null;
        } else {
          const validation = validateSlug(trimmed);
          if (!validation.ok) {
            throw new SitePublishError("INVALID_SLUG", validation.error);
          }
          const conflicting = await tx.site.findUnique({
            where: { slug: validation.slug },
            select: { id: true },
          });
          if (conflicting && conflicting.id !== existing.id) {
            throw new SitePublishError(
              "SLUG_TAKEN",
              "That address is already taken.",
            );
          }
          nextSlug = validation.slug;
        }
      }

      const currentDraft = normalizeStoredSite(existing.draft);
      const currentPublished =
        existing.published !== null
          ? normalizeStoredSite(existing.published)
          : null;

      const pagePatch: { title?: string; description?: string } = {};
      if (input.title !== undefined) {
        pagePatch.title = input.title;
      }
      if (input.description !== undefined) {
        pagePatch.description = input.description;
      }

      const hasPagePatch =
        pagePatch.title !== undefined || pagePatch.description !== undefined;

      const nextDraft = hasPagePatch
        ? updatePageInfo(currentDraft, pagePatch)
        : currentDraft;

      // Update share metadata on the published snapshot too so Settings changes
      // to title/description take effect without publishing unfinished draft edits.
      const nextPublished =
        currentPublished && hasPagePatch
          ? updatePageInfo(currentPublished, pagePatch)
          : currentPublished;

      const updated = await tx.site.update({
        where: { id: existing.id },
        data: {
          slug: nextSlug,
          title: nextDraft.page.title,
          draft: toJsonValue(nextDraft),
          ...(nextPublished
            ? { published: toJsonValue(nextPublished) }
            : {}),
        },
        select: {
          id: true,
          slug: true,
          title: true,
          publishedAt: true,
          updatedAt: true,
        },
      });

      const isPublished =
        nextPublished !== null &&
        updated.publishedAt !== null &&
        Boolean(updated.slug);

      return {
        id: updated.id,
        slug: updated.slug,
        title: nextDraft.page.title,
        description: nextDraft.page.description,
        isPublished,
        publishedAt: updated.publishedAt
          ? updated.publishedAt.toISOString()
          : null,
        updatedAt: updated.updatedAt.toISOString(),
        draft: nextDraft,
        published: nextPublished,
        hasUnpublishedChanges: hasDraftDiff(nextDraft, nextPublished),
      };
    });
  } catch (error) {
    if (error instanceof SitePublishError) {
      throw error;
    }
    if (isUniqueConstraintError(error)) {
      throw new SitePublishError(
        "SLUG_TAKEN",
        "That address is already taken.",
      );
    }
    throw error;
  }
}

export async function getPublishedSiteBySlug(
  rawSlug: string,
): Promise<PublishedSiteRecord | null> {
  const slug = normalizeSlug(rawSlug);
  if (!slug) return null;

  const row = await prisma.site.findUnique({
    where: { slug },
    select: {
      id: true,
      userId: true,
      orgId: true,
      slug: true,
      published: true,
      publishedAt: true,
    },
  });

  if (!row || !row.slug || !row.published || !row.publishedAt) {
    return null;
  }

  return {
    id: row.id,
    userId: row.userId,
    orgId: row.orgId,
    slug: row.slug,
    published: normalizeStoredSite(row.published),
    publishedAt: row.publishedAt.toISOString(),
  };
}
