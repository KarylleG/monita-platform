import type { HealthResponse } from '../../shared/types/api.ts'
/**
 * GET /api/health
 * Public liveness probe. Intentionally reveals nothing about application state.
 */
export default defineEventHandler((): HealthResponse => {
  return { status: 'ok', timestamp: new Date().toISOString() }
})
