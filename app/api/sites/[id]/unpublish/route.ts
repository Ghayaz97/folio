import { auth } from "@clerk/nextjs/server";
import { unpublishUserSite } from "@/lib/db/sites";
import { captureServerException } from "@/lib/events.server";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const { isAuthenticated, userId, orgId, has } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (orgId && !has({ role: "org:admin" })) {
    return Response.json(
      { error: "Only team admins can unpublish a team site." },
      { status: 403 },
    );
  }

  const { id } = await context.params;
  if (!id || !id.trim()) {
    return Response.json({ error: "Invalid site id." }, { status: 400 });
  }

  try {
    const result = await unpublishUserSite({ userId, orgId }, id);
    if (!result) {
      return Response.json({ error: "Site not found." }, { status: 404 });
    }
    return Response.json(result);
  } catch (error) {
    await captureServerException(error, {
      distinctId: userId,
      properties: {
        route: "/api/sites/[id]/unpublish",
        method: "POST",
        site_id: id,
      },
    });
    return Response.json(
      { error: "Unable to unpublish site." },
      { status: 500 },
    );
  }
}
