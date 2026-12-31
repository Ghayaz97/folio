import { auth, currentUser } from "@clerk/nextjs/server";
import type { Metadata } from "next";
import { ComingSoonDashboard } from "./dashboard-client";

export const metadata: Metadata = {
  title: "Your site is coming — Folio",
};

export default async function DashboardPage() {
  await auth.protect();

  const user = await currentUser();
  const firstName = user?.firstName ?? null;
  const email = user?.primaryEmailAddress?.emailAddress ?? null;

  return <ComingSoonDashboard firstName={firstName} email={email} />;
}
