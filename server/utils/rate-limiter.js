/**
 * Fixed-window rate limiter kept in memory.
 *
 * Good enough for a single server process. With several instances (or
 * after a restart) counts are not shared; a production deployment should
 * back this with shared storage such as Redis, keeping the same interface.
 */
export function createRateLimiter({ limit, windowMs, maxKeys = 10_000 }) {
  const windows = new Map() // key -> { count, resetAt }

  function prune(now) {
    for (const [key, window] of windows) {
      if (window.resetAt <= now) windows.delete(key)
    }
    // Still too many distinct keys: drop the oldest so memory stays bounded.
    while (windows.size >= maxKeys) windows.delete(windows.keys().next().value)
  }

  function current(key, now) {
    const window = windows.get(key)
    return window && window.resetAt > now ? window : null
  }

  const retryAfter = (window, now) => Math.max(1, Math.ceil((window.resetAt - now) / 1000))

  return {
    /** Whether `key` is currently blocked, without counting an attempt. */
    check(key) {
      const now = Date.now()
      const window = current(key, now)
      return window && window.count >= limit
        ? { limited: true, retryAfterSeconds: retryAfter(window, now) }
        : { limited: false, retryAfterSeconds: 0 }
    },

    /** Counts one attempt for `key` and reports whether it is now blocked. */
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

    /** Forgets `key`, e.g. after a successful login. */
    reset(key) {
      windows.delete(key)
    }
  }
}
