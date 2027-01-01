import { describe, expect, it } from "vitest";
import {
  EDITOR_HIDDEN_CLASS,
  getAlignFromClassList,
  getThemeMode,
  hideElementClassList,
  isBoldClassList,
  isHiddenElementClassList,
  isItalicClassList,
  normalizeUserHref,
  setAlignClassList,
  showElementClassList,
  toggleBoldClassList,
  toggleItalicClassList,
} from "../dom-ops";

describe("editor class helpers", () => {
  it("toggles bold font weight cleanly while replacing other weight utilities", () => {
    expect(isBoldClassList("text-lg font-normal text-fg")).toBe(false);
    const bolded = toggleBoldClassList("text-lg font-normal text-fg");
    expect(bolded).toBe("text-lg text-fg font-bold");
    expect(isBoldClassList(bolded)).toBe(true);

    const unbolded = toggleBoldClassList("text-lg font-semibold text-fg");
    expect(unbolded).toBe("text-lg text-fg font-normal");
    expect(isBoldClassList(unbolded)).toBe(false);
  });

  it("toggles italic cleanly", () => {
    expect(isItalicClassList("text-fg")).toBe(false);
    const italicized = toggleItalicClassList("text-fg not-italic");
    expect(italicized).toBe("text-fg italic");
    expect(isItalicClassList(italicized)).toBe(true);

    const plain = toggleItalicClassList(italicized);
    expect(plain).toBe("text-fg");
    expect(isItalicClassList(plain)).toBe(false);
  });

  it("sets text alignment without duplicating alignment utilities", () => {
    const centered = setAlignClassList("text-lg text-left", "center");
    expect(centered).toBe("text-lg text-center");
    expect(getAlignFromClassList(centered)).toBe("center");

    const right = setAlignClassList(centered, "right");
    expect(right).toBe("text-lg text-right");
    expect(getAlignFromClassList(right)).toBe("right");

    const left = setAlignClassList(right, "left");
    expect(left).toBe("text-lg text-left");
    expect(getAlignFromClassList(left)).toBe("left");
  });

  it("hides and restores elements with the editor hidden class", () => {
    const hidden = hideElementClassList("inline-flex items-center gap-2");
    expect(hidden).toContain(EDITOR_HIDDEN_CLASS);
    expect(isHiddenElementClassList(hidden)).toBe(true);

    // Idempotent
    expect(hideElementClassList(hidden)).toBe(hidden);

    const shown = showElementClassList(hidden);
    expect(shown).toBe("inline-flex items-center gap-2");
    expect(isHiddenElementClassList(shown)).toBe(false);
  });

  it("normalizes user-entered href values", () => {
    expect(normalizeUserHref("github.com/maya")).toBe("https://github.com/maya");
    expect(normalizeUserHref("https://example.com")).toBe("https://example.com");
    expect(normalizeUserHref("maya@okafor.dev")).toBe("mailto:maya@okafor.dev");
    expect(normalizeUserHref("#work")).toBe("#work");
    expect(normalizeUserHref("mailto:a@b.com")).toBe("mailto:a@b.com");
    expect(normalizeUserHref("   ")).toBe("");
  });

  it("detects light vs dark theme mode from bg hex", () => {
    expect(getThemeMode("#FBFAF7")).toBe("light");
    expect(getThemeMode("#0C0C0D")).toBe("dark");
  });
});
