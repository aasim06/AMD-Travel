import dns from "node:dns";
try { dns.setDefaultResultOrder("ipv4first"); } catch { /* ignore */ }

import { NextRequest, NextResponse } from "next/server";
import { getAmadeusToken, amadeusGet } from "@/lib/amadeus";
import COUNTRY_ALIASES from "@/lib/countryAliases";
import { searchAirportsServer } from "@/lib/data/airportsData.server";
import { getCachedData, setCachedData } from "@/lib/api-cache";

export interface AirportSuggestion {
  code:            string;
  name:            string;
  city:            string;
  country:         string;
  type:            "AIRPORT" | "CITY";
  isCountryMatch?: boolean;
  groupLabel?:     string;
}

const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
};

function toTitleCase(str: string): string {
  if (!str) return "";
  return str.toLowerCase().replace(/\b\w/g, (char) => char.toUpperCase());
}

export async function GET(request: NextRequest) {
  const keyword = new URL(request.url).searchParams.get("keyword")?.trim() ?? "";

  if (keyword.length < 2) {
    return NextResponse.json([], { status: 200, headers: CACHE_HEADERS });
  }

  const cleanUpper = keyword.toUpperCase();
  const cacheKey = `airports_lookup:${cleanUpper}`;
  const cached = getCachedData<AirportSuggestion[]>(cacheKey);
  if (cached) {
    return NextResponse.json(cached, { headers: CACHE_HEADERS });
  }

  // Step A: static country alias lookup
  const entry = COUNTRY_ALIASES[cleanUpper];
  if (entry) {
    const results: AirportSuggestion[] = entry.airports.map((a) => ({
      ...a,
      isCountryMatch: true,
      groupLabel: entry.groupLabel,
    }));
    setCachedData(cacheKey, results, 3600);
    return NextResponse.json(results, { headers: CACHE_HEADERS });
  }

  // Step B: Fast server-side lookup across 6,000+ airports (0ms, no Amadeus wait when sufficient)
  const localHits = searchAirportsServer(keyword);
  if (localHits.length >= 4) {
    const sliced = localHits.slice(0, 8);
    setCachedData(cacheKey, sliced, 3600);
    return NextResponse.json(sliced, { headers: CACHE_HEADERS });
  }

  // Step C: Merge Amadeus live search only for obscure queries with < 4 local matches
  let suggestions: AirportSuggestion[] = [];
  try {
    const token = await getAmadeusToken();
    const params = new URLSearchParams({
      subType: "AIRPORT,CITY",
      keyword,
      "page[limit]": "6",
      view: "LIGHT",
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const json = (await amadeusGet(`/v1/reference-data/locations?${params.toString()}`, token)) as { data?: any[] };
    suggestions = (json.data ?? [])
      .filter((loc) => loc.iataCode)
      .map((loc) => ({
        code: loc.iataCode,
        name: toTitleCase(loc.name || loc.detailedName || ""),
        city: toTitleCase(loc.address?.cityName || loc.name || ""),
        country: toTitleCase(loc.address?.countryName || loc.address?.countryCode || ""),
        type: (loc.subType as "AIRPORT" | "CITY") || "AIRPORT",
      }));
  } catch {
    // Fall back gracefully to server dataset
  }

  const merged = [...localHits];
  for (const s of suggestions) {
    if (!merged.some((m) => m.code === s.code)) {
      merged.push(s);
    }
  }

  const sorted = merged.sort((a, b) => {
    const aExact = a.code.toUpperCase() === cleanUpper ? 1 : 0;
    const bExact = b.code.toUpperCase() === cleanUpper ? 1 : 0;
    if (aExact !== bExact) return bExact - aExact;

    const aCity = a.city.toUpperCase().startsWith(cleanUpper) ? 1 : 0;
    const bCity = b.city.toUpperCase().startsWith(cleanUpper) ? 1 : 0;
    return bCity - aCity;
  }).slice(0, 8);

  setCachedData(cacheKey, sorted, 3600);
  return NextResponse.json(sorted, { headers: CACHE_HEADERS });
}
