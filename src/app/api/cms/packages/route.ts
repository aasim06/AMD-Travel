import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCachedData, setCachedData } from "@/lib/api-cache";

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type")?.toUpperCase() || "ALL"; // "UMRAH" | "TOUR" | "ALL"
    const cacheKey = `public_packages:${type}`;

    const cached = getCachedData<any[]>(cacheKey);
    if (cached) {
      return NextResponse.json({ success: true, data: cached }, { headers: CACHE_HEADERS });
    }

    const whereClause: any = { isActive: true };
    if (type !== "ALL") {
      whereClause.type = type;
    }

    const packages = await prisma.cMSPackage.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
    });

    setCachedData(cacheKey, packages, 120);
    return NextResponse.json({ success: true, data: packages }, { headers: CACHE_HEADERS });
  } catch (error: any) {
    console.error("Failed to fetch CMS packages:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load packages" },
      { status: 500 }
    );
  }
}
