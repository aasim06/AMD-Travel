import { NextResponse } from "next/server";
import { ADMIN_SESSION_FLAG_COOKIE, ADMIN_TOKEN_COOKIE } from "@/lib/admin-session";

export async function POST(req: Request) {
  const response = NextResponse.json({ success: true, message: "Signed out" });
  const xfProto = req.headers.get("x-forwarded-proto") || "";
  const isHttps = xfProto.includes("https") || req.url.startsWith("https://");

  response.cookies.set(ADMIN_TOKEN_COOKIE, "", {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    maxAge: 0,
    expires: new Date(0),
  });

  response.cookies.set(ADMIN_SESSION_FLAG_COOKIE, "", {
    path: "/",
    httpOnly: false,
    sameSite: "lax",
    secure: isHttps,
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}
