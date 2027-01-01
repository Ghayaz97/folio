"use client";

import { useEffect } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import {
  identifyBrowserUser,
  resetBrowserUser,
} from "@/lib/events.client";
import { readPrompt } from "@/lib/prompt-storage";

// Prevents duplicate POSTs within the same page lifecycle (e.g. React Strict
// Mode double effects or rapid client-side navigations before `user.reload()`).
const syncedUserIds = new Set<string>();
const syncedProUserIds = new Set<string>();

function hasMetadataTimestamp(metadata: unknown, key: string): boolean {
  if (!metadata || typeof metadata !== "object") {
    return false;
  }
  const value = (metadata as Record<string, unknown>)[key];
  return typeof value === "string" && value.length > 0;
}

export function AccountAnalytics() {
  const { isLoaded: isUserLoaded, isSignedIn, user } = useUser();
  const { isLoaded: isAuthLoaded, has } = useAuth();

  const isPro = Boolean(
    isAuthLoaded && isSignedIn && has?.({ plan: "pro" }),
  );

  useEffect(() => {
    // Published sites under /s/ never run PostHog or account analytics.
    if (window.location.pathname.startsWith("/s/")) {
      return;
    }

    if (!isUserLoaded) {
      return;
    }

    if (!isSignedIn || !user) {
      resetBrowserUser();
      return;
    }

    const email = user.primaryEmailAddress?.emailAddress;
    const name = user.fullName;
    const properties: Record<string, string> = {};
    if (email) properties.email = email;
    if (name) properties.name = name;
    if (isAuthLoaded) {
      properties.plan = isPro ? "pro" : "free";
    }

    identifyBrowserUser(user.id, properties);

    if (
      !hasMetadataTimestamp(user.publicMetadata, "signupTrackedAt") &&
      !syncedUserIds.has(user.id)
    ) {
      syncedUserIds.add(user.id);
      const hasPrompt = Boolean(readPrompt()?.trim());

      fetch("/api/account/signup-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ hasPrompt }),
        keepalive: true,
      })
        .then((response) => {
          if (!response.ok) {
            syncedUserIds.delete(user.id);
            return;
          }
          return user.reload().catch(() => {});
        })
        .catch(() => {
          syncedUserIds.delete(user.id);
        });
    }

    if (
      isPro &&
      !hasMetadataTimestamp(user.publicMetadata, "proSubscriptionTrackedAt") &&
      !syncedProUserIds.has(user.id)
    ) {
      syncedProUserIds.add(user.id);

      fetch("/api/account/subscription-sync", {
        method: "POST",
        keepalive: true,
      })
        .then((response) => {
          if (!response.ok) {
            syncedProUserIds.delete(user.id);
            return;
          }
          return user.reload().catch(() => {});
        })
        .catch(() => {
          syncedProUserIds.delete(user.id);
        });
    }
  }, [isUserLoaded, isAuthLoaded, isSignedIn, isPro, user]);

  return null;
}
