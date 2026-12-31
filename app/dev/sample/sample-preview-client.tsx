"use client";

import { useState } from "react";
import Link from "next/link";
import type { ThemePresetId } from "@/lib/site/types";

export type PreviewVariant = {
  id: ThemePresetId;
  label: string;
  html: string;
  cssBytes: number;
  sectionNames: string[];
  displayFont: string;
  bodyFont: string;
  accent: string;
  title: string;
};

type SamplePreviewClientProps = {
  variants: readonly PreviewVariant[];
};

export function SamplePreviewClient({ variants }: SamplePreviewClientProps) {
  const [activeId, setActiveId] = useState<ThemePresetId>(
    variants[0]?.id ?? "paper",
  );
  const [viewport, setViewport] = useState<"desktop" | "mobile">("desktop");

  const active =
    variants.find((variant) => variant.id === activeId) ?? variants[0];

  if (!active) return null;

  const cssKb = (active.cssBytes / 1024).toFixed(1);

  return (
    <div className="min-h-screen flex flex-col bg-[#05110A] text-[#E7F3E9]">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-[#040E08]/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 font-serif text-xl font-medium tracking-tight text-[#E7F3E9] no-underline"
              aria-label="Back to Folio"
            >
              <span
                aria-hidden="true"
                className="relative inline-block h-[22px] w-[22px] rounded-[7px] bg-gradient-to-br from-[#1E8A4A] to-[#0B3A1E] shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]"
              >
                <span className="absolute right-1 top-1 h-[7px] w-[7px] rounded-full bg-lime shadow-[0_0_8px_var(--lime)]" />
              </span>
              Folio
            </Link>
            <span className="text-white/20" aria-hidden="true">
              /
            </span>
            <div className="leading-tight">
              <p className="text-sm font-medium text-[#E7F3E9]">
                {active.title}
              </p>
              <p className="text-xs text-[#8CA393]">
                {active.sectionNames.length} sections · {active.displayFont} /{" "}
                {active.bodyFont} · {cssKb} KB compiled Tailwind CSS · 0 KB JS
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Theme preset"
              className="flex items-center gap-1 rounded-xl border border-white/12 bg-black/30 p-1"
            >
              {variants.map((variant) => {
                const isActive = variant.id === active.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setActiveId(variant.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-lime/15 text-lime"
                        : "text-[#8CA393] hover:text-[#E7F3E9]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: variant.accent }}
                    />
                    {variant.label}
                  </button>
                );
              })}
            </div>

            <div
              role="group"
              aria-label="Viewport size"
              className="flex items-center gap-1 rounded-xl border border-white/12 bg-black/30 p-1"
            >
              <button
                type="button"
                onClick={() => setViewport("desktop")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewport === "desktop"
                    ? "bg-lime/15 text-lime"
                    : "text-[#8CA393] hover:text-[#E7F3E9]"
                }`}
              >
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setViewport("mobile")}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  viewport === "mobile"
                    ? "bg-lime/15 text-lime"
                    : "text-[#8CA393] hover:text-[#E7F3E9]"
                }`}
              >
                Mobile
              </button>
            </div>

            <a
              href={`/dev/sample/raw?theme=${active.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-lime px-3.5 py-1.5 text-xs font-semibold text-[#0B1A12] no-underline transition-opacity hover:opacity-90"
            >
              Open standalone HTML <span aria-hidden="true">↗</span>
            </a>
          </div>
        </div>
      </header>

      <main className="flex flex-1 justify-center overflow-auto px-4 py-6 sm:px-8 sm:py-8">
        <div
          className={`flex flex-col overflow-hidden rounded-2xl border border-white/12 bg-white shadow-[0_30px_80px_-24px_rgba(0,0,0,0.85),0_0_90px_-40px_rgba(71,224,123,0.4)] transition-[width] duration-200 ${
            viewport === "mobile" ? "w-[390px]" : "w-full max-w-[1200px]"
          }`}
        >
          <iframe
            key={active.id}
            title={`${active.title} — ${active.label} preview`}
            srcDoc={active.html}
            sandbox="allow-popups allow-popups-to-escape-sandbox"
            className="h-[calc(100vh-124px)] min-h-[760px] w-full border-0"
          />
        </div>
      </main>
    </div>
  );
}
