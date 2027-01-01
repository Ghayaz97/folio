import { SignUp } from "@clerk/nextjs";
import { Suspense } from "react";
import { AUTH_CLERK_APPEARANCE, AuthShell } from "@/app/components/auth-shell";
import { SavedPromptNotice } from "./saved-prompt-notice";

export default function SignUpPage() {
  return (
    <AuthShell>
      <SavedPromptNotice />
      <Suspense>
        <SignUp
          fallbackRedirectUrl="/dashboard"
          appearance={AUTH_CLERK_APPEARANCE}
        />
      </Suspense>
    </AuthShell>
  );
}
