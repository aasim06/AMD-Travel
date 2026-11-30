import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ADMIN_SESSION_FLAG_COOKIE,
  ADMIN_TOKEN_COOKIE,
  verifyAdminSessionToken,
} from "@/lib/admin-session";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public auth endpoints and sign-in page
  if (
    pathname.startsWith("/admin/signin") ||
    pathname.startsWith("/api/admin/auth/login") ||
    pathname.startsWith("/api/admin/auth/logout")
  ) {
    return NextResponse.next();
  }

  // Public site reads theme/CMS settings on initial mount; POST requires auth
  if (pathname === "/api/admin/cms/settings" && request.method === "GET") {
    return NextResponse.next();
  }

  const isAdminPage = pathname.startsWith("/admin");
  const isAdminApi = pathname.startsWith("/api/admin");

  if (isAdminPage || isAdminApi) {
    const token = request.cookies.get(ADMIN_TOKEN_COOKIE)?.value;
    const session = await verifyAdminSessionToken(token);

    if (!session) {
      if (isAdminApi) {
        return NextResponse.json(
          { success: false, message: "Unauthorized. Please sign in again." },
          { status: 401 }
        );
      }

      const signinUrl = new URL("/admin/signin", request.url);
      const response = NextResponse.redirect(signinUrl);
      response.cookies.delete(ADMIN_TOKEN_COOKIE);
      response.cookies.delete(ADMIN_SESSION_FLAG_COOKIE);
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*"],
};
