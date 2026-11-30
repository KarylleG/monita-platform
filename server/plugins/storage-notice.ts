import { STORAGE } from '../repositories/index.ts'
import { mongoDatabase } from '../repositories/mongo/schema.ts'
import { closeMongo, getDatabaseName } from '../utils/mongodb.ts'

/**
 * Start-up check of the storage in use.
 *
 * - MongoDB: connects once, creates missing collections and indexes, and
 *   reports the database name (never the connection string). A failure is
 *   logged; requests keep retrying and answer 503 until it is reachable.
 *   The connection is closed when the server shuts down.
 * - In-memory: warns that nothing is kept, so nobody mistakes the build for
 *   one that keeps its data.
 */
export default defineNitroPlugin((nitroApp) => {
  if (!STORAGE.persistent) {
    console.warn(
      '[monita] MONGODB_URI is not set: using TEMPORARY in-memory storage (development only). Organizer ' +
        'accounts, sessions, events, participants and draws are lost when the server restarts.'
    )
    return
  }

  mongoDatabase()
    .then(() => console.info(`[monita] Connected to MongoDB database "${getDatabaseName()}".`))
    .catch((error: unknown) => {
      console.error(`[monita] Could not connect to MongoDB: ${(error as Error)?.message ?? error}`)
    })

  nitroApp.hooks.hook('close', () => closeMongo())
})
