/**
 * Fixed-window rate limiter kept in memory.
 *
 * Good enough for a single server process. With several instances (or
 * after a restart) counts are not shared; a production deployment should
 * back this with shared storage such as Redis, keeping the same interface.
 */

export interface RateLimiterOptions {
  /** Attempts allowed per window. */
  limit: number
  windowMs: number
  /** Most distinct keys tracked at once (memory bound). */
  maxKeys?: number
}

export interface RateLimitStatus {
  limited: boolean
  retryAfterSeconds: number
}

export interface RateLimitHit extends RateLimitStatus {
  remaining: number
}

export interface RateLimiter {
  /** Whether `key` is currently blocked, without counting an attempt. */
  check(key: string): RateLimitStatus
  /** Counts one attempt for `key` and reports whether it is now blocked. */
  hit(key: string): RateLimitHit
  /** Takes back one counted attempt, e.g. one that turned out to be legitimate. */
  release(key: string): void
  /** Forgets `key`, e.g. after a successful login. */
  reset(key: string): void
}

interface Window {
  count: number
  resetAt: number
}

export function createRateLimiter({ limit, windowMs, maxKeys = 10_000 }: RateLimiterOptions): RateLimiter {
  const windows = new Map<string, Window>()

  function prune(now: number): void {
    for (const [key, window] of windows) {
      if (window.resetAt <= now) windows.delete(key)
    }
    // Still too many distinct keys: drop the oldest so memory stays bounded.
    while (windows.size >= maxKeys) {
      const oldest = windows.keys().next().value
      if (oldest === undefined) break
      windows.delete(oldest)
    }
  }

  function current(key: string, now: number): Window | null {
    const window = windows.get(key)
    return window && window.resetAt > now ? window : null
  }

  const retryAfter = (window: Window, now: number): number => Math.max(1, Math.ceil((window.resetAt - now) / 1000))

  return {
    check(key) {
      const now = Date.now()
      const window = current(key, now)
      return window && window.count >= limit
        ? { limited: true, retryAfterSeconds: retryAfter(window, now) }
        : { limited: false, retryAfterSeconds: 0 }
    },

    hit(key) {
      const now = Date.now()
      let window = current(key, now)
      if (!window) {
        if (windows.size >= maxKeys) prune(now)
        window = { count: 0, resetAt: now + windowMs }
        windows.set(key, window)
      }
      window.count++
      return {
        limited: window.count >= limit,
        remaining: Math.max(0, limit - window.count),
        retryAfterSeconds: retryAfter(window, now)
      }
    },

    release(key) {
      const window = current(key, Date.now())
      if (window && window.count > 0) window.count--
    },

    reset(key) {
      windows.delete(key)
    }
  }
}
