import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ADMIN_SESSION_FLAG_COOKIE,
  ADMIN_TOKEN_COOKIE,
  hasEdgeSessionSecret,
  parseUnverifiedAdminToken,
  verifyAdminSessionToken,
} from "@/lib/admin-session";

function isLoopbackHost(h?: string | null): boolean {
  if (!h) return true;
  const lower = h.toLowerCase();
  return (
    lower.startsWith("localhost") ||
    lower.startsWith("127.0.0.1") ||
    lower.startsWith("[::1]")
  );
}

function respondUnauthenticatedPage(request: NextRequest): NextResponse {
  const xfHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const xfProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
  const host = request.headers.get("host")?.split(",")[0]?.trim();

  const publicHost = !isLoopbackHost(xfHost)
    ? xfHost
    : !isLoopbackHost(host)
    ? host
    : null;

  // Never redirect to a loopback/internal host (Apache cPanel passes localhost:3000);
  // rewrite internally to /admin/signin so browser stays on its real origin.
  const response = publicHost
    ? NextResponse.redirect(`${xfProto}://${publicHost}/admin/signin`, 307)
    : NextResponse.rewrite(new URL("/admin/signin", request.url));

  response.cookies.delete(ADMIN_TOKEN_COOKIE);
  response.cookies.delete(ADMIN_SESSION_FLAG_COOKIE);
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/admin/signin") ||
    pathname.startsWith("/api/admin/auth/login") ||
    pathname.startsWith("/api/admin/auth/logout")
  ) {
    return NextResponse.next();
  }

  if (
    pathname === "/api/admin/cms/settings" &&
    (request.method === "GET" || request.method === "HEAD")
  ) {
    return NextResponse.next();
  }

  const isAdminPage = pathname.startsWith("/admin");
  const isAdminApi = pathname.startsWith("/api/admin");

  if (isAdminPage || isAdminApi) {
    const token = request.cookies.get(ADMIN_TOKEN_COOKIE)?.value;
    const session = hasEdgeSessionSecret()
      ? await verifyAdminSessionToken(token)
      : parseUnverifiedAdminToken(token);

    if (!session) {
      if (isAdminApi) {
        return NextResponse.json(
          { success: false, message: "Unauthorized. Please sign in again." },
          { status: 401 }
        );
      }
      return respondUnauthenticatedPage(request);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
