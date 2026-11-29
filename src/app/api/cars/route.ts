import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCachedData, setCachedData } from "@/lib/api-cache";

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
};

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category") || "All";
    const cacheKey = `public_cars:${category}`;

    const cached = getCachedData<any[]>(cacheKey);
    if (cached) {
      return NextResponse.json({ success: true, data: cached }, { headers: CACHE_HEADERS });
    }

    const whereClause: any = { isActive: true };
    if (category !== "All") {
      whereClause.category = category;
    }

    const cars = await prisma.carListing.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
    });

    setCachedData(cacheKey, cars, 120);
    return NextResponse.json({ success: true, data: cars }, { headers: CACHE_HEADERS });
  } catch (error: any) {
    console.error("Failed to fetch public car listings:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
