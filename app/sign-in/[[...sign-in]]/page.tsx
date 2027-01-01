import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";
import { AUTH_CLERK_APPEARANCE, AuthShell } from "@/app/components/auth-shell";

export default function SignInPage() {
  return (
    <AuthShell>
      <Suspense>
        <SignIn
          fallbackRedirectUrl="/dashboard"
          appearance={AUTH_CLERK_APPEARANCE}
        />
      </Suspense>
    </AuthShell>
  );
}
