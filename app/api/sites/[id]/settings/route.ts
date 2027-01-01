import { auth } from "@clerk/nextjs/server";
import { SitePublishError, updateUserSiteSettings } from "@/lib/db/sites";
import { captureServerException } from "@/lib/events.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  const { isAuthenticated, userId, orgId, has } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (orgId && !has({ role: "org:admin" })) {
    return Response.json(
      { error: "Only team admins can change team site settings." },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  if (!id || !id.trim()) {
    return Response.json({ error: "Invalid site id." }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== "object") {
      return Response.json(
        { error: "Invalid request payload." },
        { status: 400 },
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return Response.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  const slug = typeof body.slug === "string" ? body.slug : undefined;
  const title = typeof body.title === "string" ? body.title : undefined;
  const description =
    typeof body.description === "string" ? body.description : undefined;

  if (slug === undefined && title === undefined && description === undefined) {
    return Response.json(
      { error: "No settings fields provided." },
      { status: 400 },
    );
  }

  try {
    const result = await updateUserSiteSettings({ userId, orgId }, id, {
      slug,
      title,
      description,
    });
    return Response.json(result);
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
        route: "/api/sites/[id]/settings",
        method: "PATCH",
        site_id: id,
      },
    });
    return Response.json(
      { error: "Unable to save site settings." },
      { status: 500 },
    );
  }
}
