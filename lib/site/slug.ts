/**
 * Slug normalization, validation, reserved-name blocking, and title suggestions
 * for published Folio sites at `/s/[slug]`.
 */

export const MIN_SLUG_LENGTH = 3;
export const MAX_SLUG_LENGTH = 48;

const SLUG_FORMAT_RE = /^[a-z0-9](?:[a-z0-9-]{1,46}[a-z0-9])?$/;

/**
 * Reserved slugs that cannot be claimed by user sites.
 */
export const RESERVED_SLUGS: ReadonlySet<string> = new Set([
  "admin",
  "administrator",
  "api",
  "app",
  "assets",
  "auth",
  "billing",
  "blog",
  "cdn",
  "clerk",
  "contact",
  "dashboard",
  "dev",
  "docs",
  "edit",
  "editor",
  "favicon",
  "folio",
  "help",
  "home",
  "index",
  "legal",
  "login",
  "logout",
  "mail",
  "new",
  "next",
  "null",
  "posthog",
  "preview",
  "pricing",
  "privacy",
  "public",
  "robots",
  "root",
  "s",
  "settings",
  "sign-in",
  "sign-up",
  "signin",
  "signup",
  "site",
  "sitemap",
  "sites",
  "static",
  "status",
  "support",
  "terms",
  "test",
  "undefined",
  "www",
]);

/**
 * Normalizes arbitrary user input into a lowercase URL-safe slug candidate.
 */
export function normalizeSlug(raw: string): string {
  return raw
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-$/g, "");
}

export type SlugValidationResult =
  | { ok: true; slug: string }
  | { ok: false; slug: string; error: string };

/**
 * Validates a slug string against format, length, and reserved-name rules.
 */
export function validateSlug(raw: string): SlugValidationResult {
  const slug = normalizeSlug(raw);

  if (!slug) {
    return {
      ok: false,
      slug: "",
      error: "Choose an address for your site.",
    };
  }

  if (slug.length < MIN_SLUG_LENGTH) {
    return {
      ok: false,
      slug,
      error: `Address must be at least ${MIN_SLUG_LENGTH} characters.`,
    };
  }

  if (slug.length > MAX_SLUG_LENGTH) {
    return {
      ok: false,
      slug,
      error: `Address must be at most ${MAX_SLUG_LENGTH} characters.`,
    };
  }

  if (!SLUG_FORMAT_RE.test(slug) || slug.includes("--")) {
    return {
      ok: false,
      slug,
      error: "Use lowercase letters, numbers, and single hyphens only.",
    };
  }

  if (RESERVED_SLUGS.has(slug)) {
    return {
      ok: false,
      slug,
      error: `"${slug}" is reserved. Try another address.`,
    };
  }

  return { ok: true, slug };
}

/**
 * Derives a friendly initial slug suggestion from a site's title.
 */
export function suggestSlugFromTitle(title: string): string {
  const primary = title.split(/[—–|]/)[0]?.trim() || title;
  const candidate = normalizeSlug(primary);
  const check = validateSlug(candidate);
  if (check.ok) {
    return check.slug;
  }
  if (candidate && RESERVED_SLUGS.has(candidate)) {
    const withSuffix = `${candidate}-site`;
    if (validateSlug(withSuffix).ok) {
      return withSuffix;
    }
  }
  return "my-site";
}
