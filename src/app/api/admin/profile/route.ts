import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCachedData, setCachedData, invalidateCache } from "@/lib/api-cache";
import { requireAdminAuth, saveAdminCredentials } from "@/lib/admin-auth";
import {
  ADMIN_SESSION_FLAG_COOKIE,
  ADMIN_TOKEN_COOKIE,
  signAdminSessionToken,
} from "@/lib/admin-session";

const DEFAULT_PROFILE = {
  name: "Musharaf Chowdhury",
  email: "admin@amdglobal.com",
  phone: "+92 300 1234567",
  role: "Super Admin",
  avatar: "/images/user/owner.jpg",
};

// GET /api/admin/profile
export async function GET() {
  const unauthorized = await requireAdminAuth();
  if (unauthorized) return unauthorized;

  try {
    const cached = getCachedData<typeof DEFAULT_PROFILE>("admin_profile");
    if (cached) {
      return NextResponse.json({ success: true, profile: cached });
    }

    const setting = await prisma.systemSetting.findUnique({
      where: { key: "admin_profile" },
    });

    if (setting && setting.value) {
      const parsed = JSON.parse(setting.value);
      setCachedData("admin_profile", parsed, 300);
      return NextResponse.json({ success: true, profile: parsed });
    }

    setCachedData("admin_profile", DEFAULT_PROFILE, 300);
    return NextResponse.json({ success: true, profile: DEFAULT_PROFILE });
  } catch (error) {
    console.error("GET /api/admin/profile error:", error);
    return NextResponse.json({ success: true, profile: DEFAULT_PROFILE });
  }
}

// POST /api/admin/profile
export async function POST(req: NextRequest) {
  try {
    const unauthorized = await requireAdminAuth();
    if (unauthorized) return unauthorized;

    const body = await req.json();
    const newPassword = typeof body.password === "string" ? body.password : "";
    if (newPassword && newPassword.length < 6) {
      return NextResponse.json(
        { success: false, message: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const normalizedEmail = (
      body.email !== undefined ? String(body.email) : DEFAULT_PROFILE.email
    )
      .toLowerCase()
      .trim();

    if (!normalizedEmail || !normalizedEmail.includes("@")) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid admin email address." },
        { status: 400 }
      );
    }

    const updatedProfile = {
      name: body.name !== undefined ? String(body.name) : DEFAULT_PROFILE.name,
      email: normalizedEmail,
      phone: body.phone !== undefined ? String(body.phone) : DEFAULT_PROFILE.phone,
      role: body.role !== undefined ? String(body.role) : DEFAULT_PROFILE.role,
      avatar: body.avatar !== undefined ? String(body.avatar) : DEFAULT_PROFILE.avatar,
    };

    const valueString = JSON.stringify(updatedProfile);

    await prisma.systemSetting.upsert({
      where: { key: "admin_profile" },
      update: { value: valueString },
      create: { id: "admin_profile", key: "admin_profile", value: valueString },
    });

    await saveAdminCredentials(normalizedEmail, newPassword || undefined);

    invalidateCache("admin_profile");
    setCachedData("admin_profile", updatedProfile, 60);

    const response = NextResponse.json({
      success: true,
      message: newPassword
        ? "Profile and password updated permanently!"
        : "Admin profile saved permanently!",
      profile: updatedProfile,
    });

    // Keep signed session aligned with the updated admin email
    const maxAgeSeconds = 60 * 60 * 24 * 30;
    const refreshedToken = await signAdminSessionToken(normalizedEmail, maxAgeSeconds);
    const xfProto = req.headers.get("x-forwarded-proto") || "";
    const isHttps = xfProto.includes("https") || req.url.startsWith("https://");

    response.cookies.set(ADMIN_TOKEN_COOKIE, refreshedToken, {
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
    console.error("POST /api/admin/profile error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to save profile", details: String(error) },
      { status: 500 }
    );
  }
}
