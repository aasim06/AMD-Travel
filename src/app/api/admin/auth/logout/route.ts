import { NextResponse } from "next/server";
import { ADMIN_SESSION_FLAG_COOKIE, ADMIN_TOKEN_COOKIE } from "@/lib/admin-session";

export async function POST() {
  const response = NextResponse.json({ success: true, message: "Signed out" });
  const isProd = process.env.NODE_ENV === "production";

  response.cookies.set(ADMIN_TOKEN_COOKIE, "", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: isProd,
    maxAge: 0,
    expires: new Date(0),
  });

  response.cookies.set(ADMIN_SESSION_FLAG_COOKIE, "", {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    secure: isProd,
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}
