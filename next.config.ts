import type { NextConfig } from "next";

function getBlobStoreHostFromEnv(): string {
  const explicit = process.env.NEXT_PUBLIC_BLOB_HOST?.trim().toLowerCase();
  if (explicit) return explicit;
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim() ?? "";
  const match = /^vercel_blob_rw_([a-z0-9]+)_/i.exec(token);
  if (match?.[1]) {
    return `${match[1].toLowerCase()}.public.blob.vercel-storage.com`;
  }
  return "";
}

const nextConfig: NextConfig = {
  /* config options here */
  env: {
    NEXT_PUBLIC_BLOB_HOST: getBlobStoreHostFromEnv(),
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  serverExternalPackages: ["tailwindcss"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
