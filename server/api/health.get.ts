import type { HealthResponse } from '../../shared/types/api.ts'
import { STORAGE } from '../repositories/index.ts'

/**
 * GET /api/health
 * Public liveness probe. Reveals only whether data is kept persistently (so
 * the UI can warn about temporary storage), never connection details.
 */
export default defineEventHandler((): HealthResponse => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    storage: { persistent: STORAGE.persistent, adapter: STORAGE.adapter === 'memory' ? 'memory' : 'mongodb' }
  }
})
