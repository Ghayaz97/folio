import { auth } from "@clerk/nextjs/server";
import type { NextRequest } from "next/server";
import { checkSlugAvailability } from "@/lib/db/sites";
import { captureServerException } from "@/lib/events.server";

export async function GET(request: NextRequest) {
  const { isAuthenticated, userId, orgId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rawSlug = request.nextUrl.searchParams.get("slug") ?? "";
  const siteId = request.nextUrl.searchParams.get("siteId")?.trim() || undefined;

  try {
    const result = await checkSlugAvailability(rawSlug, siteId, {
      userId,
      orgId,
    });
    return Response.json(result);
  } catch (error) {
    await captureServerException(error, {
      distinctId: userId,
      properties: { route: "/api/sites/slug-check", method: "GET" },
    });
    return Response.json(
      { error: "Unable to check address availability." },
      { status: 500 },
    );
  }
}
