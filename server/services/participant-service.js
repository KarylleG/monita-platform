import { participantRepository, UniqueConstraintError } from '../repositories/index.js'
import { conflict, notFound } from '../utils/errors.js'
import { generateAccessToken, hashToken } from '../utils/tokens.js'
import { isDrawFinalized } from './assignment-service.js'
import { findEventById, findEventByJoinCode } from './event-service.js'

/**
 * Participant business logic.
 *
 * Every participant belongs to one event and joins it with the event's
 * join code. Expects input already validated by
 * utils/participant-validation.js and talks to storage only through the
 * repository index.
 */

const emailTaken = () =>
  conflict('EMAIL_ALREADY_REGISTERED', 'A participant with this email address is already registered for this event')

const eventNotFound = () =>
  notFound('No gift exchange matches this event code', 'EVENT_NOT_FOUND')

/** Strips server-only fields (the token hash) before data leaves the service. */
export function toPublicParticipant(record) {
  const { tokenHash, ...publicFields } = record
  return publicFields
}

/**
 * Registers a participant in the event identified by `eventCode` and issues
 * their personal access token. The plain token is returned exactly once and
 * never stored.
 */
export async function registerParticipant({ eventCode, ...data }) {
  const event = await findEventByJoinCode(eventCode)
  if (!event) throw eventNotFound()

  // A finalized draw must stay complete: nobody may join until it is reset.
  if (await isDrawFinalized(event.id)) {
    throw conflict('REGISTRATION_CLOSED', 'Registration is closed because assignments have been finalized')
  }
  if (await participantRepository.findByEventAndEmail(event.id, data.email)) throw emailTaken()

  const accessToken = generateAccessToken()
  try {
    const record = await participantRepository.create({
      eventId: event.id,
      fullName: data.fullName,
      email: data.email,
      wishlist: data.wishlist,
      dislikes: data.dislikes,
      notes: data.notes,
      tokenHash: hashToken(accessToken)
    })
    return { participant: toPublicParticipant(record), accessToken, event }
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw emailTaken()
    throw error
  }
}

/** Resolves an access token to its participant record, or null. */
export async function findParticipantByAccessToken(token) {
  if (!token) return null
  return participantRepository.findByTokenHash(hashToken(token))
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
}
