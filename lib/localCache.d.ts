export declare const CACHE_KEYS: {
  families: string
  notifications: string
  stats: string
  voters: string
  leaders: string
}

export declare function isBrowserOffline(): boolean
export declare function assertOnlineForWrite(): void
export declare function useOnlineStatus(): boolean
export declare function readLocalCache<T>(key: string, fallback?: T): T
export declare function writeLocalCache(key: string, value: unknown): void
export declare function fetchWithLocalCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  options?: { timeoutMs?: number; emptyFallback?: T; seedFallback?: T }
): Promise<T>
