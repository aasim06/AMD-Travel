import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCachedData, setCachedData, invalidateCache } from "@/lib/api-cache";
import { invalidateMarkupCache } from "@/lib/markup-settings";
import { requireAdminAuth } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const unauthorized = await requireAdminAuth();
  if (unauthorized) return unauthorized;
  try {
    const { searchParams } = new URL(req.url);
    const forceRefresh = searchParams.get("refresh") === "true";

    if (!forceRefresh) {
      const cached = getCachedData<any>("admin_markup_response");
      if (cached) {
        return NextResponse.json({ success: true, data: cached });
      }
    }

    const [typeSetting, valueSetting, routeMarkups] = await Promise.all([
      prisma.systemSetting.findUnique({ where: { key: "markup_type" } }),
      prisma.systemSetting.findUnique({ where: { key: "markup_value" } }),
      prisma.flightRoute.findMany({ where: { isActive: true } }),
    ]);

    const data = {
      markupType: typeSetting?.value || "PERCENTAGE", // "PERCENTAGE" | "FLAT"
      markupValue: parseFloat(valueSetting?.value || "5"), // Default 5%
      routeMarkups,
    };

    setCachedData("admin_markup_response", data, 300);

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: any) {
    console.error("Failed to fetch markup settings:", error);
    return NextResponse.json(
      {
        success: true,
        data: {
          markupType: "PERCENTAGE",
          markupValue: 5,
          routeMarkups: [],
        },
      },
      { status: 200 }
    );
  }
}

export async function POST(req: Request) {
  const unauthorized = await requireAdminAuth();
  if (unauthorized) return unauthorized;
  try {
    const body = await req.json();
    const { markupType = "PERCENTAGE", markupValue = 5 } = body;

    await prisma.systemSetting.upsert({
      where: { key: "markup_type" },
      update: { value: markupType },
      create: { id: "markup_type", key: "markup_type", value: markupType },
    });

    await prisma.systemSetting.upsert({
      where: { key: "markup_value" },
      update: { value: String(markupValue) },
      create: { id: "markup_value", key: "markup_value", value: String(markupValue) },
    });

    invalidateMarkupCache();
    invalidateCache("admin_markup_response");

    return NextResponse.json({
      success: true,
      message: "Admin Markup & Profit Settings updated successfully in PostgreSQL!",
      data: { markupType, markupValue: parseFloat(String(markupValue)) },
    });
  } catch (error: any) {
    console.error("Failed to save markup settings:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Failed to update settings" },
      { status: 500 }
    );
  }
}
