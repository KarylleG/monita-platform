import type { Collection, CreateIndexesOptions, Db, Document, IndexSpecification } from 'mongodb'
import type { AccountStatus } from '../contracts.ts'
import { getMongoDb } from '../../utils/mongodb.ts'

/**
 * MongoDB collections, their documents, validation rules and indexes.
 *
 * Ids are the same opaque UUID strings the API already uses, stored as `_id`.
 * Timestamps are BSON dates (so TTL indexes can expire sessions); adapters
 * convert them to ISO strings at the repository boundary.
 *
 *   organizers            organizer accounts                 unique email
 *   participants          participant accounts (one/person)  unique email
 *   organizer_sessions    signed-in organizers               unique tokenHash, TTL on expiresAt
 *   participant_sessions  signed-in participants            unique tokenHash, TTL on expiresAt
 *   events                gift exchanges, owned by an organizer   unique joinCode
 *   event_participants    an account's registration in one event, with that
 *                         event's wishlist and preferences    unique (eventId, accountId)
 *   draws                 one finalized draw per event        _id = eventId
 *   assignments           giver -> receiver pairs             unique (eventId, giverId),
 *                                                             unique (eventId, receiverId)
 *
 * ensureMongoSchema() creates missing collections (with their validators) and
 * indexes once per process; it is safe to run against an existing database.
 */

export const COLLECTIONS = {
  organizers: 'organizers',
  participants: 'participants',
  organizerSessions: 'organizer_sessions',
  participantSessions: 'participant_sessions',
  events: 'events',
  eventParticipants: 'event_participants',
  draws: 'draws',
  assignments: 'assignments'
} as const

type CollectionKey = keyof typeof COLLECTIONS

// ----- Documents ------------------------------------------------------------

export interface OrganizerDocument {
  _id: string
  fullName: string
  email: string
  passwordHash: string
  role: 'organizer'
  status: AccountStatus
  createdAt: Date
  updatedAt: Date
}

export interface ParticipantDocument {
  _id: string
  fullName: string
  email: string
  passwordHash: string
  status: AccountStatus
  createdAt: Date
  updatedAt: Date
}

export interface OrganizerSessionDocument {
  _id: string
  organizerId: string
  tokenHash: string
  createdAt: Date
  expiresAt: Date
}

export interface ParticipantSessionDocument {
  _id: string
  accountId: string
  tokenHash: string
  persistent: boolean
  createdAt: Date
  expiresAt: Date
}

export interface EventDocument {
  _id: string
  organizerId: string
  name: string
  description: string
  exchangeDate: string
  giftBudget: string
  registrationDeadline: string
  registrationStatus: 'open' | 'closed'
  joinCode: string
  createdAt: Date
  updatedAt: Date
}

export interface EventParticipantDocument {
  _id: string
  eventId: string
  accountId: string
  fullName: string
  email: string
  wishlist: string
  dislikes: string
  notes: string
  /** When the account joined the event. */
  joinedAt: Date
  updatedAt: Date
}

export interface DrawDocument {
  /** The event id: at most one draw per event. */
  _id: string
  finalizedAt: Date
  assignmentCount: number
}

export interface AssignmentDocument {
  _id: string
  eventId: string
  giverId: string
  receiverId: string
  assignedAt: Date
}

interface DocumentTypes {
  organizers: OrganizerDocument
  participants: ParticipantDocument
  organizerSessions: OrganizerSessionDocument
  participantSessions: ParticipantSessionDocument
  events: EventDocument
  eventParticipants: EventParticipantDocument
  draws: DrawDocument
  assignments: AssignmentDocument
}

// ----- Validation -----------------------------------------------------------

const id = { bsonType: 'string', minLength: 1 }
const date = { bsonType: 'date' }
const text = (maxLength: number) => ({ bsonType: 'string', maxLength })
const email = { bsonType: 'string', minLength: 3, maxLength: 254, pattern: '^[^@\\s]+@[^@\\s]+$' }
const calendarDate = { bsonType: 'string', pattern: '^(\\d{4}-\\d{2}-\\d{2})?$' }
const accountStatus = { enum: ['active', 'disabled'] }

function schema(required: string[], properties: Record<string, Document>): Document {
  return { $jsonSchema: { bsonType: 'object', required, properties: { _id: id, ...properties } } }
}

