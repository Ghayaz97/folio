"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserButton, useAuth } from "@clerk/nextjs";
import { PaywallModal } from "@/app/components/paywall-modal";
import { TeamSwitcher } from "@/app/components/team-switcher";
import type { SiteViewsSummary } from "@/lib/analytics/site-views";
import type { PlanId } from "@/lib/events";
import { onAccent } from "@/lib/site/types";
import type { SiteSummary } from "@/lib/db/sites";
import {
  clearPrompt,
  readPrompt,
  savePrompt,
  subscribePrompt,
} from "@/lib/prompt-storage";
import { SiteSettingsModal } from "./site-settings-modal";

type DashboardClientProps = {
  firstName: string | null;
  email: string | null;
  activeOrgId: string | null;
  activeOrgName: string | null;
  canManageSite: boolean;
  plan: PlanId;
  aiUsage: {
    used: number;
    limit: number;
    remaining: number;
  };
  initialSites: SiteSummary[];
  siteViews: SiteViewsSummary;
};

function formatRelativeTime(iso: string): string {
  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) return "Recently";
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 45) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

export function DashboardClient({
  firstName,
  email,
  activeOrgId,
  activeOrgName,
  canManageSite,
  plan,
  aiUsage,
  initialSites,
  siteViews,
}: DashboardClientProps) {
  const router = useRouter();
  const { isLoaded: isAuthLoaded, orgId: liveOrgId } = useAuth();
  const savedPrompt = useSyncExternalStore(
    subscribePrompt,
    readPrompt,
    () => undefined,
  );

  useEffect(() => {
    if (!isAuthLoaded) return;
    if ((liveOrgId ?? null) !== activeOrgId) {
      router.refresh();
    }
  }, [isAuthLoaded, liveOrgId, activeOrgId, router]);

  const [sites, setSites] = useState<SiteSummary[]>(initialSites);
  const [draftPrompt, setDraftPrompt] = useState("");
  const [editingPrompt, setEditingPrompt] = useState(false);
  const [showNewForm, setShowNewForm] = useState(initialSites.length === 0);
  const [creatingBlank, setCreatingBlank] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [settingsSite, setSettingsSite] = useState<SiteSummary | null>(null);
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isHydrated = savedPrompt !== undefined;
  const hasPrompt = Boolean(savedPrompt && savedPrompt.trim().length > 0);

  function startEditingPrompt() {
    setDraftPrompt(savedPrompt ?? "");
    setEditingPrompt(true);
  }

  function handleBuildFromPrompt(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = draftPrompt.trim();
    if (!trimmed) return;
    savePrompt(trimmed);
    setDraftPrompt("");
    setEditingPrompt(false);
    router.push("/editor");
  }

  function handleClearPrompt() {
    clearPrompt();
    setDraftPrompt("");
    setEditingPrompt(false);
  }

  async function handleCreateBlankSite() {
    if (creatingBlank) return;
    setCreatingBlank(true);
    setErrorMessage(null);
    try {
      const response = await fetch("/api/sites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (!response.ok) {
        throw new Error("Unable to create a new site.");
      }
      const payload = (await response.json()) as {
        site?: { id?: string };
      };
      if (!payload.site?.id) {
        throw new Error("Missing site id from server.");
      }
      router.push(`/editor/${payload.site.id}`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to create a new site right now.",
      );
      setCreatingBlank(false);
    }
  }

  async function handleDeleteSite(siteId: string) {
    if (deletingId) return;
    setDeletingId(siteId);
    setErrorMessage(null);
    try {
      const response = await fetch(`/api/sites/${siteId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        throw new Error("Unable to delete this site.");
      }
      setSites((prev) => {
        const next = prev.filter((site) => site.id !== siteId);
        if (next.length === 0) {
          setShowNewForm(true);
        }
        return next;
      });
      setConfirmDeleteId(null);
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Unable to delete this site right now.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-mint text-ink flex flex-col">
      <header className="w-full border-b border-line bg-white/75 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-serif text-2xl font-medium tracking-tight text-ink no-underline"
            >
              <span
                aria-hidden="true"
                className="relative inline-block w-[22px] h-[22px] rounded-[7px] bg-gradient-to-br from-[#1e8a4a] to-[#0b3a1e] shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
              >
                <span className="absolute right-1 top-1 w-[7px] h-[7px] rounded-full bg-lime shadow-[0_0_8px_var(--lime)]" />
              </span>
              Folio
            </Link>
            <span className="text-line" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-medium text-ink2">Dashboard</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/pricing?source=settings"
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold no-underline transition-colors ${
                plan === "pro"
                  ? "bg-ink text-white hover:opacity-90"
                  : "border border-line bg-white text-ink hover:border-green"
              }`}
              title={`${aiUsage.used}/${aiUsage.limit} AI edits used this month`}
            >
              <span>{plan === "pro" ? "Pro" : "Free"}</span>
              <span className="opacity-60">·</span>
              <span className="tabular-nums">
                {aiUsage.remaining}/{aiUsage.limit} AI edits
              </span>
              {plan === "free" ? (
                <span className="text-green ml-0.5">Upgrade</span>
              ) : null}
            </Link>
            {email ? (
              <span className="hidden md:inline text-xs text-muted">
                {email}
              </span>
            ) : null}
            <TeamSwitcher tone="light" />
            <UserButton />
          </div>
        </div>
      </header>

      <section className="flex-1 w-full max-w-5xl mx-auto px-6 py-12 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-4xl sm:text-5xl font-medium tracking-tight text-ink leading-[1.08]">
              {activeOrgId
                ? activeOrgName
                  ? `${activeOrgName}’s sites`
                  : "Team sites"
                : firstName
                  ? `${firstName}’s sites`
                  : "Your sites"}
            </h1>
            <p className="mt-2 text-sm text-ink2">
              {sites.length === 0
                ? activeOrgId
                  ? "Describe a site to build with AI or start from a draft for your team."
                  : "Describe a site to build with AI or start from a draft."
                : `${sites.length} saved ${sites.length === 1 ? "site" : "sites"} · drafts autosave automatically`}
              {" · "}
              <Link
                href="/team"
                className="font-medium text-green no-underline hover:underline underline-offset-4"
              >
                {activeOrgId ? "Manage team & invite" : "Create a team"}
              </Link>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleCreateBlankSite()}
              disabled={creatingBlank}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-green disabled:opacity-50"
            >
              {creatingBlank ? "Creating…" : "New from sample"}
            </button>
            <button
              type="button"
              onClick={() => setShowNewForm((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
            >
              {showNewForm && sites.length > 0 ? "Close prompt" : "New site with AI"}
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        {errorMessage ? (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {errorMessage}
          </div>
        ) : null}

        {isHydrated && hasPrompt && !editingPrompt ? (
          <div className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-green">
                <span
                  aria-hidden="true"
                  className="inline-block h-2 w-2 rounded-full bg-glow"
                />
                Queued prompt ready to build
              </span>
              <div className="flex items-center gap-3 text-xs font-medium">
                <button
                  type="button"
                  onClick={startEditingPrompt}
                  className="text-ink2 hover:text-ink underline underline-offset-4"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleClearPrompt}
                  className="text-muted hover:text-ink"
                >
                  Clear
                </button>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-ink">
              {savedPrompt}
            </p>
            <div className="mt-4">
              <Link
                href="/editor"
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white no-underline transition-opacity hover:opacity-90"
              >
                Build my site with AI <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        ) : null}

        {editingPrompt || showNewForm ? (
          <form
            onSubmit={handleBuildFromPrompt}
            className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-xs"
          >
            <label
              htmlFor="dashboard-prompt"
              className="block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              {editingPrompt ? "Update your prompt" : "Describe a new site"}
            </label>
            <textarea
              id="dashboard-prompt"
              rows={3}
              value={draftPrompt}
              onChange={(event) => setDraftPrompt(event.target.value)}
              placeholder="Portfolio for a frontend engineer in Lisbon, 5 years, React and design systems…"
              className="mt-3 w-full rounded-xl border border-line bg-mint px-4 py-3 text-[15px] text-ink placeholder:text-muted focus:border-green focus:outline-none resize-y"
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              {editingPrompt ? (
                <button
                  type="button"
                  onClick={() => setEditingPrompt(false)}
                  className="text-sm text-muted hover:text-ink"
                >
                  Cancel
                </button>
              ) : (
                <Link
                  href="/"
                  className="text-sm text-muted hover:text-ink underline underline-offset-4"
                >
                  Or try an example on the landing page
                </Link>
              )}
              <button
                type="submit"
                disabled={!draftPrompt.trim()}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Build my site <span aria-hidden="true">→</span>
              </button>
            </div>
          </form>
        ) : null}

        {sites.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {sites.map((site) => {
              const isConfirming = confirmDeleteId === site.id;
              const isDeleting = deletingId === site.id;
              const stats = siteViews.bySiteId[site.id];
              const showStatsBlock =
                site.isPublished || (stats && stats.totalViews > 0);

              return (
                <article
                  key={site.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-xs transition-shadow hover:shadow-md"
                >
                  <Link
                    href={`/editor/${site.id}`}
                    className="block no-underline"
                  >
                    <div
                      className="relative h-28 p-4 flex flex-col justify-between border-b border-line"
                      style={{
                        backgroundColor: site.theme.bg,
                        color: site.theme.fg,
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: site.theme.surface,
                            color: site.theme.fg,
                          }}
                        >
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: site.theme.accent }}
                          />
                          {site.theme.displayFont}
                        </span>
                        <span
                          className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                          style={{
                            backgroundColor: site.isPublished
                              ? site.theme.accent
                              : site.theme.surface,
                            color: site.isPublished
                              ? onAccent(site.theme.accent)
                              : site.theme.fg,
                          }}
                        >
                          {site.isPublished && site.slug
                            ? `Live · /s/${site.slug}`
                            : "Draft"}
                        </span>
                      </div>

                      <div className="flex items-end justify-between gap-3">
                        <p className="truncate font-serif text-lg font-medium leading-tight">
                          {site.title}
                        </p>
                        <span
                          className="h-3 w-10 shrink-0 rounded-full"
                          style={{ backgroundColor: site.theme.accent }}
                        />
                      </div>
                    </div>
                  </Link>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <Link
                        href={`/editor/${site.id}`}
                        className="block truncate text-[15px] font-semibold text-ink no-underline group-hover:text-green"
                      >
                        {site.title}
                      </Link>
                      <p className="mt-1 text-xs text-muted">
                        {site.sectionCount}{" "}
                        {site.sectionCount === 1 ? "section" : "sections"} ·
                        Edited {formatRelativeTime(site.updatedAt)}
                      </p>

                      {showStatsBlock ? (
                        <div className="mt-3 rounded-xl border border-line/80 bg-mint/60 px-3 py-2.5">
                          {siteViews.status === "ok" ? (
                            <>
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-sm font-semibold text-ink tabular-nums">
                                  {(stats?.totalViews ?? 0).toLocaleString()}{" "}
                                  <span className="text-xs font-normal text-ink2">
                                    {(stats?.totalViews ?? 0) === 1
                                      ? "view"
                                      : "views"}
                                  </span>
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] text-muted">
                                    {siteViews.window === "all"
                                      ? "All time"
                                      : "Last 7 days"}
                                  </span>
                                  {plan === "free" ? (
                                    <button
                                      type="button"
                                      onClick={() => setPaywallOpen(true)}
                                      className="text-[11px] font-semibold text-green hover:underline underline-offset-2"
                                    >
                                      Full history
                                    </button>
                                  ) : null}
                                </div>
                              </div>
                              {stats && stats.topSources.length > 0 ? (
                                <div className="mt-2 flex flex-wrap gap-1.5">
                                  {stats.topSources.map((source) => (
                                    <span
                                      key={source.label}
                                      className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2 py-0.5 text-[11px] text-ink2"
                                    >
                                      <span className="max-w-[110px] truncate font-medium text-ink">
                                        {source.label}
                                      </span>
                                      <span className="text-muted tabular-nums">
                                        {source.views.toLocaleString()}
                                      </span>
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <p className="mt-1 text-[11px] text-muted">
                                  No visits recorded yet
                                </p>
                              )}
                            </>
                          ) : siteViews.status === "unconfigured" ? (
                            <p className="text-[11px] text-muted">
                              View stats unavailable — set PostHog views project
                              ID and personal API key
                            </p>
                          ) : (
                            <p className="text-[11px] text-muted">
                              View stats temporarily unavailable
                            </p>
                          )}
                        </div>
                      ) : null}
                    </div>

                    <div className="mt-4 pt-3 border-t border-line flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/editor/${site.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-ink no-underline hover:text-green"
                        >
                          Edit <span aria-hidden="true">→</span>
                        </Link>
                        {site.isPublished && site.slug ? (
                          <a
                            href={`/s/${site.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-green no-underline hover:underline underline-offset-4"
                          >
                            View live ↗
                          </a>
                        ) : null}
                      </div>

                      {canManageSite && isConfirming ? (
                        <div className="flex items-center gap-2 text-xs">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => void handleDeleteSite(site.id)}
                            className="font-semibold text-red-600 hover:text-red-700 disabled:opacity-50"
                          >
                            {isDeleting ? "Deleting…" : "Confirm"}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-muted hover:text-ink"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 text-xs">
                          <button
                            type="button"
                            onClick={() => setSettingsSite(site)}
                            className="text-ink2 hover:text-ink font-medium"
                          >
                            Settings
                          </button>
                          {canManageSite ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(site.id)}
                              className="text-muted hover:text-red-600"
                            >
                              Delete
                            </button>
                          ) : null}
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-line bg-white/60 px-6 py-10 text-center">
            <p className="font-serif text-xl text-ink">No saved sites yet</p>
            <p className="mt-1 text-sm text-ink2">
              Describe what you want above or click{" "}
              <strong className="font-medium text-ink">New from sample</strong>{" "}
              to start editing right away.
            </p>
          </div>
        )}
      </section>

      <SiteSettingsModal
        site={settingsSite}
        canManageSite={canManageSite}
        onClose={() => setSettingsSite(null)}
        onUpdated={(updated) => {
          setSites((prev) =>
            prev.map((item) =>
              item.id === updated.id
                ? {
                    ...item,
                    slug: updated.slug,
                    title: updated.title,
                    description: updated.description,
                    isPublished: updated.isPublished,
                    publishedAt: updated.publishedAt,
                    updatedAt: updated.updatedAt ?? item.updatedAt,
                  }
                : item,
            ),
          );
          setSettingsSite((prev) =>
            prev && prev.id === updated.id
              ? {
                  ...prev,
                  slug: updated.slug,
                  title: updated.title,
                  description: updated.description,
                  isPublished: updated.isPublished,
                  publishedAt: updated.publishedAt,
                }
              : prev,
          );
        }}
      />
      <PaywallModal
        open={paywallOpen}
        reason="pro_feature"
        plan={plan}
        aiEditsUsed={aiUsage.used}
        aiEditsLimit={aiUsage.limit}
        onClose={() => setPaywallOpen(false)}
      />
    </main>
  );
}
