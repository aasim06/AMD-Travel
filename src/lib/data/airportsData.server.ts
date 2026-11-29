import rawData from "./airportsData.json";
import { POPULAR_AIRPORTS, type AirportOption } from "./airportsData";

interface RawAirport {
  iata: string;
  name: string;
  city: string;
  country: string;
  aliases: string[];
}

interface IndexedAirport extends RawAirport {
  _search: string;
}

const airports = rawData as RawAirport[];
const POPULAR_CODES = new Set(POPULAR_AIRPORTS.map((a) => a.code));

let indexedCache: IndexedAirport[] | null = null;
let prefixIndexCache: Map<string, Set<IndexedAirport>> | null = null;
let iataToCountryCache: Map<string, string> | null = null;

function ensureServerIndexes() {
  if (indexedCache && prefixIndexCache && iataToCountryCache) {
    return { indexed: indexedCache, prefixIndex: prefixIndexCache, iataToCountryMap: iataToCountryCache };
  }

  const indexed: IndexedAirport[] = [];
  const prefixIndex = new Map<string, Set<IndexedAirport>>();
  const iataToCountryMap = new Map<string, string>();

  for (const a of airports) {
    if (a.iata && a.country) {
      iataToCountryMap.set(a.iata.toUpperCase(), a.country);
    }
    const _search = [a.iata, a.city, a.name, a.country, ...a.aliases]
      .join("|")
      .toLowerCase();
    const item: IndexedAirport = { ...a, _search };
    indexed.push(item);

    const seen2 = new Set<string>();
    for (const token of _search.split("|")) {
      if (token.length < 2) continue;
      const p2 = token.slice(0, 2);
      if (!seen2.has(p2)) {
        seen2.add(p2);
        let bucket = prefixIndex.get(p2);
        if (!bucket) {
          bucket = new Set();
          prefixIndex.set(p2, bucket);
        }
        bucket.add(item);
      }
    }
  }

  indexedCache = indexed;
  prefixIndexCache = prefixIndex;
  iataToCountryCache = iataToCountryMap;
  return { indexed, prefixIndex, iataToCountryMap };
}

export function getAirportCountryServer(iata: string): string | undefined {
  const { iataToCountryMap } = ensureServerIndexes();
  return iataToCountryMap.get(iata.toUpperCase());
}

function toOption(
  a: IndexedAirport,
  isCountryMatch = false,
  groupLabel?: string
): AirportOption {
  return {
    code: a.iata,
    name: a.name,
    city: a.city,
    country: a.country,
    type: "AIRPORT",
    ...(isCountryMatch && { isCountryMatch: true, groupLabel }),
  };
}

export function searchAirportsServer(keyword: string): AirportOption[] {
  const q = keyword.trim().toLowerCase();
  if (q.length < 2) return POPULAR_AIRPORTS;

  const { indexed, prefixIndex } = ensureServerIndexes();

  const exactIata = indexed.find((a) => a.iata.toLowerCase() === q);
  if (!exactIata) {
    const countryHits = indexed.filter(
      (a) => a.country.toLowerCase() === q || (a.aliases.includes(q) && q.length > 3)
    );
    if (countryHits.length > 0) {
      const groupLabel = `Airports in ${countryHits[0].country}`;
      return countryHits.slice(0, 10).map((a) => toOption(a, true, groupLabel));
    }
  }

  const candidates = prefixIndex.get(q.slice(0, 2));
  if (!candidates) return [];

  const scored: { airport: IndexedAirport; score: number }[] = [];
  for (const a of candidates) {
    if (!a._search.includes(q)) continue;

    const iataLower = a.iata.toLowerCase();
    const cityLower = a.city.toLowerCase();
    const nameLower = a.name.toLowerCase();

    let score = 0;
    if (iataLower === q) score += 100;
    else if (iataLower.startsWith(q)) score += 80;
    if (cityLower === q) score += 70;
    else if (cityLower.startsWith(q)) score += 50;
    else if (nameLower.startsWith(q)) score += 30;
    else if (a.aliases.includes(q)) score += 40;
    else score += 10;

    if (POPULAR_CODES.has(a.iata)) score += 20;
    scored.push({ airport: a, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map(({ airport }) => toOption(airport));
}