const VALIDATORS: Record<CollectionKey, Document> = {
  organizers: schema(['fullName', 'email', 'passwordHash', 'role', 'status', 'createdAt', 'updatedAt'], {
    fullName: text(100), email, passwordHash: text(512), role: { enum: ['organizer'] },
    status: accountStatus, createdAt: date, updatedAt: date
  }),
  participants: schema(['fullName', 'email', 'passwordHash', 'status', 'createdAt', 'updatedAt'], {
    fullName: text(100), email, passwordHash: text(512), status: accountStatus, createdAt: date, updatedAt: date
  }),
  organizerSessions: schema(['organizerId', 'tokenHash', 'createdAt', 'expiresAt'], {
    organizerId: id, tokenHash: text(128), createdAt: date, expiresAt: date
  }),
  participantSessions: schema(['accountId', 'tokenHash', 'persistent', 'createdAt', 'expiresAt'], {
    accountId: id, tokenHash: text(128), persistent: { bsonType: 'bool' }, createdAt: date, expiresAt: date
  }),
  events: schema(
    ['organizerId', 'name', 'description', 'exchangeDate', 'giftBudget', 'registrationDeadline', 'registrationStatus', 'joinCode', 'createdAt', 'updatedAt'],
    {
      organizerId: id, name: text(80), description: text(500), exchangeDate: calendarDate, giftBudget: text(40),
      registrationDeadline: calendarDate, registrationStatus: { enum: ['open', 'closed'] },
      joinCode: { bsonType: 'string', pattern: '^[A-Z]{3,8}-\\d{4}$' }, createdAt: date, updatedAt: date
    }
  ),
  eventParticipants: schema(['eventId', 'accountId', 'fullName', 'email', 'wishlist', 'dislikes', 'notes', 'joinedAt', 'updatedAt'], {
    eventId: id, accountId: id, fullName: text(100), email, wishlist: text(1000), dislikes: text(1000),
    notes: text(1000), joinedAt: date, updatedAt: date
  }),
  draws: schema(['finalizedAt', 'assignmentCount'], {
    finalizedAt: date, assignmentCount: { bsonType: 'int', minimum: 2 }
  }),
  assignments: schema(['eventId', 'giverId', 'receiverId', 'assignedAt'], {
    eventId: id, giverId: id, receiverId: id, assignedAt: date
  })
}

// ----- Indexes --------------------------------------------------------------

type IndexDefinition = [IndexSpecification, CreateIndexesOptions]

const INDEXES: Partial<Record<CollectionKey, IndexDefinition[]>> = {
  organizers: [[{ email: 1 }, { unique: true, name: 'email_unique' }]],
  participants: [[{ email: 1 }, { unique: true, name: 'email_unique' }]],
  organizerSessions: [
    [{ tokenHash: 1 }, { unique: true, name: 'tokenHash_unique' }],
    [{ organizerId: 1 }, { name: 'organizerId' }],
    // MongoDB deletes sessions shortly after they expire.
    [{ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'expiresAt_ttl' }]
  ],
  participantSessions: [
    [{ tokenHash: 1 }, { unique: true, name: 'tokenHash_unique' }],
    [{ accountId: 1 }, { name: 'accountId' }],
    [{ expiresAt: 1 }, { expireAfterSeconds: 0, name: 'expiresAt_ttl' }]
  ],
  events: [
    [{ joinCode: 1 }, { unique: true, name: 'joinCode_unique' }],
    [{ organizerId: 1, createdAt: -1 }, { name: 'organizer_newest' }]
  ],
  eventParticipants: [
    [{ eventId: 1, accountId: 1 }, { unique: true, name: 'event_account_unique' }],
    [{ eventId: 1, joinedAt: 1 }, { name: 'event_oldest' }],
    [{ accountId: 1, joinedAt: -1 }, { name: 'account_newest' }]
  ],
  assignments: [
    [{ eventId: 1, giverId: 1 }, { unique: true, name: 'event_giver_unique' }],
    [{ eventId: 1, receiverId: 1 }, { unique: true, name: 'event_receiver_unique' }]
  ]
}

// ----- Setup ----------------------------------------------------------------

const UNAUTHORIZED = 13

async function ensureCollection(db: Db, key: CollectionKey, existing: Set<string>): Promise<void> {
  const name = COLLECTIONS[key]
  const validator = VALIDATORS[key]
  if (!existing.has(name)) {
    try {
      await db.createCollection(name, { validator, validationLevel: 'strict', validationAction: 'error' })
    } catch (error) {
      // Another server instance created it at the same moment.
      if ((error as { codeName?: string }).codeName !== 'NamespaceExists') throw error
    }
  } else {
    try {
      await db.command({ collMod: name, validator, validationLevel: 'strict', validationAction: 'error' })
    } catch (error) {
      // Plain readWrite users may not change validators; the existing ones stay.
      if ((error as { code?: number }).code !== UNAUTHORIZED) throw error
      console.warn(`[monita] Could not update the validator of "${name}" (needs the dbAdmin role); keeping the current one.`)
    }
  }
  for (const [keys, options] of INDEXES[key] ?? []) {
    await db.collection(name).createIndex(keys, options)
  }
}

/** Creates any missing collections, validators and indexes. */
export async function ensureMongoSchema(db: Db): Promise<void> {
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((entry) => entry.name))
  for (const key of Object.keys(COLLECTIONS) as CollectionKey[]) {
    await ensureCollection(db, key, existing)
  }
}

let ready: Promise<Db> | null = null

/** The database with its schema in place (set up once per process). */
export function mongoDatabase(): Promise<Db> {
  ready ??= getMongoDb()
    .then(async (db) => {
      await ensureMongoSchema(db)
      return db
    })
    .catch((error: unknown) => {
      ready = null
      throw error
    })
  return ready
}

/** A typed collection, ready to use. */
export async function collection<K extends CollectionKey>(key: K): Promise<Collection<DocumentTypes[K]>> {
  return (await mongoDatabase()).collection<DocumentTypes[K]>(COLLECTIONS[key])
}

/** Converts a stored date to the ISO string the rest of the app uses. */
export const iso = (value: Date): string => value.toISOString()
