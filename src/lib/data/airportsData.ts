// Lightweight client-safe airport data & instant helper.
// The full 6,000+ airport JSON lives strictly on the server in `airportsData.server.ts`
// and is queried on demand via `/api/airports`.

export interface AirportOption {
  code:            string;
  name:            string;
  city:            string;
  country:         string;
  type:            "AIRPORT" | "CITY";
  isCountryMatch?: boolean;
  groupLabel?:     string;
}

export const POPULAR_AIRPORTS: AirportOption[] = [
  { code: "LHR", name: "Heathrow Airport",                   city: "London",    country: "United Kingdom",       type: "AIRPORT" },
  { code: "JFK", name: "John F. Kennedy International",     city: "New York",  country: "United States",        type: "AIRPORT" },
  { code: "DXB", name: "Dubai International Airport",        city: "Dubai",     country: "United Arab Emirates", type: "AIRPORT" },
  { code: "FRA", name: "Frankfurt Airport",                  city: "Frankfurt", country: "Germany",              type: "AIRPORT" },
  { code: "CDG", name: "Charles de Gaulle Airport",          city: "Paris",     country: "France",               type: "AIRPORT" },
  { code: "IST", name: "Istanbul Airport",                   city: "Istanbul",  country: "Turkey",               type: "AIRPORT" },
  { code: "JED", name: "King Abdulaziz International",       city: "Jeddah",    country: "Saudi Arabia",         type: "AIRPORT" },
  { code: "SIN", name: "Singapore Changi Airport",           city: "Singapore", country: "Singapore",            type: "AIRPORT" },
  { code: "LHE", name: "Allama Iqbal International Airport", city: "Lahore",    country: "Pakistan",             type: "AIRPORT" },
  { code: "ISB", name: "Islamabad International Airport",    city: "Islamabad", country: "Pakistan",             type: "AIRPORT" },
  { code: "KHI", name: "Jinnah International Airport",       city: "Karachi",   country: "Pakistan",             type: "AIRPORT" },
];

