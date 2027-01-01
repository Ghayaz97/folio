"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { SiteSummary } from "@/lib/db/sites";
import { normalizeSlug, suggestSlugFromTitle, validateSlug } from "@/lib/site/slug";
import { SITE_LIMITS } from "@/lib/site/types";

type SlugCheckState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available"; slug: string }
  | { status: "unavailable"; reason: string };

type RemoteSlugCheck = {
  forSlug: string;
  available: boolean;
  reason?: string;
};

type SiteSettingsModalProps = {
  site: SiteSummary | null;
  canManageSite?: boolean;
  onClose: () => void;
  onUpdated: (updated: {
    id: string;
    slug: string | null;
    title: string;
    description: string;
    isPublished: boolean;
    publishedAt: string | null;
    updatedAt?: string;
  }) => void;
};

export function SiteSettingsModal({
  site,
  canManageSite = true,
  onClose,
  onUpdated,
}: SiteSettingsModalProps) {
  if (!site) return null;
  return (
    <SiteSettingsModalContent
      key={`${site.id}:${site.slug ?? ""}:${site.isPublished}`}
      site={site}
      canManageSite={canManageSite}
      onClose={onClose}
      onUpdated={onUpdated}
    />
  );
}

function SiteSettingsModalContent({
  site,
  canManageSite,
  onClose,
  onUpdated,
}: {
  site: SiteSummary;
  canManageSite: boolean;
  onClose: () => void;
  onUpdated: SiteSettingsModalProps["onUpdated"];
}) {
  const [slugInput, setSlugInput] = useState(
    site.slug ?? suggestSlugFromTitle(site.title),
  );
  const [titleInput, setTitleInput] = useState(site.title);
  const [descriptionInput, setDescriptionInput] = useState(site.description);
  const [remoteCheck, setRemoteCheck] = useState<RemoteSlugCheck | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !submitting) {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [submitting, onClose]);

  const normalizedSlug = useMemo(() => normalizeSlug(slugInput), [slugInput]);
  const localValidation = useMemo(() => validateSlug(slugInput.trim()), [slugInput]);
  const needsRemoteCheck =
    slugInput.trim().length > 0 &&
    localValidation.ok &&
    (!site.slug || localValidation.slug !== site.slug);

  useEffect(() => {
    if (!needsRemoteCheck || !localValidation.ok) return;

    const targetSlug = localValidation.slug;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({
          slug: targetSlug,
          siteId: site.id,
        });
        const res = await fetch(`/api/sites/slug-check?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setRemoteCheck({
            forSlug: targetSlug,
            available: false,
            reason: "Unable to verify address availability right now.",
          });
          return;
        }
        const data = (await res.json()) as {
          available: boolean;
          slug: string;
          reason?: string;
        };
        setRemoteCheck({
          forSlug: targetSlug,
          available: data.available,
          reason: data.reason,
        });
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setRemoteCheck({
          forSlug: targetSlug,
          available: false,
          reason: "Unable to verify address availability right now.",
        });
      }
    }, 280);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [needsRemoteCheck, localValidation, site.id]);

  const slugCheck: SlugCheckState = useMemo(() => {
    const trimmed = slugInput.trim();
    if (!trimmed) {
      return site.isPublished
        ? {
            status: "unavailable",
            reason: "A published site must have an address.",
          }
        : { status: "idle" };
    }
    if (!localValidation.ok) {
      return { status: "unavailable", reason: localValidation.error };
    }
    if (site.slug && localValidation.slug === site.slug) {
      return { status: "available", slug: localValidation.slug };
    }
    if (remoteCheck && remoteCheck.forSlug === localValidation.slug) {
      return remoteCheck.available
        ? { status: "available", slug: localValidation.slug }
        : {
            status: "unavailable",
            reason: remoteCheck.reason ?? "That address is already taken.",
          };
    }
    return { status: "checking" };
  }, [slugInput, site.isPublished, site.slug, localValidation, remoteCheck]);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const response = await fetch(`/api/sites/${site.id}/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: slugInput.trim() ? normalizedSlug : "",
          title: titleInput,
          description: descriptionInput,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        slug?: string | null;
        title?: string;
        description?: string;
        isPublished?: boolean;
        publishedAt?: string | null;
        updatedAt?: string;
      };
      if (!response.ok) {
        setErrorMessage(data.error ?? "Unable to save settings.");
        return;
      }
      onUpdated({
        id: site.id,
        slug: data.slug ?? null,
        title: data.title ?? titleInput,
        description: data.description ?? descriptionInput,
        isPublished: Boolean(data.isPublished),
        publishedAt: data.publishedAt ?? null,
        updatedAt: data.updatedAt,
      });
      onClose();
    } catch {
      setErrorMessage("Unable to save settings right now.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUnpublish() {
    if (submitting) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const response = await fetch(`/api/sites/${site.id}/unpublish`, {
        method: "POST",
      });
      const data = (await response.json()) as {
        error?: string;
        slug?: string | null;
      };
      if (!response.ok) {
        setErrorMessage(data.error ?? "Unable to unpublish site.");
        return;
      }
      onUpdated({
        id: site.id,
        slug: data.slug ?? site.slug,
        title: site.title,
        description: site.description,
        isPublished: false,
        publishedAt: null,
      });
      setConfirmUnpublish(false);
    } catch {
      setErrorMessage("Unable to unpublish site right now.");
    } finally {
      setSubmitting(false);
    }
  }

  const canSave =
    !submitting &&
    titleInput.trim().length > 0 &&
    slugCheck.status !== "unavailable" &&
    slugCheck.status !== "checking";

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 backdrop-blur-xs p-4"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-line bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label="Site settings"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-2xl font-medium text-ink">
              Site settings
            </h2>
            <p className="mt-1 text-xs text-muted">
              Manage the address and link preview for {site.title}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close settings"
            className="rounded-lg p-1.5 text-muted hover:bg-mint hover:text-ink"
          >
            ✕
          </button>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
          >
            {errorMessage}
          </div>
        ) : null}

        <form onSubmit={(event) => void handleSave(event)} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="dash-settings-slug"
              className="block text-xs font-semibold text-ink"
            >
              Site address
            </label>
            <div className="mt-1.5 flex items-center rounded-xl border border-line bg-mint focus-within:border-green">
              <span className="pl-3 text-sm text-muted select-none">/s/</span>
              <input
                id="dash-settings-slug"
                type="text"
                value={slugInput}
                onChange={(event) =>
                  setSlugInput(event.target.value.toLowerCase())
                }
                placeholder="your-name"
                autoComplete="off"
                spellCheck={false}
                className="w-full bg-transparent px-1 py-2.5 text-sm text-ink focus:outline-none"
              />
            </div>
            {slugCheck.status === "checking" ? (
              <p className="mt-1 text-xs text-muted">Checking availability…</p>
            ) : slugCheck.status === "available" ? (
              <p className="mt-1 text-xs text-green">
                {site.slug && slugCheck.slug === site.slug
                  ? `Current address: /s/${slugCheck.slug}`
                  : `/s/${slugCheck.slug} is available`}
              </p>
            ) : slugCheck.status === "unavailable" ? (
              <p className="mt-1 text-xs text-red-600">{slugCheck.reason}</p>
            ) : null}
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="dash-settings-title" className="font-semibold text-ink">
                Share title
              </label>
              <span className="text-muted">
                {titleInput.length}/{SITE_LIMITS.maxTitleLength}
              </span>
            </div>
            <input
              id="dash-settings-title"
              type="text"
              maxLength={SITE_LIMITS.maxTitleLength}
              value={titleInput}
              onChange={(event) => setTitleInput(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-line bg-mint px-3.5 py-2.5 text-sm text-ink focus:border-green focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="dash-settings-desc" className="font-semibold text-ink">
                Share description
              </label>
              <span className="text-muted">
                {descriptionInput.length}/{SITE_LIMITS.maxDescriptionLength}
              </span>
            </div>
            <textarea
              id="dash-settings-desc"
              rows={3}
              maxLength={SITE_LIMITS.maxDescriptionLength}
              value={descriptionInput}
              onChange={(event) => setDescriptionInput(event.target.value)}
              placeholder="A short summary shown when you share the link."
              className="mt-1.5 w-full rounded-xl border border-line bg-mint px-3.5 py-2.5 text-sm text-ink focus:border-green focus:outline-none resize-y"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-full border border-line px-4 py-2 text-xs font-medium text-ink2 hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canSave}
              className="rounded-full bg-ink px-5 py-2 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-40"
            >
              {submitting ? "Saving…" : "Save settings"}
            </button>
          </div>
        </form>

        {site.isPublished ? (
          canManageSite ? (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50/70 p-4">
              <p className="text-xs font-semibold text-red-800">Unpublish site</p>
              <p className="mt-1 text-xs text-red-700/80">
                Take /s/{site.slug} offline. Your draft stays saved in Folio.
              </p>
              <div className="mt-3 flex items-center gap-2">
                {confirmUnpublish ? (
                  <>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleUnpublish()}
                      className="rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {submitting ? "Unpublishing…" : "Confirm unpublish"}
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => setConfirmUnpublish(false)}
                      className="text-xs text-muted hover:text-ink"
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirmUnpublish(true)}
                    className="rounded-full border border-red-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Unpublish site
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-line bg-mint px-3.5 py-2.5 text-xs text-ink2">
              Only team admins can unpublish team sites.
            </p>
          )
        ) : null}
      </div>
    </div>
  );
}
