import { describe, expect, it } from "vitest";
import {
  ImageUploadError,
  MAX_IMAGE_UPLOAD_BYTES,
  buildBlobPathname,
  detectImageFormat,
  downloadRemoteImage,
  isPrivateOrReservedIp,
  validateImageBytes,
} from "../image";

const VALID_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const VALID_JPEG = new Uint8Array([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01,
]);
const VALID_WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
]);
const VALID_GIF = new Uint8Array([
  0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x01, 0x00, 0x01, 0x00, 0x80, 0x00,
]);

describe("detectImageFormat & validateImageBytes", () => {
  it("recognizes valid PNG, JPEG, WebP, and GIF magic bytes", () => {
    expect(detectImageFormat(VALID_PNG)).toEqual({
      contentType: "image/png",
      extension: "png",
    });
    expect(detectImageFormat(VALID_JPEG)).toEqual({
      contentType: "image/jpeg",
      extension: "jpg",
    });
    expect(detectImageFormat(VALID_WEBP)).toEqual({
      contentType: "image/webp",
      extension: "webp",
    });
    expect(detectImageFormat(VALID_GIF)).toEqual({
      contentType: "image/gif",
      extension: "gif",
    });
  });

  it("rejects SVG and spoofed non-image files", () => {
    const svgBytes = new TextEncoder().encode("<svg onload='alert(1)'></svg>");
    expect(() => validateImageBytes(svgBytes, "image/svg+xml")).toThrow(
      ImageUploadError,
    );
    expect(() => validateImageBytes(svgBytes, "image/png")).toThrow(
      ImageUploadError,
    );
  });

  it("rejects empty files and files larger than 4 MB", () => {
    expect(() => validateImageBytes(new Uint8Array(0), "image/png")).toThrow(
      /empty/i,
    );

    const oversized = new Uint8Array(MAX_IMAGE_UPLOAD_BYTES + 1);
    oversized.set(VALID_PNG, 0);
    expect(() => validateImageBytes(oversized, "image/png")).toThrow(/4 MB/i);
  });
});

describe("isPrivateOrReservedIp & downloadRemoteImage SSRF protection", () => {
  it("identifies loopback, link-local, and RFC1918 private IPs", () => {
    expect(isPrivateOrReservedIp("127.0.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("10.0.0.5")).toBe(true);
    expect(isPrivateOrReservedIp("172.16.0.1")).toBe(true);
    expect(isPrivateOrReservedIp("192.168.1.10")).toBe(true);
    expect(isPrivateOrReservedIp("169.254.169.254")).toBe(true);
    expect(isPrivateOrReservedIp("::1")).toBe(true);
    expect(isPrivateOrReservedIp("fe80::1")).toBe(true);
    expect(isPrivateOrReservedIp("::ffff:127.0.0.1")).toBe(true);

    expect(isPrivateOrReservedIp("93.184.216.34")).toBe(false);
    expect(isPrivateOrReservedIp("1.1.1.1")).toBe(false);
  });

  it("blocks localhost, private DNS results, and redirects to internal hosts", async () => {
    const publicLookup = async () => [{ address: "93.184.216.34" }];
    const privateLookup = async () => [{ address: "169.254.169.254" }];

    await expect(
      downloadRemoteImage("http://localhost/photo.png", {
        lookup: publicLookup,
      }),
    ).rejects.toThrow(ImageUploadError);

    await expect(
      downloadRemoteImage("https://internal.example.com/photo.png", {
        lookup: privateLookup,
      }),
    ).rejects.toThrow(ImageUploadError);

    await expect(
      downloadRemoteImage("https://public.example.com/photo.png", {
        lookup: publicLookup,
        fetchFn: async () =>
          new Response(null, {
            status: 302,
            headers: { location: "http://127.0.0.1/secret.png" },
          }),
      }),
    ).rejects.toThrow(ImageUploadError);
  });

  it("downloads and validates a public remote image", async () => {
    const result = await downloadRemoteImage(
      "https://cdn.example.com/photos/portrait.png",
      {
        lookup: async () => [{ address: "93.184.216.34" }],
        fetchFn: async () =>
          new Response(VALID_PNG, {
            status: 200,
            headers: { "content-type": "image/png" },
          }),
      },
    );

    expect(result.contentType).toBe("image/png");
    expect(result.extension).toBe("png");
    expect(result.filenameHint).toBe("portrait.png");
    expect(result.bytes.byteLength).toBe(VALID_PNG.byteLength);
  });

  it("rejects remote images larger than 4 MB", async () => {
    await expect(
      downloadRemoteImage("https://cdn.example.com/huge.png", {
        lookup: async () => [{ address: "93.184.216.34" }],
        fetchFn: async () =>
          new Response(VALID_PNG, {
            status: 200,
            headers: {
              "content-type": "image/png",
              "content-length": String(MAX_IMAGE_UPLOAD_BYTES + 1024),
            },
          }),
      }),
    ).rejects.toThrow(/4 MB/i);
  });
});

describe("buildBlobPathname", () => {
  it("sanitizes user id and filename into a clean uploads path", () => {
    expect(
      buildBlobPathname("user_2AbC", "profile", "My Headshot (final).PNG", "png"),
    ).toBe("uploads/user_2abc/profile/my-headshot-final.png");
  });
});
