import { getPublishedSiteBySlug } from "@/lib/db/sites";
import { captureSiteViewEvent } from "@/lib/events.server";
import { normalizeSlug } from "@/lib/site/slug";

function cleanSource(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const normalized = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, "-")
    .slice(0, 64);
  return normalized || null;
}

function cleanReferrer(raw: unknown, requestHost: string | null): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (requestHost && parsed.host.toLowerCase() === requestHost.toLowerCase()) {
      return null;
    }
    return parsed.hostname.toLowerCase().slice(0, 255) || null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > 4096) {
    return new Response(null, { status: 413 });
  }

  const requestHost = request.headers.get("host");
  const origin = request.headers.get("origin");
  if (origin && requestHost) {
    try {
      const parsedOrigin = new URL(origin);
      if (parsedOrigin.host.toLowerCase() !== requestHost.toLowerCase()) {
        return new Response(null, { status: 204 });
      }
    } catch {
      return new Response(null, { status: 204 });
    }
  }

  let body: Record<string, unknown>;
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== "object") {
      return new Response(null, { status: 204 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return new Response(null, { status: 204 });
  }

  const slug = typeof body.slug === "string" ? normalizeSlug(body.slug) : "";
  if (!slug) {
    return new Response(null, { status: 204 });
  }

  try {
    const site = await getPublishedSiteBySlug(slug);
    if (!site) {
      return new Response(null, { status: 204 });
    }

    const source = cleanSource(body.utm_source ?? body.source);
    const referrer = cleanReferrer(body.referrer, requestHost);

    await captureSiteViewEvent(
      {
        site_id: site.id,
        slug: site.slug,
        source,
        referrer,
      },
      { distinctId: `viewer:${crypto.randomUUID()}` },
    );
  } catch {
    // View counting must never fail visibly for site visitors.
  }

  return new Response(null, {
    status: 204,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
