/**
 * The single place where storage adapters are chosen.
 *
 * Every repository below is currently a TEMPORARY, development-only
 * in-memory adapter. Nothing is persisted: organizer accounts, sessions,
 * events, participants and draws are all lost when the server restarts.
 *
 * Database integration: implement the interfaces in ./contracts.js (for
 * example in ./database/*.js), export those here instead, and set
 * `persistent: true`. Services import only from this module, so no service,
 * route or page needs to change.
 */
export { organizerRepository } from './memory/organizer-repository.js'
export { sessionRepository } from './memory/session-repository.js'
export { eventRepository } from './memory/event-repository.js'
export { participantAccountRepository } from './memory/participant-account-repository.js'
export { participantRepository } from './memory/participant-repository.js'
export { participantSessionRepository } from './memory/participant-session-repository.js'
export { assignmentRepository } from './memory/assignment-repository.js'
export { DrawAlreadyFinalizedError, UniqueConstraintError } from './errors.js'

export const STORAGE = Object.freeze({
  adapter: 'memory',
  persistent: false
})
