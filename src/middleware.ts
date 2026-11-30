import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ADMIN_SESSION_FLAG_COOKIE,
  ADMIN_TOKEN_COOKIE,
  parseUnverifiedAdminToken,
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
  const host = request.headers.get("host")?.split(",")[0]?.trim();

  const publicHost = !isLoopbackHost(xfHost)
    ? xfHost
    : !isLoopbackHost(host)
    ? host
    : null;

  // Always use HTTPS for public hosts (cPanel Apache internal hop often sets X-Forwarded-Proto: http)
  // and fall back to internal rewrite for loopback hosts to avoid localhost redirects.
  const response = publicHost
    ? NextResponse.redirect(`https://${publicHost}/admin/signin`, 307)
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
    // Edge checks token structure & expiration so missing/expired sessions stop here,
    // while Node Server AdminLayout and requireAdminAuth() verify the full cryptographic HMAC signature
    // using the exact same runtime environment as /api/admin/auth/login (preventing Edge vs PM2 env mismatches).
    const token = request.cookies.get(ADMIN_TOKEN_COOKIE)?.value;
    const tokenPayload = parseUnverifiedAdminToken(token);

    if (!tokenPayload) {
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
