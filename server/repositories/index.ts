/**
 * The single place where storage adapters are chosen.
 *
 * With MONGODB_URI set (see server/utils/mongodb.ts) every repository is the
 * MongoDB adapter in ./mongo, and all data is kept in the database.
 *
 * Without it, the TEMPORARY in-memory adapters in ./memory are used (handy
 * for unit tests and quick local tries): nothing is persisted, and the
 * server and UI warn about it. A production server refuses to start that way
 * unless ALLOW_MEMORY_STORAGE=true (see ./storage-choice.ts). Both implement the interfaces in
 * ./contracts.ts, so no service, route or page depends on the choice.
 */
import { isMongoConfigured } from '../utils/mongodb.ts'
import { chooseStorage } from './storage-choice.ts'
import { assignmentRepository as memoryAssignments } from './memory/assignment-repository.ts'
import { eventRepository as memoryEvents } from './memory/event-repository.ts'
import { organizerRepository as memoryOrganizers } from './memory/organizer-repository.ts'
import { participantAccountRepository as memoryParticipantAccounts } from './memory/participant-account-repository.ts'
import { participantRepository as memoryParticipants } from './memory/participant-repository.ts'
import { participantSessionRepository as memoryParticipantSessions } from './memory/participant-session-repository.ts'
import { sessionRepository as memorySessions } from './memory/session-repository.ts'
import { mongoAssignmentRepository } from './mongo/assignment-repository.ts'
import { mongoEventRepository } from './mongo/event-repository.ts'
import { mongoOrganizerRepository } from './mongo/organizer-repository.ts'
import { mongoParticipantAccountRepository } from './mongo/participant-account-repository.ts'
import { mongoParticipantRepository } from './mongo/participant-repository.ts'
import { mongoParticipantSessionRepository } from './mongo/participant-session-repository.ts'
import { mongoSessionRepository } from './mongo/session-repository.ts'

export { DrawAlreadyFinalizedError, UniqueConstraintError } from './errors.ts'

export interface StorageDescriptor {
  readonly adapter: 'memory' | 'mongodb'
  readonly persistent: boolean
}

const useMongo = chooseStorage({
  mongoConfigured: isMongoConfigured(),
  production: process.env.NODE_ENV === 'production',
  allowMemoryStorage: process.env.ALLOW_MEMORY_STORAGE
}) === 'mongodb'

export const STORAGE: StorageDescriptor = Object.freeze(
  useMongo ? { adapter: 'mongodb', persistent: true } : { adapter: 'memory', persistent: false }
)

export const organizerRepository = useMongo ? mongoOrganizerRepository : memoryOrganizers
export const sessionRepository = useMongo ? mongoSessionRepository : memorySessions
export const eventRepository = useMongo ? mongoEventRepository : memoryEvents
export const participantAccountRepository = useMongo ? mongoParticipantAccountRepository : memoryParticipantAccounts
export const participantRepository = useMongo ? mongoParticipantRepository : memoryParticipants
export const participantSessionRepository = useMongo ? mongoParticipantSessionRepository : memoryParticipantSessions
export const assignmentRepository = useMongo ? mongoAssignmentRepository : memoryAssignments
