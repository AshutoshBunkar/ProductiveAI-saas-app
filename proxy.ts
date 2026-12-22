import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const publicRoute = createRouteMatcher(["/workspaces/invite/(.*)", "/sign-in(.*)", "/sign-up(.*)", "/sync-user", "/api(.*)"]);

export default clerkMiddleware(async (auth, request) => {
  // Sync checks auth before any data access and handles a missing cookie without a redirect loop.
  // API handlers return their own JSON or text errors instead of login redirects.
  if (!publicRoute(request)) await auth.protect();
}, process.env.NODE_ENV === "development"
  // Local Windows clocks can lag Clerk by several seconds after sleep.
  ? { clockSkewInMs: 20_000 }
  : {});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    '/((?!_next|[^?]*\\.(?:html|css|js|gif|svg|jpg|jpeg|png|webp|woff|woff2|ico|csv|docx|xlsx|zip|webmanifest)).*)',
    // Always run for API routes
    '/(api|trpc)(.*)',
  ],
};
