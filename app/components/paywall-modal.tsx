"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import type { PlanId } from "@/lib/events";
import { captureBrowserEvent } from "@/lib/events.client";

export type PaywallReason = "ai_edit_limit" | "pro_feature";

export type PaywallModalProps = {
  open: boolean;
  reason: PaywallReason;
  plan: PlanId;
  aiEditsUsed: number;
  aiEditsLimit: number;
  onClose: () => void;
};

export function PaywallModal({
  open,
  reason,
  plan,
  aiEditsUsed,
  aiEditsLimit,
  onClose,
}: PaywallModalProps) {
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      captureBrowserEvent("paywall_shown", {
        reason,
        plan,
        ai_edits_used: aiEditsUsed,
        ai_edits_limit: aiEditsLimit,
      });
    }
    wasOpenRef.current = open;
  }, [open, reason, plan, aiEditsUsed, aiEditsLimit]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isLimitReason = reason === "ai_edit_limit";
  const isPro = plan === "pro";

  const heading = isLimitReason
    ? isPro
      ? `You’ve used all ${aiEditsLimit} Pro AI edits this month`
      : `You’ve used all ${aiEditsLimit} free AI edits this month`
    : "Upgrade to Folio Pro";

  const description = isLimitReason
    ? isPro
      ? "Your site stays live and hand editing stays unlimited. Your monthly AI edit allowance resets on the 1st of next month."
      : "Your site stays live and hand editing is always free. Upgrade to Pro for 200 monthly AI edits, or keep editing by hand."
    : "Unlock full visitor history by source, 200 AI edits a month, and remove the “Made with Folio” badge from your published pages.";

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/55 backdrop-blur-xs p-4"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-xl text-ink"
        role="dialog"
        aria-modal="true"
        aria-label={heading}
      >
        <div className="flex items-start justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1 text-xs font-semibold text-green">
            {isLimitReason
              ? `${aiEditsUsed}/${aiEditsLimit} AI edits used`
              : "Folio Pro"}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade dialog"
            className="rounded-lg p-1.5 text-muted hover:bg-mint hover:text-ink"
          >
            ✕
          </button>
        </div>

        <h2 className="mt-4 font-serif text-2xl font-medium tracking-tight text-ink leading-snug">
          {heading}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink2">{description}</p>

        {!isPro ? (
          <div className="mt-5 rounded-xl border border-line bg-mint/70 p-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-semibold text-ink">Pro plan</span>
              <span className="text-sm font-semibold text-green">
                $9<span className="text-xs font-normal text-muted">/month</span>
              </span>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-ink2">
              <li className="flex items-center gap-2">
                <span className="text-green font-bold" aria-hidden="true">
                  ✓
                </span>
                <span>200 AI edits every month</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green font-bold" aria-hidden="true">
                  ✓
                </span>
                <span>No “Made with Folio” badge on published sites</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="text-green font-bold" aria-hidden="true">
                  ✓
                </span>
                <span>Full visitor history, by source</span>
              </li>
            </ul>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col sm:flex-row-reverse items-stretch sm:items-center gap-2.5">
          {!isPro ? (
            <Link
              href="/pricing?source=paywall"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white no-underline transition-opacity hover:opacity-90"
            >
              Upgrade to Pro <span aria-hidden="true">→</span>
            </Link>
          ) : (
            <Link
              href="/pricing?source=paywall"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white no-underline transition-opacity hover:opacity-90"
            >
              Manage plan
            </Link>
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-full border border-line bg-white px-4 py-2.5 text-sm font-medium text-ink2 hover:text-ink"
          >
            {isLimitReason ? "Keep editing by hand" : "Not now"}
          </button>
        </div>
      </div>
    </div>
  );
}
