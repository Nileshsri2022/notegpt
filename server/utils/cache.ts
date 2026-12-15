const store = new Map<string, { value: string; expiresAt: number }>()

// In-memory TTL cache. Reset on server restart (fine for dev/small scale).
export function cacheGet(key: string): string | null {
  const entry = store.get(key)
  if (!entry) return null
  if (Date.now() > entry.expiresAt) {
    store.delete(key)
    return null
  }
  return entry.value
}

export function cacheSet(key: string, value: string, ttlMs = 24 * 60 * 60 * 1000) {
  store.set(key, { value, expiresAt: Date.now() + ttlMs })
}
