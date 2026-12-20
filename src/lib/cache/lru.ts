import { LRUCache } from "lru-cache";

type CacheEntry = {
  value: unknown;
};

const globalForCache = globalThis as unknown as {
  keystackLru?: LRUCache<string, CacheEntry>;
  keystackRateLru?: LRUCache<string, { count: number; resetAt: number }>;
  keystackNonceLru?: LRUCache<string, boolean>;
};

export const appLruCache =
  globalForCache.keystackLru ??
  new LRUCache<string, CacheEntry>({
    max: 500,
    ttl: 1000 * 60, // 60s default
  });

export const rateLimitLru =
  globalForCache.keystackRateLru ??
  new LRUCache<string, { count: number; resetAt: number }>({
    max: 2000,
    ttl: 1000 * 60 * 5,
  });

export const nonceLru =
  globalForCache.keystackNonceLru ??
  new LRUCache<string, boolean>({
    max: 5000,
    ttl: 1000 * 60 * 5,
  });

if (process.env.NODE_ENV !== "production") {
  globalForCache.keystackLru = appLruCache;
  globalForCache.keystackRateLru = rateLimitLru;
  globalForCache.keystackNonceLru = nonceLru;
}

export const getCachedValue = <T>(key: string): T | undefined => {
  const entry = appLruCache.get(key);
  return entry ? (entry.value as T) : undefined;
};

export const setCachedValue = <T>(
  key: string,
  value: T,
  ttlMs = 60_000,
): void => {
  appLruCache.set(key, { value }, { ttl: ttlMs });
};

export const invalidateCachePrefix = (prefix: string): void => {
  for (const key of appLruCache.keys()) {
    if (key.startsWith(prefix)) {
      appLruCache.delete(key);
    }
  }
};
