import { auth } from "@clerk/nextjs/server";
import {
  createUserSite,
  isSiteDocumentPayload,
  listUserSites,
} from "@/lib/db/sites";
import { captureServerException } from "@/lib/events.server";
import { createSamplePortfolio } from "@/lib/site";

export async function GET() {
  const { isAuthenticated, userId, orgId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sites = await listUserSites({ userId, orgId });
    return Response.json({ sites });
  } catch (error) {
    await captureServerException(error, {
      distinctId: userId,
      properties: { route: "/api/sites", method: "GET" },
    });
    return Response.json(
      { error: "Unable to load your sites." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  const { isAuthenticated, userId, orgId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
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

  const draft =
    body.draft !== undefined
      ? isSiteDocumentPayload(body.draft)
        ? body.draft
        : null
      : createSamplePortfolio("paper");

  if (!draft) {
    return Response.json(
      { error: "A valid site document is required." },
      { status: 400 },
    );
  }

  const previousDraft =
    body.previousDraft !== undefined && body.previousDraft !== null
      ? isSiteDocumentPayload(body.previousDraft)
        ? body.previousDraft
        : null
      : null;

  if (
    body.previousDraft !== undefined &&
    body.previousDraft !== null &&
    !previousDraft
  ) {
    return Response.json(
      { error: "Invalid previousDraft document." },
      { status: 400 },
    );
  }

  try {
    const site = await createUserSite({ userId, orgId }, { draft, previousDraft });
    return Response.json({ site }, { status: 201 });
  } catch (error) {
    await captureServerException(error, {
      distinctId: userId,
      properties: { route: "/api/sites", method: "POST" },
    });
    return Response.json(
      { error: "Unable to create site." },
      { status: 500 },
    );
  }
}
