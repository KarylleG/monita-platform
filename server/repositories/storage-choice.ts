/** The environment variables that decide where data is kept. */
export interface StorageEnvironment {
  mongoConfigured: boolean
  production: boolean
  /** ALLOW_MEMORY_STORAGE: 'true' accepts temporary storage in production (tests, demos). */
  allowMemoryStorage?: string
}

/**
 * Chooses the storage adapter. A production server without MONGODB_URI
 * refuses to start: running on temporary memory would look healthy and then
 * lose every account and draw at the next restart.
 */
export function chooseStorage({ mongoConfigured, production, allowMemoryStorage }: StorageEnvironment): 'mongodb' | 'memory' {
  if (mongoConfigured) return 'mongodb'
  if (production && (allowMemoryStorage ?? '').trim().toLowerCase() !== 'true') {
    throw new Error(
      '[monita] MONGODB_URI is required in production. Set it, or set ALLOW_MEMORY_STORAGE=true to accept ' +
        'temporary storage that loses all data on restart (tests and demos only).'
    )
  }
  return 'memory'
}
