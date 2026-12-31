"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { UserButton } from "@clerk/nextjs";
import {
  clearPrompt,
  readPrompt,
  savePrompt,
  subscribePrompt,
} from "@/lib/prompt-storage";

type ComingSoonDashboardProps = {
  firstName: string | null;
  email: string | null;
};

export function ComingSoonDashboard({
  firstName,
  email,
}: ComingSoonDashboardProps) {
  const savedPrompt = useSyncExternalStore(
    subscribePrompt,
    readPrompt,
    () => undefined
  );
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);

  const isHydrated = savedPrompt !== undefined;
  const hasPrompt = Boolean(savedPrompt && savedPrompt.trim().length > 0);

  function startEditing() {
    setDraft(savedPrompt ?? "");
    setEditing(true);
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    savePrompt(trimmed);
    setDraft("");
    setEditing(false);
  }

  function handleClear() {
    clearPrompt();
    setDraft("");
    setEditing(false);
  }

  return (
    <main className="min-h-screen bg-mint text-ink flex flex-col">
      <header className="w-full border-b border-line bg-white/75 backdrop-blur-sm">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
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
            {email ? (
              <span className="hidden sm:inline text-xs text-muted">
                {email}
              </span>
            ) : null}
            <UserButton />
          </div>
        </div>
      </header>

      <section className="flex-1 w-full max-w-2xl mx-auto px-6 py-16 sm:py-20">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1 text-xs font-semibold tracking-wide uppercase text-green">
          <span
            aria-hidden="true"
            className="inline-block h-2 w-2 rounded-full bg-glow"
          />
          {hasPrompt ? "Queued for AI build" : "Account ready"}
        </span>

        <h1 className="mt-5 font-serif text-4xl sm:text-5xl font-medium tracking-tight text-ink leading-[1.08]">
          {firstName ? `${firstName}, your` : "Your"} site is{" "}
          <em className="italic text-green">coming.</em>
        </h1>

        <p className="mt-4 text-base text-ink2 leading-relaxed max-w-xl">
          {hasPrompt
            ? "We kept what you typed on the landing page. In the next step, the AI builder will turn this description into your first draft."
            : "Your account is set up and ready. Once the AI builder is wired in, your sites will live right here."}
        </p>

        {!isHydrated ? (
          <div className="mt-8 h-36 rounded-2xl border border-line bg-white/80 animate-pulse" />
        ) : hasPrompt && !editing ? (
          <div className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-xs">
            <div className="flex items-center justify-between gap-4">
              <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                Your prompt
              </span>
              <div className="flex items-center gap-3 text-xs font-medium">
                <button
                  type="button"
                  onClick={startEditing}
                  className="text-ink2 hover:text-ink underline underline-offset-4"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="text-muted hover:text-ink"
                >
                  Clear
                </button>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-ink">
              {savedPrompt}
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleSave}
            className="mt-8 rounded-2xl border border-line bg-white p-6 shadow-xs"
          >
            <label
              htmlFor="dashboard-prompt"
              className="block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              {editing ? "Update your prompt" : "Describe your site"}
            </label>
            <textarea
              id="dashboard-prompt"
              rows={4}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Portfolio for a frontend engineer in Lisbon, 5 years, React and design systems…"
              className="mt-3 w-full rounded-xl border border-line bg-mint px-4 py-3 text-[15px] text-ink placeholder:text-muted focus:border-green focus:outline-none resize-y"
            />
            <div className="mt-4 flex items-center justify-between gap-3">
              {editing ? (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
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
                disabled={!draft.trim()}
                className="inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Save prompt
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
