/**
 * The single place where storage adapters are chosen.
 *
 * Every repository below is currently a TEMPORARY, development-only
 * in-memory adapter. Nothing is persisted: organizer accounts, sessions,
 * events, participants and draws are all lost when the server restarts.
 *
 * Database integration: implement the interfaces in ./contracts.ts (for
 * example in ./database/*.ts), export those here instead, and set
 * `persistent: true`. Services import only from this module, so no service,
 * route or page needs to change.
 */
export { organizerRepository } from './memory/organizer-repository.ts'
export { sessionRepository } from './memory/session-repository.ts'
export { eventRepository } from './memory/event-repository.ts'
export { participantAccountRepository } from './memory/participant-account-repository.ts'
export { participantRepository } from './memory/participant-repository.ts'
export { participantSessionRepository } from './memory/participant-session-repository.ts'
export { assignmentRepository } from './memory/assignment-repository.ts'
export { DrawAlreadyFinalizedError, UniqueConstraintError } from './errors.ts'

export interface StorageDescriptor {
  readonly adapter: 'memory' | 'database'
  readonly persistent: boolean
}

export const STORAGE: StorageDescriptor = Object.freeze({
  adapter: 'memory',
  persistent: false
})
