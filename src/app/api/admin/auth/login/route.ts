import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminCredentials, verifyPassword } from "@/lib/admin-auth";
import {
  ADMIN_SESSION_FLAG_COOKIE,
  ADMIN_TOKEN_COOKIE,
  signAdminSessionToken,
} from "@/lib/admin-session";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = typeof body.email === "string" ? body.email.toLowerCase().trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const rememberMe = body.rememberMe !== false;

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Email and password are required." },
        { status: 401 }
      );
    }

    const creds = await getAdminCredentials();
    if (!creds) {
      return NextResponse.json(
        { success: false, message: "Admin account is not configured yet." },
        { status: 503 }
      );
    }

    const emailMatches = email === creds.email.toLowerCase().trim();
    const passwordMatches = verifyPassword(password, creds.passwordHash);

    if (!emailMatches || !passwordMatches) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password!" },
        { status: 401 }
      );
    }

    let userProfile = {
      name: "Admin User",
      email: creds.email,
      role: "Super Admin",
      avatar: "/images/user/owner.jpg",
    };

    try {
      const savedSetting = await prisma.systemSetting.findUnique({
        where: { key: "admin_profile" },
      });
      if (savedSetting?.value) {
        const parsed = JSON.parse(savedSetting.value);
        userProfile = { ...userProfile, ...parsed, email: creds.email };
      }
    } catch (e) {
      console.error("Failed to read admin_profile on login", e);
    }

    const maxAgeSeconds = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
    const token = await signAdminSessionToken(creds.email, maxAgeSeconds);
    const xfProto = req.headers.get("x-forwarded-proto") || "";
    const isHttps = xfProto.includes("https") || req.url.startsWith("https://");

    const response = NextResponse.json({
      success: true,
      message: "Sign in successful!",
      user: userProfile,
    });

    response.cookies.set(ADMIN_TOKEN_COOKIE, token, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      maxAge: maxAgeSeconds,
    });

    response.cookies.set(ADMIN_SESSION_FLAG_COOKIE, "true", {
      path: "/",
      httpOnly: false,
      sameSite: "lax",
      secure: isHttps,
      maxAge: maxAgeSeconds,
    });

    return response;
  } catch (error) {
    console.error("Auth error:", error);
    return NextResponse.json(
      { success: false, message: "Server error during login" },
      { status: 500 }
    );
  }
}
