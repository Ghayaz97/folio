"use client";

import NextError from "next/error";
import { useEffect } from "react";
import { captureBrowserException } from "@/lib/events.client";

export default function GlobalError({
  error,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    captureBrowserException(error, {
      $exception_source: "nextjs.global_error",
      ...(error.digest ? { nextjs_error_digest: error.digest } : {}),
    });
  }, [error]);

  return (
    // global-error must include html and body tags
    <html>
      <body>
        {/* `NextError` is the default Next.js error page component */}
        <NextError statusCode={0} />
      </body>
    </html>
  );
}
