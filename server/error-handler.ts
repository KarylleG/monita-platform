import { send, setResponseHeaders, setResponseStatus } from 'h3'
import type { H3Error, H3Event } from 'h3'
import type { ApiErrorBody } from '../shared/types/api.ts'
import { isMongoUnavailable } from './utils/mongodb.ts'

/**
 * Error handler for /api routes, registered ahead of Nuxt's own handler
 * (see the `nitro:config` hook in nuxt.config.ts).
 *
 * - Always responds with a compact JSON body: { error, statusCode, message, data? }.
 * - Never includes stack traces, file paths or internal error messages, in
 *   development or production.
 * - Unexpected (5xx) errors are logged server-side and reported to the
 *   client only as a generic message.
 * - Non-API requests are left untouched so Nuxt can render its error page.
 */
const API_PREFIX = '/api'

function isApiRequest(event: H3Event): boolean {
  const path = (event.path || '').split('?')[0]!.toLowerCase().replace(/\/{2,}/g, '/')
  return path === API_PREFIX || path.startsWith(`${API_PREFIX}/`)
}

export default async function apiErrorHandler(
  error: Partial<H3Error<ApiErrorBody['data']>>,
  event: H3Event
): Promise<void> {
  if (!isApiRequest(event)) return

  // The database could not be reached: a temporary condition, not a bug.
  if (isMongoUnavailable(error) || isMongoUnavailable(error?.cause)) {
    console.error(`[api] ${event.method} ${event.path}: database unavailable:`, (error?.cause as Error | undefined)?.message ?? error?.message)
    error = {
      statusCode: 503,
      message: 'The database is temporarily unavailable. Please try again shortly.',
      data: { code: 'SERVICE_UNAVAILABLE' }
    }
  }

  const status = Number(error?.statusCode)
  const statusCode = Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500

  // 4xx errors and our own deliberate 503s are safe to describe; anything
  // else is an unexpected failure whose details must stay on the server.
  const expose = statusCode < 500 || error?.data?.code === 'SERVICE_UNAVAILABLE'

  if (!expose) {
    console.error(`[api] ${event.method} ${event.path} failed:`, error?.cause ?? error)
  }

  const body: ApiErrorBody = {
    error: true,
    statusCode,
    message: expose ? error.message || error.statusMessage || 'Request failed' : 'Internal server error'
  }
  if (expose && error?.data && typeof error.data === 'object') body.data = error.data

  setResponseStatus(event, statusCode)
  setResponseHeaders(event, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff'
  })
  await send(event, JSON.stringify(body))
}
