"use client";

import { useEffect } from "react";
import { useUser } from "@clerk/nextjs";
import {
  identifyBrowserUser,
  resetBrowserUser,
} from "@/lib/events.client";
import { readPrompt } from "@/lib/prompt-storage";

// Prevents duplicate POSTs within the same page lifecycle (e.g. React Strict
// Mode double effects or rapid client-side navigations before `user.reload()`).
const syncedUserIds = new Set<string>();

function hasTrackedSignup(metadata: unknown): boolean {
  if (!metadata || typeof metadata !== "object") {
    return false;
  }
  const value = (metadata as Record<string, unknown>).signupTrackedAt;
  return typeof value === "string" && value.length > 0;
}

export function AccountAnalytics() {
  const { isLoaded, isSignedIn, user } = useUser();

  useEffect(() => {
    // Published sites under /s/ never run PostHog or account analytics.
    if (window.location.pathname.startsWith("/s/")) {
      return;
    }

    if (!isLoaded) {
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

    identifyBrowserUser(user.id, properties);

    if (hasTrackedSignup(user.publicMetadata) || syncedUserIds.has(user.id)) {
      return;
    }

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
  }, [isLoaded, isSignedIn, user]);

  return null;
}
