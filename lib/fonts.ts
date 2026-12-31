import {
  Bricolage_Grotesque,
  Geist,
  Newsreader,
  Unbounded,
} from "next/font/google";

/**
 * Shared font loaders for the whole app. The CSS variables they expose are
 * mapped to design tokens in `app/globals.css`, so the landing page and the
 * editor use the same families.
 */

export const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
  display: "swap",
});

export const newsreader = Newsreader({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-newsreader",
  display: "swap",
});

export const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-bricolage",
  display: "swap",
});

export const unbounded = Unbounded({
  subsets: ["latin"],
  weight: "800",
  variable: "--font-unbounded",
  display: "swap",
});

export const fontVariables = [
  geist.variable,
  newsreader.variable,
  bricolageGrotesque.variable,
  unbounded.variable,
].join(" ");
