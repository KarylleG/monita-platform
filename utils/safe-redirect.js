/**
 * Returns `target` only when it is a same-site path, otherwise `fallback`.
 * Prevents open redirects through ?redirect= query parameters.
 */
export function safeRedirect(target, fallback = '/') {
  const value = Array.isArray(target) ? target[0] : target
  if (typeof value !== 'string') return fallback
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return fallback
  return value
}
