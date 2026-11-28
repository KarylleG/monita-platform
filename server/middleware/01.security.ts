import { getRequestHeader, getRequestHost, setResponseHeaders } from 'h3'
import type { H3Event } from 'h3'
import { forbidden, payloadTooLarge, unsupportedMediaType } from '../utils/errors.ts'

/**
 * Baseline hardening for every /api request (runs before organizer auth).
 *
 * - Security headers: no caching of private data, no MIME sniffing, no
 *   framing, no referrer leakage, and a locked-down CSP for JSON responses.
 * - State-changing requests that carry an Origin header must come from this
 *   site (403 otherwise). Organizer sessions use a cookie, so this backs up
 *   SameSite=Lax as a second CSRF defence. Non-browser clients that send no
 *   Origin (curl, Bruno) are unaffected.
 * - Request bodies are capped at MAX_BODY_BYTES (413 when exceeded).
 * - Requests with a body must be JSON (415 otherwise).
 */
const MAX_BODY_BYTES = 16 * 1024
const STATE_CHANGING_METHODS = new Set<string>(['POST', 'PUT', 'PATCH', 'DELETE'])

function isSameOrigin(event: H3Event, origin: string): boolean {
  try {
    return new URL(origin).host === getRequestHost(event)
  } catch {
    return false // includes the opaque origin "null"
  }
}
const METHODS_WITH_BODY = new Set<string>(['POST', 'PUT', 'PATCH'])

const API_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  'Cross-Origin-Resource-Policy': 'same-origin'
}

export default defineEventHandler((event) => {
  const path = (event.path || '').split('?')[0]!.toLowerCase()
  if (!path.startsWith('/api/') && path !== '/api') return

  setResponseHeaders(event, API_HEADERS)

  if (STATE_CHANGING_METHODS.has(event.method)) {
    const origin = getRequestHeader(event, 'origin')
    if (origin !== undefined && !isSameOrigin(event, origin)) {
      throw forbidden('Cross-site requests are not allowed')
    }
  }

  if (!METHODS_WITH_BODY.has(event.method)) return

  const length = Number(getRequestHeader(event, 'content-length') ?? 0)
  if (length > MAX_BODY_BYTES) {
    throw payloadTooLarge(`Request body must not exceed ${MAX_BODY_BYTES} bytes`)
  }

  const transferEncoding = getRequestHeader(event, 'transfer-encoding')
  const hasBody = length > 0 || Boolean(transferEncoding)
  const contentType = String(getRequestHeader(event, 'content-type') ?? '').toLowerCase()
  if (hasBody && !contentType.startsWith('application/json')) {
    throw unsupportedMediaType('Request body must be application/json')
  }
})
