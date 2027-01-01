import { auth } from "@clerk/nextjs/server";
import { resolvePlanFromHas } from "@/lib/billing";
import {
  isSiteDocumentPayload,
  publishUserSite,
  SitePublishError,
} from "@/lib/db/sites";
import {
  captureServerEvent,
  captureServerException,
} from "@/lib/events.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { isAuthenticated, userId, orgId, has } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (orgId && !has({ role: "org:admin" })) {
    return Response.json(
      { error: "Only team admins can publish a team site." },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  if (!id || !id.trim()) {
    return Response.json({ error: "Invalid site id." }, { status: 400 });
  }

  let body: Record<string, unknown> = {};
  try {
    const raw = await request.text();
    if (raw.trim().length > 0) {
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== "object") {
        return Response.json(
          { error: "Invalid request payload." },
          { status: 400 },
        );
      }
      body = parsed as Record<string, unknown>;
    }
  } catch {
    return Response.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const slug = typeof body.slug === "string" ? body.slug : undefined;
  let draft = undefined;
  if (body.draft !== undefined) {
    if (!isSiteDocumentPayload(body.draft)) {
      return Response.json(
        { error: "Invalid site draft payload." },
        { status: 400 },
      );
    }
    draft = body.draft;
  }

  try {
    const result = await publishUserSite({ userId, orgId }, id, { slug, draft });

    await captureServerEvent(
      "site_published",
      {
        site_id: result.id,
        is_first_publish: result.isFirstPublish,
        plan: resolvePlanFromHas(has),
        is_team_site: result.orgId !== null,
      },
      { distinctId: userId },
    );

    return Response.json({
      id: result.id,
      slug: result.slug,
      title: result.title,
      publishedAt: result.publishedAt,
      isFirstPublish: result.isFirstPublish,
      isPublished: true,
      url: `/s/${result.slug}`,
      draft: result.draft,
      published: result.published,
    });
  } catch (error) {
    if (error instanceof SitePublishError) {
      const status =
        error.code === "NOT_FOUND"
          ? 404
          : error.code === "SLUG_TAKEN"
            ? 409
            : 400;
      return Response.json(
        { error: error.message, code: error.code },
        { status },
      );
    }

    await captureServerException(error, {
      distinctId: userId,
      properties: {
        route: "/api/sites/[id]/publish",
        method: "POST",
        site_id: id,
      },
    });
    return Response.json(
      { error: "Unable to publish site." },
      { status: 500 },
    );
  }
}
