"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  PricingTable,
  SignInButton,
  SignUpButton,
  UserButton,
  useAuth,
} from "@clerk/nextjs";
import { TeamSwitcher } from "@/app/components/team-switcher";
import type { EventPayload, PlanId } from "@/lib/events";
import { captureBrowserEvent } from "@/lib/events.client";

type CheckoutSource = EventPayload<"checkout_started">["source"];

type PricingClientProps = {
  isSignedIn: boolean;
  plan: PlanId;
  usage: {
    used: number;
    limit: number;
    remaining: number;
  } | null;
  source: CheckoutSource;
};

const CHECKOUT_DRAWER_SELECTOR =
  '[class*="cl-checkout"], [class*="cl-drawerRoot"], [data-clerk-component="Checkout"]';

function isCheckoutDrawerVisible(): boolean {
  if (typeof document === "undefined") return false;
  return document.querySelector(CHECKOUT_DRAWER_SELECTOR) !== null;
}

const DARK_CLERK_APPEARANCE = {
  variables: {
    colorPrimary: "#228549",
    colorPrimaryForeground: "#ffffff",
    colorBackground: "#171c18",
    colorForeground: "#f3f7f2",
    colorMutedForeground: "#94a69a",
    colorMuted: "#111512",
    colorNeutral: "#f3f7f2",
    colorInput: "#111512",
    colorInputForeground: "#f3f7f2",
    colorBorder: "rgba(255, 255, 255, 0.08)",
    colorRing: "rgba(71, 224, 123, 0.45)",
    borderRadius: "0.875rem",
    fontFamily: "var(--sans)",
  },
  elements: {
    pricingTableCard: {
      backgroundColor: "#171c18",
      border: "1px solid rgba(255, 255, 255, 0.08)",
      borderRadius: "1rem",
      boxShadow:
        "0 24px 60px rgba(0, 0, 0, 0.42), 0 1px 0 rgba(255, 255, 255, 0.04) inset",
    },
    pricingTableCardHeader: {
      backgroundColor: "#1a201b",
      borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
    },
    pricingTableCardFeatures: {
      backgroundColor: "#111512",
    },
    pricingTableCardFooter: {
      backgroundColor: "#171c18",
      borderTop: "1px solid rgba(255, 255, 255, 0.06)",
    },
    pricingTableCardFooterButton: {
      backgroundColor: "#228549",
      color: "#ffffff",
      fontWeight: "600",
      borderRadius: "0.625rem",
      boxShadow: "0 1px 0 rgba(255, 255, 255, 0.14) inset",
    },
    badge: {
      backgroundColor: "#228549",
      color: "#ffffff",
      fontWeight: "600",
    },
  },
} as const;

