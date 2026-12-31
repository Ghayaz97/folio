import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  createSamplePortfolio,
  renderSitePage,
  type ThemePresetId,
} from "@/lib/site";
import {
  SamplePreviewClient,
  type PreviewVariant,
} from "./sample-preview-client";

export const metadata: Metadata = {
  title: "Sample Portfolio Preview (Dev) — Folio",
  robots: { index: false, follow: false },
};

const PRESET_META: readonly { id: ThemePresetId; label: string }[] = [
  { id: "paper", label: "Editorial" },
  { id: "grid", label: "Bento" },
  { id: "studio", label: "Studio" },
];

export default async function DevSamplePage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  const variants: PreviewVariant[] = await Promise.all(
    PRESET_META.map(async ({ id, label }) => {
      const site = createSamplePortfolio(id);
      const rendered = await renderSitePage(site);
      return {
        id,
        label,
        html: rendered.html,
        cssBytes: Buffer.byteLength(rendered.css, "utf8"),
        sectionNames: rendered.site.sections
          .filter((section) => section.visible)
          .map((section) => section.name),
        displayFont: rendered.site.theme.displayFont,
        bodyFont: rendered.site.theme.bodyFont,
        accent: rendered.site.theme.accent,
        title: rendered.site.page.title,
      };
    }),
  );

  return <SamplePreviewClient variants={variants} />;
}
