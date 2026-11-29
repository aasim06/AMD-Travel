type ClientCacheEntry<T> = {
  data: T;
  timestamp: number;
};

const clientMemory = new Map<string, ClientCacheEntry<unknown>>();

export function getClientCache<T>(key: string, maxAgeMs = 45000): T | null {
  const entry = clientMemory.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > maxAgeMs) {
    clientMemory.delete(key);
    return null;
  }
  return entry.data as T;
}

export function setClientCache<T>(key: string, data: T): void {
  clientMemory.set(key, {
    data,
    timestamp: Date.now(),
  });
}

export function clearClientCache(prefix?: string): void {
  if (!prefix) {
    clientMemory.clear();
    return;
  }
  for (const k of clientMemory.keys()) {
    if (k.startsWith(prefix)) {
      clientMemory.delete(k);
    }
  }
}
