"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { normalizeSlug, suggestSlugFromTitle, validateSlug } from "@/lib/site/slug";
import { SITE_LIMITS, type SiteDocument } from "@/lib/site/types";
import styles from "./editor.module.css";

export type PublishModalTab = "publish" | "settings";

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

type PublishModalProps = {
  open: boolean;
  initialTab: PublishModalTab;
  site: SiteDocument;
  siteId: string | null;
  slug: string | null;
  isPublished: boolean;
  publishedAt: string | null;
  hasUnpublishedChanges: boolean;
  canManageSite?: boolean;
  onClose: () => void;
  onPublish: (slug: string) => Promise<{ ok: boolean; error?: string }>;
  onUnpublish: () => Promise<{ ok: boolean; error?: string }>;
  onSaveSettings: (input: {
    slug: string;
    title: string;
    description: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onCopyLink: (label: string) => void;
};

const SHARE_SOURCES = [
  { id: "linkedin", label: "LinkedIn" },
  { id: "github", label: "GitHub" },
  { id: "instagram", label: "Instagram" },
] as const;

function formatPublishedTime(iso: string | null): string {
  if (!iso) return "";
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return "Published just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `Published ${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `Published ${diffHr}h ago`;
  return `Published ${new Date(ts).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}`;
}

export function PublishModal(props: PublishModalProps) {
  if (!props.open) return null;
  return (
    <PublishModalContent
      key={`${props.initialTab}:${props.siteId ?? "new"}:${props.slug ?? ""}`}
      {...props}
    />
  );
}

function PublishModalContent({
  initialTab,
  site,
  siteId,
  slug,
  isPublished,
  publishedAt,
  hasUnpublishedChanges,
  canManageSite = true,
  onClose,
  onPublish,
  onUnpublish,
  onSaveSettings,
  onCopyLink,
}: PublishModalProps) {
  const [tab, setTab] = useState<PublishModalTab>(initialTab);
  const [slugInput, setSlugInput] = useState<string>(
    slug ?? suggestSlugFromTitle(site.page.title),
  );
  const [titleInput, setTitleInput] = useState<string>(site.page.title);
  const [descriptionInput, setDescriptionInput] = useState<string>(
    site.page.description,
  );
  const [remoteCheck, setRemoteCheck] = useState<RemoteSlugCheck | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Close on Escape.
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
    localValidation.ok && (!slug || localValidation.slug !== slug);

  // Live debounced slug availability check.
  useEffect(() => {
    if (!needsRemoteCheck || !localValidation.ok) return;

    const targetSlug = localValidation.slug;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const params = new URLSearchParams({ slug: targetSlug });
        if (siteId) params.set("siteId", siteId);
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
  }, [needsRemoteCheck, localValidation, siteId]);

  const slugCheck: SlugCheckState = useMemo(() => {
    const trimmed = slugInput.trim();
    if (!trimmed) {
      return {
        status: "unavailable",
        reason: "Choose an address for your site.",
      };
    }
    if (!localValidation.ok) {
      return { status: "unavailable", reason: localValidation.error };
    }
    if (slug && localValidation.slug === slug) {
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
  }, [slugInput, localValidation, slug, remoteCheck]);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://folio.site";
  const liveSlug = slug ?? normalizedSlug;
  const livePath = `/s/${liveSlug}`;
  const liveFullUrl = `${origin}${livePath}`;

  async function handlePublishSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const targetSlug = isPublished && slug ? slug : normalizedSlug;
      const result = await onPublish(targetSlug);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Unable to publish site.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRepublishClick() {
    if (submitting || !slug) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const result = await onPublish(slug);
      if (!result.ok) {
        setErrorMessage(result.error ?? "Unable to publish changes.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSettingsSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const result = await onSaveSettings({
        slug: normalizedSlug,
        title: titleInput,
        description: descriptionInput,
      });
      if (!result.ok) {
        setErrorMessage(result.error ?? "Unable to save settings.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUnpublishConfirm() {
    if (submitting) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      const result = await onUnpublish();
      if (!result.ok) {
        setErrorMessage(result.error ?? "Unable to unpublish site.");
      } else {
        setConfirmUnpublish(false);
      }
    } finally {
      setSubmitting(false);
    }
  }

  function copyUrl(url: string, label: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    onCopyLink(label);
  }

  const canPublishSlug = slugCheck.status === "available";

  const canSaveSettings =
    !submitting &&
    titleInput.trim().length > 0 &&
    (slugInput.trim().length === 0
      ? !isPublished
      : slugCheck.status !== "unavailable" && slugCheck.status !== "checking");

  return (
    <div
      className={styles.modalBackdrop}
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className={styles.modalDialog}
        role="dialog"
        aria-modal="true"
        aria-label={tab === "publish" ? "Publish site" : "Site settings"}
      >
        <div className={styles.modalHeader}>
          <div className={styles.modalTabs} role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === "publish"}
              className={`${styles.modalTab} ${
                tab === "publish" ? styles.modalTabActive : ""
              }`}
              onClick={() => {
                setTab("publish");
                setErrorMessage(null);
              }}
            >
              Publish
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "settings"}
              className={`${styles.modalTab} ${
                tab === "settings" ? styles.modalTabActive : ""
              }`}
              onClick={() => {
                setTab("settings");
                setErrorMessage(null);
              }}
            >
              Site settings
            </button>
          </div>
          <button
            type="button"
            className={styles.ib}
            aria-label="Close dialog"
            onClick={onClose}
            disabled={submitting}
          >
            ✕
          </button>
        </div>

        <div className={styles.modalBody}>
          {errorMessage ? (
            <div className={styles.modalError} role="alert">
              {errorMessage}
            </div>
          ) : null}

          {tab === "publish" ? (
            isPublished && slug ? (
              <>
                <div>
                  <h2 className={styles.modalTitle}>Your site is live</h2>
                  <p className={styles.modalSub}>
                    Visitors see your published version. Draft edits stay private
                    until you publish again.
                  </p>
                </div>

                {hasUnpublishedChanges ? (
                  <div className={styles.modalBanner}>
                    <span>
                      {canManageSite
                        ? "You have unpublished changes in your draft. Publish again to update the live page."
                        : "You have unpublished changes in your draft. Only team admins can publish updates to team sites."}
                    </span>
                    {canManageSite ? (
                      <div>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnLime}`}
                          disabled={submitting}
                          onClick={() => void handleRepublishClick()}
                        >
                          {submitting ? "Publishing…" : "Publish latest changes"}
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className={styles.liveUrlCard}>
                  <div className={styles.liveUrlHeader}>
                    <span className={styles.liveBadge}>
                      <span className={styles.liveBadgeDot} aria-hidden="true" />
                      Live
                    </span>
                    <span>{formatPublishedTime(publishedAt)}</span>
                  </div>
                  <div className={styles.liveUrlRow}>
                    <span className={styles.liveUrlText}>{liveFullUrl}</span>
                    <button
                      type="button"
                      className={styles.btn}
                      onClick={() => copyUrl(liveFullUrl, "Link copied")}
                    >
                      Copy
                    </button>
                    <a
                      href={livePath}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${styles.btn} ${styles.btnLime}`}
                    >
                      Open ↗
                    </a>
                  </div>
                </div>

                <div className={styles.fieldGroup}>
                  <div className={styles.fieldLabelRow}>
                    <span>Share with source tags</span>
                    <span className={styles.fieldCount}>
                      Track where visitors come from
                    </span>
                  </div>
                  <div className={styles.shareGrid}>
                    {SHARE_SOURCES.map((source) => (
                      <button
                        key={source.id}
                        type="button"
                        className={styles.shareChip}
                        onClick={() =>
                          copyUrl(
                            `${liveFullUrl}?utm_source=${source.id}`,
                            `${source.label} link copied`,
                          )
                        }
                      >
                        Copy for {source.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={() => setTab("settings")}
                  >
                    Site settings
                  </button>
                  <button
                    type="button"
                    className={styles.btn}
                    onClick={onClose}
                  >
                    Done
                  </button>
                </div>
              </>
            ) : (
              <form
                onSubmit={(event) => void handlePublishSubmit(event)}
                className={styles.fieldGroup}
                style={{ gap: 16 }}
              >
                <div>
                  <h2 className={styles.modalTitle}>Publish your site</h2>
                  <p className={styles.modalSub}>
                    {canManageSite
                      ? "Choose an address to publish your current draft. Future draft changes won't go live until you publish again."
                      : "Only team admins can publish team sites. Your draft is saved and visible to everyone on your team."}
                  </p>
                </div>

                {canManageSite ? (
                  <>
                    <div className={styles.fieldGroup}>
                      <label htmlFor="publish-slug-input" className={styles.fieldLabelRow}>
                        <span>Site address</span>
                      </label>
                      <div className={styles.slugField}>
                        <span className={styles.slugPrefix}>/s/</span>
                        <input
                          id="publish-slug-input"
                          type="text"
                          className={styles.slugInput}
                          value={slugInput}
                          onChange={(event) =>
                            setSlugInput(event.target.value.toLowerCase())
                          }
                          placeholder="your-name"
                          autoComplete="off"
                          spellCheck={false}
                        />
                      </div>
                      {slugCheck.status === "checking" ? (
                        <span className={styles.fieldHint}>Checking availability…</span>
                      ) : slugCheck.status === "available" ? (
                        <span className={styles.fieldHintOk}>
                          /s/{slugCheck.slug} is available
                        </span>
                      ) : slugCheck.status === "unavailable" ? (
                        <span className={styles.fieldHintError}>
                          {slugCheck.reason}
                        </span>
                      ) : null}
                    </div>

                    <div className={styles.modalActions}>
                      <button
                        type="button"
                        className={styles.btn}
                        onClick={onClose}
                        disabled={submitting}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className={`${styles.btn} ${styles.btnLime}`}
                        disabled={submitting || !canPublishSlug}
                      >
                        {submitting ? "Publishing…" : "Publish site"}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className={styles.modalActions}>
                    <button
                      type="button"
                      className={styles.btn}
                      onClick={onClose}
                    >
                      Close
                    </button>
                  </div>
                )}
              </form>
            )
          ) : (
            <form
              onSubmit={(event) => void handleSettingsSubmit(event)}
              className={styles.fieldGroup}
              style={{ gap: 16 }}
            >
              <div>
                <h2 className={styles.modalTitle}>Site settings</h2>
                <p className={styles.modalSub}>
                  Set your site&apos;s address and how it looks when you share
                  the link.
                </p>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="settings-slug-input" className={styles.fieldLabelRow}>
                  <span>Site address</span>
                </label>
                <div className={styles.slugField}>
                  <span className={styles.slugPrefix}>/s/</span>
                  <input
                    id="settings-slug-input"
                    type="text"
                    className={styles.slugInput}
                    value={slugInput}
                    onChange={(event) =>
                      setSlugInput(event.target.value.toLowerCase())
                    }
                    placeholder="your-name"
                    autoComplete="off"
                    spellCheck={false}
                  />
                </div>
                {slugCheck.status === "checking" ? (
                  <span className={styles.fieldHint}>Checking availability…</span>
                ) : slugCheck.status === "available" ? (
                  <span className={styles.fieldHintOk}>
                    {slug && slugCheck.slug === slug
                      ? `Current address: /s/${slugCheck.slug}`
                      : `/s/${slugCheck.slug} is available`}
                  </span>
                ) : slugCheck.status === "unavailable" ? (
                  <span className={styles.fieldHintError}>
                    {slugCheck.reason}
                  </span>
                ) : null}
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="settings-title-input" className={styles.fieldLabelRow}>
                  <span>Share title</span>
                  <span className={styles.fieldCount}>
                    {titleInput.length}/{SITE_LIMITS.maxTitleLength}
                  </span>
                </label>
                <input
                  id="settings-title-input"
                  type="text"
                  maxLength={SITE_LIMITS.maxTitleLength}
                  className={styles.textInput}
                  value={titleInput}
                  onChange={(event) => setTitleInput(event.target.value)}
                  placeholder="Maya Okafor — Product Designer"
                />
                <span className={styles.fieldHint}>
                  Shown in browser tabs and link previews when shared.
                </span>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="settings-desc-input" className={styles.fieldLabelRow}>
                  <span>Share description</span>
                  <span className={styles.fieldCount}>
                    {descriptionInput.length}/{SITE_LIMITS.maxDescriptionLength}
                  </span>
                </label>
                <textarea
                  id="settings-desc-input"
                  maxLength={SITE_LIMITS.maxDescriptionLength}
                  className={styles.textArea}
                  value={descriptionInput}
                  onChange={(event) => setDescriptionInput(event.target.value)}
                  placeholder="A short summary people see when you share your link on LinkedIn, X, or messages."
                />
              </div>

              <div className={styles.previewCard} aria-label="Share link preview">
                <span className={styles.previewCardUrl}>
                  {origin}/s/{normalizedSlug || "your-name"}
                </span>
                <span className={styles.previewCardTitle}>
                  {titleInput.trim() || "Untitled site"}
                </span>
                <span className={styles.previewCardDesc}>
                  {descriptionInput.trim() ||
                    "Add a description so people know what your page is about when you share it."}
                </span>
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.btn}
                  onClick={onClose}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`${styles.btn} ${styles.btnLime}`}
                  disabled={!canSaveSettings}
                >
                  {submitting ? "Saving…" : "Save settings"}
                </button>
              </div>

              {isPublished ? (
                canManageSite ? (
                  <div className={styles.dangerBox}>
                    <b>Unpublish site</b>
                    <p>
                      Take /s/{slug} offline immediately. Your draft stays saved
                      here and you can publish again anytime.
                    </p>
                    <div className={styles.modalActions} style={{ justifyContent: "flex-start" }}>
                      {confirmUnpublish ? (
                        <>
                          <button
                            type="button"
                            className={`${styles.btn} ${styles.btnDanger}`}
                            disabled={submitting}
                            onClick={() => void handleUnpublishConfirm()}
                          >
                            {submitting ? "Unpublishing…" : "Confirm unpublish"}
                          </button>
                          <button
                            type="button"
                            className={styles.btn}
                            disabled={submitting}
                            onClick={() => setConfirmUnpublish(false)}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnDanger}`}
                          disabled={submitting}
                          onClick={() => setConfirmUnpublish(true)}
                        >
                          Unpublish site
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className={styles.modalBanner}>
                    <span>Only team admins can unpublish team sites.</span>
                  </div>
                )
              ) : null}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