const QUICK_AIRPORTS: AirportOption[] = [
  ...POPULAR_AIRPORTS,
  { code: "LGW", name: "Gatwick Airport",                 city: "London",        country: "United Kingdom",       type: "AIRPORT" },
  { code: "MAN", name: "Manchester Airport",              city: "Manchester",    country: "United Kingdom",       type: "AIRPORT" },
  { code: "BHX", name: "Birmingham Airport",              city: "Birmingham",    country: "United Kingdom",       type: "AIRPORT" },
  { code: "EWR", name: "Newark Liberty International",    city: "New York",      country: "United States",        type: "AIRPORT" },
  { code: "LAX", name: "Los Angeles International",       city: "Los Angeles",   country: "United States",        type: "AIRPORT" },
  { code: "ORD", name: "O'Hare International",            city: "Chicago",       country: "United States",        type: "AIRPORT" },
  { code: "MIA", name: "Miami International",             city: "Miami",         country: "United States",        type: "AIRPORT" },
  { code: "SFO", name: "San Francisco International",     city: "San Francisco", country: "United States",        type: "AIRPORT" },
  { code: "IAD", name: "Washington Dulles International", city: "Washington",    country: "United States",        type: "AIRPORT" },
  { code: "YYZ", name: "Toronto Pearson International",   city: "Toronto",       country: "Canada",               type: "AIRPORT" },
  { code: "MUC", name: "Munich Airport",                  city: "Munich",        country: "Germany",              type: "AIRPORT" },
  { code: "BER", name: "Berlin Brandenburg Airport",      city: "Berlin",        country: "Germany",              type: "AIRPORT" },
  { code: "DUS", name: "Dusseldorf Airport",              city: "Dusseldorf",    country: "Germany",              type: "AIRPORT" },
  { code: "HAM", name: "Hamburg Airport",                 city: "Hamburg",       country: "Germany",              type: "AIRPORT" },
  { code: "AMS", name: "Amsterdam Schiphol",              city: "Amsterdam",     country: "Netherlands",          type: "AIRPORT" },
  { code: "MAD", name: "Adolfo Suarez Madrid-Barajas",    city: "Madrid",        country: "Spain",                type: "AIRPORT" },
  { code: "BCN", name: "Barcelona-El Prat Airport",       city: "Barcelona",     country: "Spain",                type: "AIRPORT" },
  { code: "FCO", name: "Leonardo da Vinci-Fiumicino",     city: "Rome",          country: "Italy",                type: "AIRPORT" },
  { code: "MXP", name: "Milan Malpensa Airport",          city: "Milan",         country: "Italy",                type: "AIRPORT" },
  { code: "ZRH", name: "Zurich Airport",                  city: "Zurich",        country: "Switzerland",          type: "AIRPORT" },
  { code: "VIE", name: "Vienna International Airport",    city: "Vienna",        country: "Austria",              type: "AIRPORT" },
  { code: "BRU", name: "Brussels Airport",                city: "Brussels",      country: "Belgium",              type: "AIRPORT" },
  { code: "SAW", name: "Sabiha Gokcen International",     city: "Istanbul",      country: "Turkey",               type: "AIRPORT" },
  { code: "AUH", name: "Abu Dhabi International",         city: "Abu Dhabi",     country: "United Arab Emirates", type: "AIRPORT" },
  { code: "SHJ", name: "Sharjah International",           city: "Sharjah",       country: "United Arab Emirates", type: "AIRPORT" },
  { code: "DOH", name: "Hamad International Airport",     city: "Doha",          country: "Qatar",                type: "AIRPORT" },
  { code: "RUH", name: "King Khalid International",       city: "Riyadh",        country: "Saudi Arabia",         type: "AIRPORT" },
  { code: "MED", name: "Prince Mohammad Bin Abdulaziz",   city: "Madinah",       country: "Saudi Arabia",         type: "AIRPORT" },
  { code: "DMM", name: "King Fahd International",         city: "Dammam",        country: "Saudi Arabia",         type: "AIRPORT" },
  { code: "KWI", name: "Kuwait International",            city: "Kuwait City",   country: "Kuwait",               type: "AIRPORT" },
  { code: "BAH", name: "Bahrain International",           city: "Manama",        country: "Bahrain",              type: "AIRPORT" },
  { code: "MCT", name: "Muscat International",            city: "Muscat",        country: "Oman",                 type: "AIRPORT" },
  { code: "CAI", name: "Cairo International",             city: "Cairo",         country: "Egypt",                type: "AIRPORT" },
  { code: "PEW", name: "Bacha Khan International",        city: "Peshawar",      country: "Pakistan",             type: "AIRPORT" },
  { code: "MUX", name: "Multan International",            city: "Multan",        country: "Pakistan",             type: "AIRPORT" },
  { code: "SKT", name: "Sialkot International",           city: "Sialkot",       country: "Pakistan",             type: "AIRPORT" },
  { code: "DEL", name: "Indira Gandhi International",     city: "New Delhi",     country: "India",                type: "AIRPORT" },
  { code: "BOM", name: "Chhatrapati Shivaji Maharaj",     city: "Mumbai",        country: "India",                type: "AIRPORT" },
  { code: "KUL", name: "Kuala Lumpur International",      city: "Kuala Lumpur",  country: "Malaysia",             type: "AIRPORT" },
  { code: "BKK", name: "Suvarnabhumi Airport",            city: "Bangkok",       country: "Thailand",             type: "AIRPORT" },
  { code: "HKG", name: "Hong Kong International",         city: "Hong Kong",     country: "Hong Kong",            type: "AIRPORT" },
  { code: "NRT", name: "Narita International",            city: "Tokyo",         country: "Japan",                type: "AIRPORT" },
  { code: "PEK", name: "Beijing Capital International",   city: "Beijing",       country: "China",                type: "AIRPORT" },
  { code: "PVG", name: "Shanghai Pudong International",   city: "Shanghai",      country: "China",                type: "AIRPORT" },
  { code: "SYD", name: "Sydney Kingsford Smith",          city: "Sydney",        country: "Australia",            type: "AIRPORT" },
  { code: "MEL", name: "Melbourne Airport",               city: "Melbourne",     country: "Australia",            type: "AIRPORT" },
];

const QUICK_COUNTRY_MAP = new Map<string, string>(
  QUICK_AIRPORTS.map((a) => [a.code, a.country])
);

const POPULAR_CODES = new Set(POPULAR_AIRPORTS.map((a) => a.code));

export function getAirportCountry(iata: string): string | undefined {
  return QUICK_COUNTRY_MAP.get(iata.toUpperCase());
}

export function searchAirports(keyword: string): AirportOption[] {
  const q = keyword.trim().toLowerCase();
  if (q.length < 2) return POPULAR_AIRPORTS;

  const scored: { airport: AirportOption; score: number }[] = [];

  for (const a of QUICK_AIRPORTS) {
    const iataLower = a.code.toLowerCase();
    const cityLower = a.city.toLowerCase();
    const nameLower = a.name.toLowerCase();
    const countryLower = a.country.toLowerCase();

    if (
      !iataLower.includes(q) &&
      !cityLower.includes(q) &&
      !nameLower.includes(q) &&
      !countryLower.includes(q)
    ) {
      continue;
    }

    let score = 0;
    if (iataLower === q) score += 100;
    else if (iataLower.startsWith(q)) score += 80;
    if (cityLower === q) score += 70;
    else if (cityLower.startsWith(q)) score += 50;
    else if (nameLower.startsWith(q)) score += 30;
    else score += 10;

    if (POPULAR_CODES.has(a.code)) score += 20;
    scored.push({ airport: a, score });
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 12)
    .map(({ airport }) => airport);
}
