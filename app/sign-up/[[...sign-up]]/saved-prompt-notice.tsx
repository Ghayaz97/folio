"use client";

import { useSyncExternalStore } from "react";
import { readPrompt, subscribePrompt } from "@/lib/prompt-storage";

export function SavedPromptNotice() {
  const prompt = useSyncExternalStore(
    subscribePrompt,
    readPrompt,
    () => null
  );

  if (!prompt) {
    return null;
  }

  return (
    <div className="mb-6 w-full max-w-[400px] rounded-2xl border border-white/10 bg-[#111a14]/85 px-4 py-3 text-left shadow-lg backdrop-blur-md">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-glow">
        <span
          aria-hidden="true"
          className="inline-block h-2 w-2 rounded-full bg-glow"
        />
        Prompt saved
      </div>
      <p className="mt-1 line-clamp-2 text-sm text-white/75">{prompt}</p>
    </div>
  );
}
