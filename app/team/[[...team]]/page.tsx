import {
  CreateOrganization,
  OrganizationProfile,
  UserButton,
} from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import Link from "next/link";
import { TeamSwitcher } from "@/app/components/team-switcher";

export const metadata: Metadata = {
  title: "Team — Folio",
};

export default async function TeamPage() {
  const { orgId } = await auth.protect();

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
            <Link
              href="/dashboard"
              className="text-sm font-medium text-ink2 no-underline hover:text-ink"
            >
              Dashboard
            </Link>
            <span className="text-line" aria-hidden="true">
              /
            </span>
            <span className="text-sm font-medium text-ink">
              {orgId ? "Team settings" : "Create a team"}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <TeamSwitcher tone="light" />
            <UserButton />
          </div>
        </div>
      </header>

      <section className="flex-1 w-full max-w-5xl mx-auto px-6 py-10 sm:py-14 flex flex-col items-center">
        <div className="w-full flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-ink">
              {orgId ? "Manage your team" : "Create a team"}
            </h1>
            <p className="mt-1.5 text-sm text-ink2">
              {orgId
                ? "Invite teammates to collaborate on team sites. Everyone can view and edit; admins can publish, unpublish, and delete."
                : "Start a shared workspace for your team. You can switch between your personal account and teams anytime."}
            </p>
          </div>
          <Link
            href="/dashboard"
            className="text-sm font-medium text-ink2 no-underline hover:text-ink"
          >
            ← Back to sites
          </Link>
        </div>

        <div className="w-full flex justify-center">
          {orgId ? (
            <OrganizationProfile
              routing="path"
              path="/team"
              afterLeaveOrganizationUrl="/dashboard"
            />
          ) : (
            <CreateOrganization
              routing="path"
              path="/team"
              afterCreateOrganizationUrl="/dashboard"
            />
          )}
        </div>
      </section>
    </main>
  );
}
