import { clerkMiddleware } from "@clerk/nextjs/server";

function isPublicPath(pathname: string): boolean {
  if (pathname === "/") return true;
  if (pathname === "/pricing" || pathname.startsWith("/pricing/")) return true;
  if (pathname === "/s" || pathname.startsWith("/s/")) return true;
  if (pathname === "/sign-in" || pathname.startsWith("/sign-in/")) return true;
  if (pathname === "/sign-up" || pathname.startsWith("/sign-up/")) return true;
  if (
    process.env.NODE_ENV !== "production" &&
    (pathname === "/dev" || pathname.startsWith("/dev/"))
  ) {
    return true;
  }
  return false;
}

export default clerkMiddleware(
  async (auth, req) => {
    const { pathname } = req.nextUrl;

    // API routes enforce auth directly inside each route handler so unauthenticated
    // callers get an explicit 401 response instead of a redirect.
    if (pathname.startsWith("/api/") || pathname.startsWith("/trpc/")) {
      return;
    }

    if (!isPublicPath(pathname)) {
      await auth.protect();
    }
  },
  {
    signInUrl: "/sign-in",
    signUpUrl: "/sign-up",
  },
);

export const config = {
  matcher: [
    // Skip Next.js internals, static assets, and published sites under /s/ (which never load Clerk).
    "/((?!_next|s(?:/|$)|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
