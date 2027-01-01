import { auth } from "@clerk/nextjs/server";
import { getGeminiApiKey } from "@/lib/ai/client";
import { runSiteEdit } from "@/lib/ai/edit-site";
import type { EditSelectionTarget } from "@/lib/ai/types";
import { consumeAiEdit, resolvePlanFromHas } from "@/lib/billing";
import { captureServerException } from "@/lib/events.server";
import type { SiteDocument } from "@/lib/site/types";

export const maxDuration = 60;

const MAX_INSTRUCTION_LENGTH = 4_000;

function isValidSiteDocument(value: unknown): value is SiteDocument {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<SiteDocument>;
  return (
    candidate.version === 1 &&
    typeof candidate.page === "object" &&
    candidate.page !== null &&
    typeof candidate.theme === "object" &&
    candidate.theme !== null &&
    Array.isArray(candidate.sections)
  );
}

function parseSelection(value: unknown): EditSelectionTarget | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (
    candidate.kind === "section" &&
    typeof candidate.sectionId === "string" &&
    candidate.sectionId.trim()
  ) {
    return {
      kind: "section",
      sectionId: candidate.sectionId.trim(),
    };
  }
  if (
    candidate.kind === "element" &&
    typeof candidate.sectionId === "string" &&
    candidate.sectionId.trim() &&
    typeof candidate.path === "string" &&
    typeof candidate.outerHtml === "string" &&
    candidate.outerHtml.trim()
  ) {
    return {
      kind: "element",
      sectionId: candidate.sectionId.trim(),
      path: candidate.path,
      label:
        typeof candidate.label === "string" && candidate.label.trim()
          ? candidate.label.trim()
          : "Item",
      outerHtml: candidate.outerHtml,
    };
  }
  return null;
}

export async function POST(request: Request) {
  const { isAuthenticated, userId, has } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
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

  const instruction =
    typeof body.instruction === "string" ? body.instruction.trim() : "";
  if (!instruction) {
    return Response.json(
      { error: "Please describe the change you want to make." },
      { status: 400 },
    );
  }

  if (instruction.length > MAX_INSTRUCTION_LENGTH) {
    return Response.json(
      {
        error: `Edit request is too long (maximum ${MAX_INSTRUCTION_LENGTH.toLocaleString()} characters).`,
      },
      { status: 400 },
    );
  }

  if (!isValidSiteDocument(body.site)) {
    return Response.json(
      { error: "A valid site document is required." },
      { status: 400 },
    );
  }

  const siteId =
    typeof body.siteId === "string" && body.siteId.trim()
      ? body.siteId.trim().slice(0, 80)
      : "draft";
  const selection = parseSelection(body.selection);

  if (!getGeminiApiKey()) {
    return Response.json(
      {
        error:
          "AI edits require GEMINI_API_KEY in .env.local. Add a Google Gemini API key and restart the dev server.",
      },
      { status: 503 },
    );
  }

  const plan = resolvePlanFromHas(has);
  const quota = await consumeAiEdit(userId, plan);
  if (!quota.allowed) {
    return Response.json(
      {
        error: `You've used all ${quota.limit} AI edits for this month.`,
        code: "AI_EDIT_LIMIT_REACHED",
        plan: quota.plan,
        used: quota.used,
        limit: quota.limit,
        remaining: 0,
      },
      { status: 402 },
    );
  }

  try {
    const result = await runSiteEdit({
      instruction,
      site: body.site,
      siteId,
      userId,
      selection,
      creditsRemaining: quota.remaining,
      creditsAlreadyConsumed: true,
      signal: request.signal,
    });

    return Response.json({
      ...result,
      creditsRemaining: quota.remaining,
      creditsUsed: quota.used,
      creditsLimit: quota.limit,
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return new Response(null, { status: 499 });
    }

    await captureServerException(error, {
      distinctId: userId,
      properties: { route: "/api/ai/edit", site_id: siteId },
    });

    const message =
      error instanceof Error && error.message
        ? error.message
        : "Something went wrong while applying your edit. Please try again.";
    return Response.json({ error: message }, { status: 500 });
  }
}
