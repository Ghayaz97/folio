import type { NextRequest } from "next/server";
import {
  createSamplePortfolio,
  renderSitePage,
  THEME_PRESETS,
  type ThemePresetId,
} from "@/lib/site";

function parseThemePreset(raw: string | null): ThemePresetId {
  if (raw && Object.prototype.hasOwnProperty.call(THEME_PRESETS, raw)) {
    return raw as ThemePresetId;
  }
  return "paper";
}

const SITE_CSP = [
  "default-src 'none'",
  "script-src 'none'",
  "style-src 'unsafe-inline' https://fonts.googleapis.com https://api.fontshare.com",
  "font-src https://fonts.gstatic.com https://cdn.fontshare.com",
  "img-src https://*.public.blob.vercel-storage.com",
  "base-uri 'none'",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");

export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return new Response("Not Found", { status: 404 });
  }

  const preset = parseThemePreset(request.nextUrl.searchParams.get("theme"));
  const site = createSamplePortfolio(preset);
  const rendered = await renderSitePage(site);

  return new Response(rendered.html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": SITE_CSP,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "no-store",
    },
  });
}
