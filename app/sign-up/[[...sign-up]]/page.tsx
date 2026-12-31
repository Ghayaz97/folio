import { SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";
import { SavedPromptNotice } from "./saved-prompt-notice";

export default function SignUpPage() {
  return (
    <main className="min-h-screen bg-mint text-ink flex flex-col">
      <header className="w-full max-w-5xl mx-auto px-6 py-6 flex items-center justify-between">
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
        <Link
          href="/"
          className="text-sm text-ink2 hover:text-ink transition-colors"
        >
          Back to home
        </Link>
      </header>
      <div className="flex-1 flex flex-col items-center justify-center px-4 pb-16">
        <SavedPromptNotice />
        <Suspense>
          <SignUp fallbackRedirectUrl="/dashboard" />
        </Suspense>
      </div>
    </main>
  );
}
