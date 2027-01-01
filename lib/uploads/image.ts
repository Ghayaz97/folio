import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";

export const MAX_IMAGE_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;

export type AllowedImageMimeType = (typeof ALLOWED_IMAGE_MIME_TYPES)[number];
export type ImageUploadKind = "profile" | "project";

export const IMAGE_FILE_ACCEPT = ALLOWED_IMAGE_MIME_TYPES.join(",");

export class ImageUploadError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = "ImageUploadError";
    this.code = code;
    this.status = status;
  }
}

export function normalizeImageUploadKind(value: unknown): ImageUploadKind {
  return value === "profile" ? "profile" : "project";
}

export function detectImageFormat(
  bytes: Uint8Array,
): { contentType: AllowedImageMimeType; extension: string } | null {
  if (bytes.byteLength < 12) return null;

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { contentType: "image/jpeg", extension: "jpg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { contentType: "image/png", extension: "png" };
  }

  // GIF: GIF87a or GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { contentType: "image/gif", extension: "gif" };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { contentType: "image/webp", extension: "webp" };
  }

  // AVIF: ISO BMFF `ftyp` box with `avif` or `avis` brand
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const headerSlice = bytes.subarray(8, Math.min(bytes.byteLength, 32));
    const headerAscii = Array.from(headerSlice)
      .map((b) => String.fromCharCode(b))
      .join("");
    if (headerAscii.includes("avif") || headerAscii.includes("avis")) {
      return { contentType: "image/avif", extension: "avif" };
    }
  }

  return null;
}

export function validateImageBytes(
  bytes: Uint8Array,
  declaredMimeType?: string | null,
): { contentType: AllowedImageMimeType; extension: string } {
  if (bytes.byteLength === 0) {
    throw new ImageUploadError("EMPTY_IMAGE", "The image file is empty.", 400);
  }

  if (bytes.byteLength > MAX_IMAGE_UPLOAD_BYTES) {
    throw new ImageUploadError(
      "IMAGE_TOO_LARGE",
      "Image must be 4 MB or smaller.",
      413,
    );
  }

  const normalizedMime = declaredMimeType
    ? declaredMimeType.split(";")[0]?.trim().toLowerCase()
    : "";

  if (
    normalizedMime &&
    normalizedMime !== "application/octet-stream" &&
    !ALLOWED_IMAGE_MIME_TYPES.includes(normalizedMime as AllowedImageMimeType)
  ) {
    throw new ImageUploadError(
      "UNSUPPORTED_IMAGE_TYPE",
      "Only JPG, PNG, WebP, GIF, and AVIF images are supported.",
      415,
    );
  }

  const detected = detectImageFormat(bytes);
  if (!detected) {
    throw new ImageUploadError(
      "INVALID_IMAGE_FILE",
      "File must be a valid JPG, PNG, WebP, GIF, or AVIF image.",
      415,
    );
  }

  return detected;
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map((segment) => Number.parseInt(segment, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0) return true; // 0.0.0.0/8
  if (a === 10) return true; // 10.0.0.0/8
  if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
  if (a === 127) return true; // 127.0.0.0/8 (loopback)
  if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / metadata)
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 192 && b === 0) return true; // 192.0.0.0/16 (IETF / TEST-NET-1)
  if (a === 198 && (b === 18 || b === 19)) return true; // 198.18.0.0/15
  if (a >= 224) return true; // multicast & reserved
  return false;
}

