import { describe, expect, it } from "vitest";
import {
  normalizeSlug,
  RESERVED_SLUGS,
  suggestSlugFromTitle,
  validateSlug,
} from "../slug";

describe("lib/site/slug", () => {
  it("normalizes accents, uppercase, spaces, and punctuation", () => {
    expect(normalizeSlug("  Maya Okafor! ")).toBe("maya-okafor");
    expect(normalizeSlug("Café Studio — #7")).toBe("cafe-studio-7");
    expect(normalizeSlug("---hello---world---")).toBe("hello-world");
  });

  it("validates well-formed slugs and rejects too-short or reserved slugs", () => {
    expect(validateSlug("maya-okafor")).toEqual({
      ok: true,
      slug: "maya-okafor",
    });

    const tooShort = validateSlug("ab");
    expect(tooShort.ok).toBe(false);

    const reserved = validateSlug("dashboard");
    expect(reserved.ok).toBe(false);
    expect(RESERVED_SLUGS.has("api")).toBe(true);
    expect(RESERVED_SLUGS.has("editor")).toBe(true);
    expect(RESERVED_SLUGS.has("sign-in")).toBe(true);
  });

  it("derives clean suggestions from page titles", () => {
    expect(suggestSlugFromTitle("Maya Okafor — Product Designer")).toBe(
      "maya-okafor",
    );
    expect(suggestSlugFromTitle("Dashboard")).toBe("dashboard-site");
    expect(suggestSlugFromTitle("!!!")).toBe("my-site");
  });
});
