/**
 * GET /api/health
 * Public liveness probe. Intentionally reveals nothing about application state.
 */
export default defineEventHandler(() => {
  return { status: 'ok', timestamp: new Date().toISOString() }
})
