interface Bucket {
  count: number
  resetAt: number
}

export interface RateLimitResult {
  allowed: boolean
  retryAfterMs: number
}

/**
 * Small fixed-window limiter. State is per process: it throttles a single
 * instance, which already stops the trivial "loop the endpoint" abuse.
 * shortcut: in-memory per instance, move to a shared store (e.g. a Supabase
 * table) if abuse across serverless instances becomes real.
 */
export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }) {
  const buckets = new Map<string, Bucket>()

  return function check(key: string, now = Date.now()): RateLimitResult {
    const bucket = buckets.get(key)

    if (!bucket || bucket.resetAt <= now) {
      // Opportunistic cleanup keeps the map bounded under many distinct keys.
      if (buckets.size >= 10_000) {
        buckets.forEach((stale, staleKey) => {
          if (stale.resetAt <= now) buckets.delete(staleKey)
        })
      }
      buckets.set(key, { count: 1, resetAt: now + windowMs })
      return { allowed: true, retryAfterMs: 0 }
    }

    if (bucket.count >= limit) {
      return { allowed: false, retryAfterMs: bucket.resetAt - now }
    }

    bucket.count += 1
    return { allowed: true, retryAfterMs: 0 }
  }
}
