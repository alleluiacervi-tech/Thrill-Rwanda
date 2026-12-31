import { NextResponse, type NextRequest } from "next/server";
import { getSessionCookie } from "better-auth/cookies";
import { EDGE_CACHE_HEADER, edgeCacheable } from "@/lib/edge-cache";

/**
 * Two jobs:
 *
 * 1. Expose the resolved pathname as `x-pathname` so server layouts can
 *    highlight the active nav item without becoming client components.
 *
 * 2. Bounce obviously-signed-out traffic away from the dashboards before it
 *    reaches a server component. This is an OPTIMISATION, not the security
 *    boundary — it only checks that a session cookie exists, not that it is
 *    valid or what role it carries. The real checks are `requireUser`,
 *    `requireProvider` and `requireAdmin` in src/lib/session.ts, which hit
 *    the database on every protected render.
 */
const PROTECTED = ["/account", "/provider", "/admin", "/staff"];

export default async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);
  // The admin sidebar has entries that differ only by query string
  // (`/admin/providers?status=PENDING`), so the active one cannot be
  // identified from the pathname alone.
  headers.set("x-search", search);

  if (PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const cookie = getSessionCookie(request);
    if (!cookie) {
      const url = request.nextUrl.clone();
      url.pathname = "/sign-in";
      url.search = `?next=${encodeURIComponent(pathname + search)}`;
      return NextResponse.redirect(url);
    }
  }

  // Private preview. Off in normal operation, so Prisma stays off this path.
  // Pages only: files, /media and /api (payment callbacks, crons) stay reachable.
  const page =
    process.env.SOFT_LAUNCH_PRIVATE === "true" &&
    !pathname.startsWith("/api") &&
    !pathname.startsWith("/media") &&
    !/\.[a-zA-Z0-9]+$/.test(pathname);
  if (page) {
    const { previewExemptPath, softLaunchAllows } = await import("@/lib/soft-launch");
    if (!previewExemptPath(pathname) && !(await softLaunchAllows(request.headers))) {
      const url = request.nextUrl.clone();
      url.pathname = "/soft-launch";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

  const response = NextResponse.next({ request: { headers } });
  // Public pages for signed-out visitors may be kept at Cloudflare's edge (src/lib/edge-cache.ts).
  if (
    edgeCacheable({
      method: request.method,
      pathname,
      signedIn: !!getSessionCookie(request),
      privatePreview: process.env.SOFT_LAUNCH_PRIVATE === "true",
      rsc: request.headers.has("rsc") || request.nextUrl.searchParams.has("_rsc"),
    })
  ) {
    response.headers.set("Cloudflare-CDN-Cache-Control", EDGE_CACHE_HEADER);
  }
  return response;
}

export const config = {
  matcher: [
    // Everything except static assets and the auth API itself.
    "/((?!_next/static|_next/image|favicon.ico|api/auth|robots.txt|sitemap.xml|sitemaps/).*)",
  ],
};
