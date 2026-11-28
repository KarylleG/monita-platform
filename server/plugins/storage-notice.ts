import { STORAGE } from '../repositories/index.ts'

/**
 * Warns once at start-up while the temporary in-memory storage is active,
 * so nobody mistakes this build for one that keeps its data.
 */
export default defineNitroPlugin(() => {
  if (STORAGE.persistent) return
  console.warn(
    '[monita] Using TEMPORARY in-memory storage (development only). Organizer accounts, ' +
      'sessions, events, participants and draws are lost when the server restarts.'
  )
})
