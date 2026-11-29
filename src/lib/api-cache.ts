type CacheEntry<T> = {
  data: T;
  expiry: number;
};

const globalForCache = globalThis as unknown as {
  __amdApiMemoryCache?: Map<string, CacheEntry<any>>;
};

const memoryCache: Map<string, CacheEntry<any>> =
  globalForCache.__amdApiMemoryCache ?? new Map<string, CacheEntry<any>>();
globalForCache.__amdApiMemoryCache = memoryCache;

/**
 * Get cached item if present and not expired
 */
export function getCachedData<T>(key: string): T | null {
  const entry = memoryCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiry) {
    memoryCache.delete(key);
    return null;
  }
  return entry.data;
}

/**
 * Store item in memory cache with TTL in seconds
 */
export function setCachedData<T>(key: string, data: T, ttlSeconds: number = 30): void {
  memoryCache.set(key, {
    data,
    expiry: Date.now() + ttlSeconds * 1000,
  });
}

/**
 * Invalidate cache key or pattern
 */
export function invalidateCache(keyPrefix: string): void {
  for (const k of memoryCache.keys()) {
    if (k.startsWith(keyPrefix)) {
      memoryCache.delete(k);
    }
  }
}

/**
 * Invalidate admin dashboard, booking, visa, traveler, and notification caches together
 */
export function invalidateAdminCaches(): void {
  invalidateCache("admin_bookings");
  invalidateCache("admin_dashboard_stats");
  invalidateCache("admin_notifications");
  invalidateCache("admin_travelers");
  invalidateCache("admin_visa");
  invalidateCache("admin_cars");
  invalidateCache("admin_packages");
}
