import type { LocationQueryValue } from 'vue-router'

/**
 * Returns `target` only when it is a same-site path, otherwise `fallback`.
 * Prevents open redirects through ?redirect= query parameters.
 */
export function safeRedirect(
  target: LocationQueryValue | LocationQueryValue[] | string | undefined,
  fallback = '/'
): string {
  const value = Array.isArray(target) ? target[0] : target
  if (typeof value !== 'string') return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback
  return value
}
