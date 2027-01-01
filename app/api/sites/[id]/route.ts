import { auth } from "@clerk/nextjs/server";
import {
  deleteUserSite,
  getUserSite,
  isSiteDocumentPayload,
  saveUserSiteDraft,
} from "@/lib/db/sites";
import { captureServerException } from "@/lib/events.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { isAuthenticated, userId, orgId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!id || !id.trim()) {
    return Response.json({ error: "Invalid site id." }, { status: 400 });
  }

  try {
    const site = await getUserSite({ userId, orgId }, id);
    if (!site) {
      return Response.json({ error: "Site not found." }, { status: 404 });
    }
    return Response.json({ site });
  } catch (error) {
    await captureServerException(error, {
      distinctId: userId,
      properties: { route: "/api/sites/[id]", method: "GET", site_id: id },
    });
    return Response.json(
      { error: "Unable to load site." },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { isAuthenticated, userId, orgId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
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

  if (!isSiteDocumentPayload(body.draft)) {
    return Response.json(
      { error: "A valid site draft is required." },
      { status: 400 },
    );
  }

  const previousSnapshot =
    body.previousSnapshot !== undefined && body.previousSnapshot !== null
      ? isSiteDocumentPayload(body.previousSnapshot)
        ? body.previousSnapshot
        : null
      : undefined;

  if (
    body.previousSnapshot !== undefined &&
    body.previousSnapshot !== null &&
    !previousSnapshot
  ) {
    return Response.json(
      { error: "Invalid previousSnapshot document." },
      { status: 400 },
    );
  }

  const trimmedVersionIds = Array.isArray(body.trimmedVersionIds)
    ? body.trimmedVersionIds.filter(
        (item): item is string => typeof item === "string",
      )
    : undefined;

  const recordVersion =
    typeof body.recordVersion === "boolean" ? body.recordVersion : true;

  try {
    const result = await saveUserSiteDraft({ userId, orgId }, id, {
      draft: body.draft,
      previousSnapshot,
      trimmedVersionIds,
      recordVersion,
    });

    if (!result) {
      return Response.json({ error: "Site not found." }, { status: 404 });
    }

    return Response.json(result);
  } catch (error) {
    await captureServerException(error, {
      distinctId: userId,
      properties: { route: "/api/sites/[id]", method: "PATCH", site_id: id },
    });
    return Response.json(
      { error: "Unable to save site draft." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { isAuthenticated, userId, orgId, has } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (orgId && !has({ role: "org:admin" })) {
    return Response.json(
      { error: "Only team admins can delete a team site." },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  if (!id || !id.trim()) {
    return Response.json({ error: "Invalid site id." }, { status: 400 });
  }

  try {
    const deleted = await deleteUserSite({ userId, orgId }, id);
    if (!deleted) {
      return Response.json({ error: "Site not found." }, { status: 404 });
    }
    return Response.json({ deleted: true });
  } catch (error) {
    await captureServerException(error, {
      distinctId: userId,
      properties: { route: "/api/sites/[id]", method: "DELETE", site_id: id },
    });
    return Response.json(
      { error: "Unable to delete site." },
      { status: 500 },
    );
  }
}
