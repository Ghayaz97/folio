import type { TemplateId } from "@/lib/events";

/**
 * The landing-page prompt (and optional visual-reference template) is stashed
 * in browser storage before sending the visitor to sign-up, so the account
 * flow can pick it up and hand it to the AI builder in the editor.
 *
 * We write primarily to sessionStorage (same-tab redirects, including OAuth)
 * and keep a short-lived localStorage fallback so email verification links
 * opened in a new tab also preserve the prompt and template.
 */
export const PROMPT_STORAGE_KEY = "folio_prompt";
export const TEMPLATE_STORAGE_KEY = "folio_template";
const PENDING_PROMPT_BACKUP_KEY = "folio_prompt_pending";
const PENDING_PROMPT_TTL_MS = 30 * 60 * 1000;
const PROMPT_CHANGE_EVENT = "folio:prompt-change";

type StoredBackup = {
  prompt: string;
  template?: TemplateId | null;
  savedAt: number;
};

function isStoredTemplateId(value: unknown): value is TemplateId {
  return value === "portfolio" || value === "landing" || value === "link";
}

function notifyPromptChange(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PROMPT_CHANGE_EVENT));
}

function readBackup(): StoredBackup | null {
  try {
    const raw = window.localStorage.getItem(PENDING_PROMPT_BACKUP_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredBackup>;
    if (
      typeof parsed.prompt !== "string" ||
      typeof parsed.savedAt !== "number"
    ) {
      window.localStorage.removeItem(PENDING_PROMPT_BACKUP_KEY);
      return null;
    }
    if (Date.now() - parsed.savedAt > PENDING_PROMPT_TTL_MS) {
      window.localStorage.removeItem(PENDING_PROMPT_BACKUP_KEY);
      return null;
    }
    return {
      prompt: parsed.prompt,
      template: isStoredTemplateId(parsed.template) ? parsed.template : null,
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function savePrompt(
  prompt: string,
  template?: TemplateId | null,
): void {
  if (typeof window === "undefined") return;
  const trimmed = prompt.trim();
  if (!trimmed) {
    clearPrompt();
    return;
  }

  const resolvedTemplate =
    template !== undefined ? template : readTemplate();

  try {
    window.sessionStorage.setItem(PROMPT_STORAGE_KEY, trimmed);
    if (resolvedTemplate) {
      window.sessionStorage.setItem(TEMPLATE_STORAGE_KEY, resolvedTemplate);
    } else {
      window.sessionStorage.removeItem(TEMPLATE_STORAGE_KEY);
    }
  } catch {
    // Storage can be unavailable (private mode, disabled cookies). Sign-up
    // still works; the visitor just starts with an empty prompt.
  }
  try {
    const backup: StoredBackup = {
      prompt: trimmed,
      template: resolvedTemplate,
      savedAt: Date.now(),
    };
    window.localStorage.setItem(
      PENDING_PROMPT_BACKUP_KEY,
      JSON.stringify(backup),
    );
  } catch {
    // Ignore localStorage failures when unavailable.
  }
  notifyPromptChange();
}

export function readPrompt(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const sessionValue = window.sessionStorage.getItem(PROMPT_STORAGE_KEY);
    if (sessionValue) return sessionValue;
  } catch {
    // Fall through to localStorage backup.
  }

  const backup = readBackup();
  if (backup) {
    try {
      window.sessionStorage.setItem(PROMPT_STORAGE_KEY, backup.prompt);
      if (backup.template) {
        window.sessionStorage.setItem(TEMPLATE_STORAGE_KEY, backup.template);
      }
    } catch {
      // Ignore if sessionStorage is unavailable.
    }
    return backup.prompt;
  }
  return null;
}

export function readTemplate(): TemplateId | null {
  if (typeof window === "undefined") return null;
  try {
    const sessionValue = window.sessionStorage.getItem(TEMPLATE_STORAGE_KEY);
    if (isStoredTemplateId(sessionValue)) return sessionValue;
  } catch {
    // Fall through to localStorage backup.
  }

  const backup = readBackup();
  if (backup?.template) {
    try {
      window.sessionStorage.setItem(TEMPLATE_STORAGE_KEY, backup.template);
    } catch {
      // Ignore if sessionStorage is unavailable.
    }
    return backup.template;
  }
  return null;
}

export function clearPrompt(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(PROMPT_STORAGE_KEY);
    window.sessionStorage.removeItem(TEMPLATE_STORAGE_KEY);
  } catch {
    // Nothing to clean up when storage is unavailable.
  }
  try {
    window.localStorage.removeItem(PENDING_PROMPT_BACKUP_KEY);
  } catch {
    // Nothing to clean up when storage is unavailable.
  }
  notifyPromptChange();
}

export function subscribePrompt(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === null ||
      event.key === PROMPT_STORAGE_KEY ||
      event.key === TEMPLATE_STORAGE_KEY ||
      event.key === PENDING_PROMPT_BACKUP_KEY
    ) {
      listener();
    }
  };

  window.addEventListener(PROMPT_CHANGE_EVENT, listener);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(PROMPT_CHANGE_EVENT, listener);
    window.removeEventListener("storage", handleStorage);
  };
}
