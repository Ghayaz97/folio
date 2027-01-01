export const MAX_IMAGE_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;

export const IMAGE_FILE_ACCEPT = ALLOWED_IMAGE_MIME_TYPES.join(",");

export type ImageUploadKind = "profile" | "project";

export type UploadedImageResult = {
  url: string;
  contentType: string;
  size: number;
};

export function validateClientImageFile(file: File): string | null {
  if (!file || file.size === 0) {
    return "Choose a non-empty image file.";
  }
  if (
    file.type &&
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type.toLowerCase() as (typeof ALLOWED_IMAGE_MIME_TYPES)[number],
    )
  ) {
    return "Only JPG, PNG, WebP, GIF, and AVIF images are supported.";
  }
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return "Image must be 4 MB or smaller.";
  }
  return null;
}

export async function uploadImageFile(
  file: File,
  kind: ImageUploadKind,
): Promise<UploadedImageResult> {
  const clientError = validateClientImageFile(file);
  if (clientError) {
    throw new Error(clientError);
  }

  const formData = new FormData();
  formData.append("file", file);
  formData.append("kind", kind);

  const response = await fetch("/api/uploads/image", {
    method: "POST",
    body: formData,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    url?: string;
    contentType?: string;
    size?: number;
    error?: string;
  };

  if (!response.ok || !payload.url) {
    throw new Error(payload.error || "Unable to upload image.");
  }

  return {
    url: payload.url,
    contentType: payload.contentType ?? file.type,
    size: payload.size ?? file.size,
  };
}

export async function importImageFromUrl(
  rawUrl: string,
  kind: ImageUploadKind,
): Promise<UploadedImageResult> {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error("Paste an image URL first.");
  }

  const response = await fetch("/api/uploads/image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url: trimmed, kind }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    url?: string;
    contentType?: string;
    size?: number;
    error?: string;
  };

  if (!response.ok || !payload.url) {
    throw new Error(payload.error || "Unable to import image from that link.");
  }

  return {
    url: payload.url,
    contentType: payload.contentType ?? "",
    size: payload.size ?? 0,
  };
}
