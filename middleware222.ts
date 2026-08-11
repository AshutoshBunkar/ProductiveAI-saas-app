import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware((auth, req) => {
  console.log("Clerk middleware running for path:", req.nextUrl.pathname);
});

export const config = {
  matcher: [
    
    '/((?!_next|[^?]*\\.(?:html|css|js|gif|svg|jpg|jpeg|png|woff|woff2|ico|csv|docx|xlsx|zip|webmanifest)).*)',
    
    '/(api|trpc)(.*)',
  ],
};
