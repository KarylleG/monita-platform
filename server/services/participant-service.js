import { participantRepository, UniqueConstraintError } from '../repositories/index.js'
import { conflict, notFound } from '../utils/errors.js'
import { isDrawFinalized } from './assignment-service.js'
import { findEventById, findEventByJoinCode } from './event-service.js'
import { generateUniquePersonalCode, hashPersonalCode } from './participant-access-service.js'
import { createParticipantSession, revokeParticipantSessions } from './participant-session-service.js'

/**
 * Participant business logic.
 *
 * Every participant belongs to one event and joins it with the event's
 * access code. On registration they receive a memorable personal access
 * code (their sign-in, with their email) and a session token for the
 * browser. Expects input already validated by
 * utils/participant-validation.js and talks to storage only through the
 * repository index.
 */
const MAX_CODE_COLLISIONS = 5

const emailTaken = () =>
  conflict('EMAIL_ALREADY_REGISTERED', 'A participant with this email address is already registered for this event')

const eventNotFound = () =>
  notFound('No gift exchange matches this event code', 'EVENT_NOT_FOUND')

/** Strips server-only fields (the access code hash) before data leaves the service. */
export function toPublicParticipant(record) {
  const { accessCodeHash, tokenHash, ...publicFields } = record
  return publicFields
}

/**
 * Registers a participant in the event identified by `eventCode`.
 * Returns the participant, their personal access code (shown exactly once,
 * only its hash is stored), a session token for this browser and the event.
 */
export async function registerParticipant({ eventCode, ...data }) {
  const event = await findEventByJoinCode(eventCode)
  if (!event) throw eventNotFound()

  // A finalized draw must stay complete: nobody may join until it is reset.
  if (await isDrawFinalized(event.id)) {
    throw conflict('REGISTRATION_CLOSED', 'Registration is closed because assignments have been finalized')
  }
  if (await participantRepository.findByEventAndEmail(event.id, data.email)) throw emailTaken()

  for (let attempt = 0; attempt < MAX_CODE_COLLISIONS; attempt++) {
    const accessCode = await generateUniquePersonalCode()
    try {
      const record = await participantRepository.create({
        eventId: event.id,
        fullName: data.fullName,
        email: data.email,
        wishlist: data.wishlist,
        dislikes: data.dislikes,
        notes: data.notes,
        accessCodeHash: hashPersonalCode(accessCode)
      })
      const session = await createParticipantSession(record.id)
      return { participant: toPublicParticipant(record), accessCode, accessToken: session.token, event }
    } catch (error) {
      if (!(error instanceof UniqueConstraintError)) throw error
      if (error.field === 'email') throw emailTaken()
      // Someone else received the same fresh code a moment earlier: draw again.
    }
  }
  throw new Error('Could not assign a unique personal access code')
}

/** The participant's own view of their event: name and date only. */
export async function getParticipantEventInfo(participant) {
  const event = await findEventById(participant.eventId)
  return event ? { name: event.name, exchangeDate: event.exchangeDate } : null
}

/**
 * A participant of one specific event. A participant of any other event is
 * reported as not found, so event ids cannot be used to reach other data.
 */
export async function getEventParticipant(eventId, participantId) {
  const record = await participantRepository.findById(participantId)
  if (!record || record.eventId !== eventId) throw notFound('Participant not found')
  return toPublicParticipant(record)
}

export async function listEventParticipants(eventId) {
  const records = await participantRepository.findByEventId(eventId)
  return records.map(toPublicParticipant)
}

export async function updateParticipant(participant, changes) {
  if (changes.email !== undefined) {
    const owner = await participantRepository.findByEventAndEmail(participant.eventId, changes.email)
    if (owner && owner.id !== participant.id) throw emailTaken()
  }
  try {
    const record = await participantRepository.update(participant.id, changes)
    if (!record) throw notFound('Participant not found')
    return toPublicParticipant(record)
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw emailTaken()
    throw error
  }
}

export async function deleteParticipant(participant) {
  // Removing someone would leave a giver without a recipient (and vice versa).
  if (await isDrawFinalized(participant.eventId)) {
    throw conflict('ASSIGNMENTS_FINALIZED', 'Participants cannot be removed while assignments are finalized')
  }
  const deleted = await participantRepository.delete(participant.id)
  if (!deleted) throw notFound('Participant not found')
  await revokeParticipantSessions(participant.id)
}
