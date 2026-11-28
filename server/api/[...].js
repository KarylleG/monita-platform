import { notFound } from '../utils/errors.ts'

/**
 * Catch-all for unknown /api routes (and unsupported methods on known
 * routes): always a JSON 404 instead of falling through to the page renderer.
 */
export default defineEventHandler(() => {
  throw notFound('API route not found')
})