export function PricingClient({
  isSignedIn,
  plan,
  usage,
  source,
}: PricingClientProps) {
  const { has } = useAuth();
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const drawerOpenRef = useRef(false);
  const lastTrackedAtRef = useRef(0);

  // Prefer live Clerk session status when loaded so upgrading updates the UI immediately.
  const livePlan: PlanId = has ? (has({ plan: "pro" }) ? "pro" : "free") : plan;

  useEffect(() => {
    const trackCheckoutStarted = () => {
      const now = Date.now();
      // Deduplicate rapid click + drawer mount events within a 2-second window.
      if (now - lastTrackedAtRef.current < 2000) {
        return;
      }
      lastTrackedAtRef.current = now;
      captureBrowserEvent("checkout_started", {
        plan: "pro",
        interval: "monthly",
        source,
      });
    };

    // Watch for Clerk's in-app checkout drawer mounting in the DOM.
    const observer = new MutationObserver(() => {
      const isOpen = isCheckoutDrawerVisible();
      if (isOpen && !drawerOpenRef.current) {
        drawerOpenRef.current = true;
        trackCheckoutStarted();
      } else if (!isOpen && drawerOpenRef.current) {
        drawerOpenRef.current = false;
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    // Fallback: detect clicks on subscribe/upgrade CTA buttons inside PricingTable.
    const container = tableContainerRef.current;
    const handleClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const button = target?.closest("button");
      if (!button) return;

      const label = (button.textContent ?? "").trim().toLowerCase();
      if (
        label.includes("subscribe") ||
        label.includes("upgrade") ||
        label.includes("get started") ||
        label.includes("switch") ||
        label.includes("pro")
      ) {
        // Ignore period toggle switches (e.g., Monthly / Annual).
        if (
          button.getAttribute("role") === "switch" ||
          button.getAttribute("role") === "tab"
        ) {
          return;
        }
        trackCheckoutStarted();
      }
    };

    container?.addEventListener("click", handleClick, true);

    return () => {
      observer.disconnect();
      container?.removeEventListener("click", handleClick, true);
    };
  }, [source]);

  return (
    <main className="min-h-screen bg-[#151e16] bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(46,158,86,0.16),transparent_68%)] text-[#f3f7f2] flex flex-col">
      <header className="w-full border-b border-white/[0.06]">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 font-serif text-xl font-medium tracking-tight text-[#f3f7f2] no-underline hover:opacity-90 transition-opacity"
          >
            <span
              aria-hidden="true"
              className="relative inline-block w-[22px] h-[22px] rounded-[7px] bg-gradient-to-br from-[#239c55] to-[#0b3a1e] shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
            >
              <span className="absolute right-1 top-1 w-[7px] h-[7px] rounded-full bg-lime shadow-[0_0_8px_var(--lime)]" />
            </span>
            Folio
          </Link>

          <div className="flex items-center gap-4">
            {isSignedIn ? (
              <>
                <Link
                  href="/dashboard"
                  className="text-sm font-medium text-white/75 no-underline hover:text-white transition-colors"
                >
                  Your sites →
                </Link>
                <TeamSwitcher tone="dark" />
                <UserButton />
              </>
            ) : (
              <>
                <SignInButton>
                  <button
                    type="button"
                    className="text-sm font-medium text-white/75 hover:text-white transition-colors"
                  >
                    Log in
                  </button>
                </SignInButton>
                <SignUpButton>
                  <button
                    type="button"
                    className="rounded-full bg-[#228549] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#299c56] transition-colors"
                  >
                    Create your site
                  </button>
                </SignUpButton>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="flex-1 w-full max-w-4xl mx-auto px-6 py-14 sm:py-20 flex flex-col items-center">
        <div className="max-w-2xl text-center">
          <p className="text-xs font-medium tracking-wide text-glow">Pricing</p>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl md:text-[56px] font-normal tracking-tight text-white leading-[1.08]">
            Free to start.{" "}
            <em className="italic font-normal text-[#e9f5ec]">
              Pro when it counts.
            </em>
          </h1>
          <p className="mt-4 max-w-md mx-auto text-sm sm:text-[15px] text-white/65 leading-relaxed">
            Build and publish for free. Upgrade when you want more AI help and
            the full picture of who visits.
          </p>
        </div>

        {isSignedIn && usage ? (
          <div className="mt-7 inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-4 py-1.5 text-xs text-white/70 backdrop-blur-xs">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                livePlan === "pro"
                  ? "bg-[#228549] text-white"
                  : "bg-white/[0.08] text-glow"
              }`}
            >
              {livePlan === "pro" ? "Pro plan" : "Free plan"}
            </span>
            <span>
              <strong className="font-semibold text-white tabular-nums">
                {usage.used} / {livePlan === "pro" ? 200 : usage.limit}
              </strong>{" "}
              AI edits used this month
            </span>
          </div>
        ) : null}

        <div
          ref={tableContainerRef}
          className="mt-10 w-full max-w-[740px]"
        >
          <PricingTable
            for="user"
            newSubscriptionRedirectUrl="/dashboard?upgraded=1"
            appearance={DARK_CLERK_APPEARANCE}
            checkoutProps={{ appearance: DARK_CLERK_APPEARANCE }}
            fallback={
              <div className="py-16 text-center text-sm text-white/50">
                Loading pricing plans…
              </div>
            }
          />
        </div>

        <p className="mt-8 text-xs text-white/45 text-center">
          Cancel anytime. AI edits reset on the 1st of each month, and editing
          by hand is always free.
        </p>
      </section>
    </main>
  );
}
