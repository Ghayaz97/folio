import { randomBytes } from "node:crypto";
import type { NextRequest } from "next/server";
import { getUserPlanFromClerk } from "@/lib/billing";
import { getPublishedSiteBySlug } from "@/lib/db/sites";
import type { PlanId } from "@/lib/events";
import { renderSitePage } from "@/lib/site";
import { getConfiguredBlobStoreHost } from "@/lib/site/sanitize";

const OWNER_PLAN_CACHE_TTL_MS = 5 * 60 * 1000;
const OWNER_PLAN_CACHE_MAX = 500;
const ownerPlanCache = new Map<string, { plan: PlanId; expiresAt: number }>();

async function getCachedOwnerPlan(userId: string): Promise<PlanId> {
  const now = Date.now();
  const cached = ownerPlanCache.get(userId);
  if (cached && cached.expiresAt > now) {
    return cached.plan;
  }

  const plan = await getUserPlanFromClerk(userId);
  if (ownerPlanCache.size >= OWNER_PLAN_CACHE_MAX) {
    const oldestKey = ownerPlanCache.keys().next().value;
    if (oldestKey !== undefined) {
      ownerPlanCache.delete(oldestKey);
    }
  }
  ownerPlanCache.set(userId, { plan, expiresAt: now + OWNER_PLAN_CACHE_TTL_MS });
  return plan;
}

type RouteContext = {
  params: Promise<{ slug: string }>;
};

const NOT_FOUND_CSP = [
  "default-src 'none'",
  "script-src 'none'",
  "style-src 'unsafe-inline'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

const NOT_FOUND_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Site not found — Folio</title>
    <style>
      *{box-sizing:border-box}
      body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#fbfaf7;color:#141412;font-family:system-ui,-apple-system,BlinkMacSystemFont,sans-serif;-webkit-font-smoothing:antialiased}
      main{max-width:420px;text-align:center}
      h1{margin:0 0 8px;font-size:24px;font-weight:600;letter-spacing:-0.02em}
      p{margin:0 0 20px;color:#6e6c66;font-size:15px;line-height:1.5}
      a{display:inline-block;padding:10px 18px;border-radius:999px;background:#141412;color:#ffffff;font-size:14px;font-weight:500;text-decoration:none}
      a:hover{opacity:0.9}
    </style>
  </head>
  <body>
    <main>
      <h1>Site not found</h1>
      <p>This page hasn&apos;t been published yet, or its owner took it offline.</p>
      <a href="/">Go to Folio</a>
    </main>
  </body>
</html>`;

function buildPublishedCsp(nonce: string): string {
  const configuredBlobHost = getConfiguredBlobStoreHost();
  const imgSrc = configuredBlobHost
    ? `img-src 'self' https://${configuredBlobHost}`
    : "img-src 'self' https://*.public.blob.vercel-storage.com";

  return [
    "default-src 'none'",
    `script-src 'nonce-${nonce}'`,
    "style-src 'unsafe-inline' https://fonts.googleapis.com https://api.fontshare.com",
    "font-src https://fonts.gstatic.com https://cdn.fontshare.com",
    imgSrc,
    "connect-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'self'",
  ].join("; ");
}

function buildViewCounterScript(slug: string, nonce: string): string {
  const safeSlug = JSON.stringify(slug);
  return `<script nonce="${nonce}">(function(){try{var p=new URLSearchParams(location.search);var u=p.get("utm_source")||p.get("src")||p.get("ref")||"";var d=JSON.stringify({slug:${safeSlug},utm_source:u||null,referrer:document.referrer||null});if(navigator.sendBeacon){navigator.sendBeacon("/api/views",new Blob([d],{type:"application/json"}))}else{fetch("/api/views",{method:"POST",headers:{"content-type":"application/json"},body:d,keepalive:true})}}catch(e){}})();</script>`;
}

export async function GET(_request: NextRequest, context: RouteContext) {
  const { slug } = await context.params;
  const site = await getPublishedSiteBySlug(slug);

  if (!site) {
    return new Response(NOT_FOUND_HTML, {
      status: 404,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": NOT_FOUND_CSP,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store",
      },
    });
  }

  const ownerPlan = await getCachedOwnerPlan(site.userId);
  const nonce = randomBytes(16).toString("hex");
  const rendered = await renderSitePage(site.published, {
    bodyEndHtml: buildViewCounterScript(site.slug, nonce),
    showBadge: ownerPlan !== "pro",
  });

  return new Response(rendered.html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": buildPublishedCsp(nonce),
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Cache-Control": "no-store",
    },
  });
}
