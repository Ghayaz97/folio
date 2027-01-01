import { auth } from "@clerk/nextjs/server";
import { put } from "@vercel/blob";
import { captureServerException } from "@/lib/events.server";
import { getConfiguredBlobStoreHost } from "@/lib/site/sanitize";
import {
  ImageUploadError,
  MAX_IMAGE_UPLOAD_BYTES,
  buildBlobPathname,
  downloadRemoteImage,
  normalizeImageUploadKind,
  validateImageBytes,
} from "@/lib/uploads/image";

function isOwnBlobStoreUrl(rawUrl: string): boolean {
  const configuredHost = getConfiguredBlobStoreHost();
  if (!configuredHost) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    return (
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password &&
      !parsed.port &&
      parsed.hostname.toLowerCase() === configuredHost
    );
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  const { isAuthenticated, userId } = await auth();
  if (!isAuthenticated || !userId) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contentTypeHeader = (
    request.headers.get("content-type") ?? ""
  ).toLowerCase();

  try {
    if (contentTypeHeader.includes("multipart/form-data")) {
      const formData = await request.formData();
      const entry = formData.get("file");
      const kind = normalizeImageUploadKind(formData.get("kind"));

      if (!(entry instanceof File)) {
        return Response.json(
          { error: "Select an image file to upload." },
          { status: 400 },
        );
      }

      if (entry.size > MAX_IMAGE_UPLOAD_BYTES) {
        return Response.json(
          {
            error: "Image is too large (maximum 4 MB).",
            code: "FILE_TOO_LARGE",
          },
          { status: 413 },
        );
      }

      const bytes = new Uint8Array(await entry.arrayBuffer());
      const { contentType, extension } = validateImageBytes(bytes, entry.type);
      const pathname = buildBlobPathname(userId, kind, entry.name, extension);

      const blob = await put(pathname, Buffer.from(bytes), {
        access: "public",
        contentType,
        addRandomSuffix: true,
      });

      return Response.json(
        {
          url: blob.url,
          pathname: blob.pathname,
          contentType,
          size: bytes.byteLength,
        },
        { status: 201 },
      );
    }

    if (contentTypeHeader.includes("application/json")) {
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

      const rawUrl = typeof body.url === "string" ? body.url.trim() : "";
      if (!rawUrl) {
        return Response.json(
          { error: "Paste an image URL to import." },
          { status: 400 },
        );
      }

      const kind = normalizeImageUploadKind(body.kind);

      // If the link is already hosted on our own Vercel Blob store, keep it directly.
      if (isOwnBlobStoreUrl(rawUrl)) {
        return Response.json(
          {
            url: rawUrl,
            pathname: new URL(rawUrl).pathname,
            contentType: "",
            size: 0,
          },
          { status: 200 },
        );
      }

      const downloaded = await downloadRemoteImage(rawUrl);
      const pathname = buildBlobPathname(
        userId,
        kind,
        downloaded.filenameHint,
        downloaded.extension,
      );

      const blob = await put(pathname, Buffer.from(downloaded.bytes), {
        access: "public",
        contentType: downloaded.contentType,
        addRandomSuffix: true,
      });

      return Response.json(
        {
          url: blob.url,
          pathname: blob.pathname,
          contentType: downloaded.contentType,
          size: downloaded.bytes.byteLength,
        },
        { status: 201 },
      );
    }

    return Response.json(
      { error: "Send a multipart image upload or a JSON image URL." },
      { status: 415 },
    );
  } catch (error) {
    if (error instanceof ImageUploadError) {
      return Response.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }

    await captureServerException(error, {
      distinctId: userId,
      properties: { route: "/api/uploads/image", method: "POST" },
    });

    return Response.json(
      { error: "Unable to upload image right now. Please try again." },
      { status: 500 },
    );
  }
}
