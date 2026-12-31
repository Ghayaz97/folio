import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/lib/fonts";
import { AccountAnalytics } from "./account-analytics";
import "./globals.css";

export const metadata: Metadata = {
  title: "Folio — Describe it. Get a site people remember.",
  description:
    "A portfolio, a landing page or a link page. Describe it in a few sentences and get a designed site in minutes. Change anything by asking or by editing it yourself, then share one link everywhere.",
};

export const viewport: Viewport = {
  themeColor: "#020A05",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontVariables} h-full`}>
      <body className="min-h-full flex flex-col antialiased">
        <ClerkProvider
          signInUrl="/sign-in"
          signUpUrl="/sign-up"
          signInFallbackRedirectUrl="/dashboard"
          signUpFallbackRedirectUrl="/dashboard"
          afterSignOutUrl="/"
          appearance={{
            variables: {
              colorPrimary: "#1d7a42",
              colorForeground: "#0b1a12",
              colorMutedForeground: "#334a3c",
              colorBackground: "#ffffff",
              colorInput: "#f3f7f2",
              colorInputForeground: "#0b1a12",
              borderRadius: "0.75rem",
              fontFamily: "var(--sans)",
            },
          }}
        >
          <AccountAnalytics />
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}