export function isPrivateOrReservedIp(rawIp: string): boolean {
  const ip = rawIp.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const version = isIP(ip);
  if (version === 4) {
    return isPrivateIpv4(ip);
  }
  if (version === 6) {
    if (ip === "::" || ip === "::1") return true;
    // IPv4-mapped IPv6 (e.g. ::ffff:127.0.0.1)
    if (ip.startsWith("::ffff:")) {
      const mapped = ip.slice("::ffff:".length);
      if (isIP(mapped) === 4) {
        return isPrivateIpv4(mapped);
      }
      return true;
    }
    const firstHextet = ip.split(":")[0] ?? "";
    const firstVal = Number.parseInt(firstHextet || "0", 16);
    if ((firstVal & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
    if ((firstVal & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
    if ((firstVal & 0xff00) === 0xff00) return true; // ff00::/8 multicast
    return false;
  }
  return true;
}

function isBlockedHostname(hostname: string): boolean {
  const lower = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (!lower) return true;
  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal")
  ) {
    return true;
  }
  if (isIP(lower) !== 0) {
    return isPrivateOrReservedIp(lower);
  }
  return false;
}

export type RemoteFetchDeps = {
  lookup?: (hostname: string) => Promise<Array<{ address: string }>>;
  fetchFn?: typeof fetch;
};

async function validateRemoteImageUrl(
  rawUrl: string,
  lookup: (hostname: string) => Promise<Array<{ address: string }>>,
): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new ImageUploadError(
      "INVALID_IMAGE_URL",
      "Enter a valid http:// or https:// image URL.",
      400,
    );
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new ImageUploadError(
      "INVALID_IMAGE_URL",
      "Image URL must start with https:// or http://.",
      400,
    );
  }

  if (parsed.username || parsed.password) {
    throw new ImageUploadError(
      "INVALID_IMAGE_URL",
      "Image URL cannot include credentials.",
      400,
    );
  }

  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    throw new ImageUploadError(
      "INVALID_IMAGE_URL",
      "Image URL must use standard HTTP/HTTPS ports.",
      400,
    );
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  if (isBlockedHostname(host)) {
    throw new ImageUploadError(
      "BLOCKED_IMAGE_URL",
      "That image URL cannot be fetched.",
      400,
    );
  }

  if (isIP(host) === 0) {
    let records: Array<{ address: string }>;
    try {
      records = await lookup(host);
    } catch {
      throw new ImageUploadError(
        "REMOTE_FETCH_FAILED",
        "Could not resolve that image host.",
        400,
      );
    }

    if (records.length === 0 || records.some((r) => isPrivateOrReservedIp(r.address))) {
      throw new ImageUploadError(
        "BLOCKED_IMAGE_URL",
        "That image URL cannot be fetched.",
        400,
      );
    }
  }

  return parsed;
}

async function readResponseWithLimit(
  response: Response,
  maxBytes: number,
): Promise<Uint8Array> {
  const contentLengthHeader = response.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredLength = Number.parseInt(contentLengthHeader, 10);
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      throw new ImageUploadError(
        "IMAGE_TOO_LARGE",
        "Image must be 4 MB or smaller.",
        413,
      );
    }
  }

  if (!response.body) {
    const buf = new Uint8Array(await response.arrayBuffer());
    if (buf.byteLength > maxBytes) {
      throw new ImageUploadError(
        "IMAGE_TOO_LARGE",
        "Image must be 4 MB or smaller.",
        413,
      );
    }
    return buf;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw new ImageUploadError(
          "IMAGE_TOO_LARGE",
          "Image must be 4 MB or smaller.",
          413,
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

const MAX_REDIRECTS = 3;

/**
 * Safely downloads an image from an external HTTP(S) URL, enforcing SSRF
 * checks on every hop, a 10 s timeout, a hard 4 MB cap, and raster image
 * magic-byte validation.
 */
export async function downloadRemoteImage(
  rawUrl: string,
  deps?: RemoteFetchDeps,
): Promise<{
  bytes: Uint8Array;
  contentType: AllowedImageMimeType;
  extension: string;
  filenameHint: string;
}> {
  const lookup =
    deps?.lookup ??
    ((hostname: string) => dnsLookup(hostname, { all: true }));
  const fetchFn = deps?.fetchFn ?? fetch;

  let currentUrl = await validateRemoteImageUrl(rawUrl, lookup);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    let response: Response;
    try {
      response = await fetchFn(currentUrl.toString(), {
        method: "GET",
        redirect: "manual",
        headers: {
          Accept: "image/avif,image/webp,image/png,image/jpeg,image/gif,*/*;q=0.5",
        },
        signal: AbortSignal.timeout(10_000),
      });
    } catch (error) {
      if (error instanceof ImageUploadError) throw error;
      throw new ImageUploadError(
        "REMOTE_FETCH_FAILED",
        "Could not download the image from that link.",
        400,
      );
    }

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || hop === MAX_REDIRECTS) {
        throw new ImageUploadError(
          "REMOTE_FETCH_FAILED",
          "Too many redirects while downloading that image.",
          400,
        );
      }
      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = await validateRemoteImageUrl(nextUrl, lookup);
      continue;
    }

    if (!response.ok) {
      throw new ImageUploadError(
        "REMOTE_FETCH_FAILED",
        `Could not download image (HTTP ${response.status}).`,
        400,
      );
    }

    const bytes = await readResponseWithLimit(response, MAX_IMAGE_UPLOAD_BYTES);
    const { contentType, extension } = validateImageBytes(
      bytes,
      response.headers.get("content-type"),
    );

    const lastSegment = currentUrl.pathname.split("/").filter(Boolean).pop() ?? "image";
    return {
      bytes,
      contentType,
      extension,
      filenameHint: lastSegment,
    };
  }

  throw new ImageUploadError(
    "REMOTE_FETCH_FAILED",
    "Could not download the image from that link.",
    400,
  );
}

export function buildBlobPathname(
  userId: string,
  kind: ImageUploadKind,
  originalName: string,
  extension: string,
): string {
  const safeUser =
    userId
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "")
      .slice(0, 48) || "user";
  const withoutExt = originalName.replace(/\.[^.]+$/, "");
  const safeBase =
    withoutExt
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || kind;

  return `uploads/${safeUser}/${kind}/${safeBase}.${extension}`;
}
