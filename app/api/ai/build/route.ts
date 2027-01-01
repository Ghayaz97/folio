import { auth } from "@clerk/nextjs/server";
import { runSiteBuild } from "@/lib/ai/build-site";
import { getGeminiApiKey } from "@/lib/ai/client";
import type { BuildStreamEvent } from "@/lib/ai/types";
import { consumeAiEdit, resolvePlanFromHas } from "@/lib/billing";
import type { TemplateId } from "@/lib/events";
import { captureServerException } from "@/lib/events.server";
import { isEventTemplateId } from "@/lib/site/templates";

export const maxDuration = 120;

const MAX_PROMPT_LENGTH = 20_000;

function formatSseEvent(event: BuildStreamEvent): Uint8Array {
  return new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`);
}

function isAbortError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === "AbortError" || error.message === "Build aborted")
  );
}

export async function POST(request: Request) {
  const { isAuthenticated, userId, orgId, has } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let prompt = "";
  let template: TemplateId | null = null;
  try {
    const body = (await request.json()) as {
      prompt?: unknown;
      template?: unknown;
    };
    if (typeof body?.prompt === "string") {
      prompt = body.prompt.trim();
    }
    if (isEventTemplateId(body?.template)) {
      template = body.template;
    }
  } catch {
    return Response.json(
      { error: "Invalid request payload." },
      { status: 400 },
    );
  }

  if (!prompt) {
    return Response.json(
      { error: "Please describe the site you want to build." },
      { status: 400 },
    );
  }

  if (prompt.length > MAX_PROMPT_LENGTH) {
    return Response.json(
      {
        error: `Prompt is too long (maximum ${MAX_PROMPT_LENGTH.toLocaleString()} characters).`,
      },
      { status: 400 },
    );
  }

  if (!getGeminiApiKey()) {
    return Response.json(
      {
        error:
          "AI builds require GEMINI_API_KEY in .env.local. Add a Google Gemini API key and restart the dev server.",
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

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;

      const send = (event: BuildStreamEvent) => {
        if (closed || request.signal.aborted) return;
        try {
          controller.enqueue(formatSseEvent(event));
        } catch {
          closed = true;
        }
      };

      try {
        await runSiteBuild({
          prompt,
          template,
          userId,
          isTeamSite: Boolean(orgId),
          signal: request.signal,
          onEvent: send,
        });
      } catch (error) {
        if (!isAbortError(error)) {
          await captureServerException(error, {
            distinctId: userId,
            properties: { route: "/api/ai/build" },
          });
          const message =
            error instanceof Error && error.message
              ? error.message
              : "Something went wrong while building your site. Please try again.";
          send({ type: "error", message });
        }
      } finally {
        if (!closed) {
          closed = true;
          try {
            controller.close();
          } catch {
            // Stream already closed.
          }
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
      "X-AI-Edits-Used": String(quota.used),
      "X-AI-Edits-Limit": String(quota.limit),
      "X-AI-Edits-Remaining": String(quota.remaining),
    },
  });
}
