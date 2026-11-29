import { prisma } from "@/lib/prisma";
import { getCachedData, setCachedData, invalidateCache } from "@/lib/api-cache";

export interface MarkupSettings {
  markupType: string;
  markupValue: number;
}

const DEFAULT_MARKUP: MarkupSettings = {
  markupType: "PERCENTAGE",
  markupValue: 5,
};

const GLOBAL_MARKUP_CACHE_KEY = "markup_settings:global";
const ROUTE_MARKUP_CACHE_PREFIX = "markup_settings:route:";

/**
 * Fetches global admin markup settings with 60s in-memory caching to prevent redundant DB queries.
 */
export async function getGlobalMarkupSettings(): Promise<MarkupSettings> {
  const cached = getCachedData<MarkupSettings>(GLOBAL_MARKUP_CACHE_KEY);
  if (cached) return cached;

  try {
    const [typeSetting, valSetting] = await Promise.all([
      prisma.systemSetting.findUnique({ where: { key: "markup_type" } }),
      prisma.systemSetting.findUnique({ where: { key: "markup_value" } }),
    ]);

    const parsedVal = valSetting?.value ? parseFloat(valSetting.value) : DEFAULT_MARKUP.markupValue;
    const settings: MarkupSettings = {
      markupType: typeSetting?.value || DEFAULT_MARKUP.markupType,
      markupValue: Number.isFinite(parsedVal) ? parsedVal : DEFAULT_MARKUP.markupValue,
    };

    setCachedData(GLOBAL_MARKUP_CACHE_KEY, settings, 60);
    return settings;
  } catch (err) {
    console.warn("[Markup Settings] Falling back to default markup:", err);
    return DEFAULT_MARKUP;
  }
}

/**
 * Fetches route-specific markup override if active, otherwise falls back to global markup.
 */
export async function getEffectiveMarkupSettings(
  origin?: string,
  destination?: string
): Promise<MarkupSettings> {
  if (origin && destination) {
    const orig = origin.trim().toUpperCase();
    const dest = destination.trim().toUpperCase();
    const routeCacheKey = `${ROUTE_MARKUP_CACHE_PREFIX}${orig}:${dest}`;
    const cachedRoute = getCachedData<MarkupSettings>(routeCacheKey);
    if (cachedRoute) return cachedRoute;

    try {
      const routeRule = await prisma.flightRoute.findFirst({
        where: {
          origin: orig,
          destination: dest,
          isActive: true,
        },
      });

      if (routeRule && routeRule.markupPercentage > 0) {
        const routeMarkup: MarkupSettings = {
          markupType: "PERCENTAGE",
          markupValue: routeRule.markupPercentage,
        };
        setCachedData(routeCacheKey, routeMarkup, 60);
        return routeMarkup;
      }
    } catch (err) {
      console.warn("[Route Markup] Falling back to global markup:", err);
    }
  }

  return getGlobalMarkupSettings();
}

export function invalidateMarkupCache(): void {
  invalidateCache("markup_settings");
}
