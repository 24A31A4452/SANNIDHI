/**
 * High-Performance In-Memory Stale-While-Revalidate (SWR) API Cache
 * Eliminates redundant parallel roundtrips during page navigation while ensuring real-time freshness.
 */

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

class ApiCache {
  private cache = new Map<string, CacheEntry<any>>();
  private inflight = new Map<string, Promise<any>>();

  /**
   * Fetches data with SWR caching & parallel request deduplication
   * @param key Unique cache key
   * @param fetcher Async function retrieving data from backend
   * @param ttlMs Time to live in milliseconds (default 60s)
   * @param staleWhileRevalidate Return stale cache immediately while background refreshing
   */
  async fetchWithCache<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlMs: number = 60000,
    staleWhileRevalidate: boolean = true
  ): Promise<T> {
    const cached = this.cache.get(key);
    const now = Date.now();

    // 1. Fresh cache hit: Return immediately (0ms)
    if (cached && now - cached.timestamp < cached.ttl) {
      return cached.data;
    }

    // 2. Stale cache hit: Return immediately and revalidate in background
    if (cached && staleWhileRevalidate) {
      this.revalidateInBackground(key, fetcher, ttlMs);
      return cached.data;
    }

    // 3. Deduplicate simultaneous in-flight requests (share 1 promise across components)
    if (this.inflight.has(key)) {
      return this.inflight.get(key)!;
    }

    const promise = fetcher()
      .then((data) => {
        this.cache.set(key, { data, timestamp: Date.now(), ttl: ttlMs });
        this.inflight.delete(key);
        return data;
      })
      .catch((err) => {
        this.inflight.delete(key);
        if (cached) return cached.data;
        throw err;
      });

    this.inflight.set(key, promise);
    return promise;
  }

  private async revalidateInBackground<T>(key: string, fetcher: () => Promise<T>, ttlMs: number): Promise<void> {
    if (this.inflight.has(key)) return;
    const promise = fetcher()
      .then((data) => {
        this.cache.set(key, { data, timestamp: Date.now(), ttl: ttlMs });
        this.inflight.delete(key);
      })
      .catch((err) => {
        this.inflight.delete(key);
        console.warn(`[ApiCache] Background revalidation failed for ${key}:`, err);
      });
    this.inflight.set(key, promise);
  }

  /**
   * Invalidate specific key or patterns when mutations (POST, PUT, DELETE) occur
   */
  invalidate(pattern?: string | RegExp): void {
    if (!pattern) {
      this.cache.clear();
      return;
    }
    for (const key of this.cache.keys()) {
      if (typeof pattern === 'string' ? key.includes(pattern) : pattern.test(key)) {
        this.cache.delete(key);
      }
    }
  }

  set<T>(key: string, data: T, ttlMs: number = 60000): void {
    this.cache.set(key, { data, timestamp: Date.now(), ttl: ttlMs });
  }

  get<T>(key: string): T | undefined {
    const entry = this.cache.get(key);
    if (!entry) return undefined;
    if (Date.now() - entry.timestamp > entry.ttl * 2) return undefined;
    return entry.data;
  }
}

export const apiCache = new ApiCache();
