import { assignmentRepository, participantRepository, UniqueConstraintError } from '../repositories/index.js'
import { conflict, notFound } from '../utils/errors.js'
import { isDrawFinalized } from './assignment-service.js'
import { findEventById, findEventByJoinCode } from './event-service.js'

/**
 * Event registrations: a participant ACCOUNT taking part in one event.
 *
 * An account is global (participant-account-service.js); a registration is
 * per event and holds the wishlist, dislikes and notes for that event only.
 * The draw also works on registrations, so recipients are per event. One
 * account may join many events, but each event only once.
 *
 * Expects input already validated by utils/participant-validation.js and
 * talks to storage only through the repository index.
 */

const eventNotFound = () => notFound('No gift exchange matches this event code', 'EVENT_NOT_FOUND')

/** What an organizer sees about a registration (no account link). */
export function toPublicParticipant(record) {
  const { accountId, ...publicFields } = record
  return publicFields
}

/** Public, participant-safe facts about the event a registration belongs to. */
async function eventFacts(eventId) {
  const [event, status] = await Promise.all([findEventById(eventId), assignmentRepository.getStatus(eventId)])
  if (!event) return null
  return {
    name: event.name,
    description: event.description,
    exchangeDate: event.exchangeDate,
    registrationOpen: !status.finalized,
    namesDrawn: status.finalized,
    drawnAt: status.finalizedAt
  }
}

/** A participant's own view of one of their registrations, with its event. */
export async function getRegistrationView(record) {
  return { ...toPublicParticipant(record), event: await eventFacts(record.eventId) }
}

/**
 * Adds the signed-in account to the event behind `eventCode`.
 * @throws 404 EVENT_NOT_FOUND, 409 REGISTRATION_CLOSED, 409 ALREADY_JOINED
 *   (with details.registrationId pointing at the existing registration).
 */
export async function joinEvent(account, { eventCode, wishlist, dislikes, notes }) {
  const event = await findEventByJoinCode(eventCode)
  if (!event) throw eventNotFound()

  const existing = await participantRepository.findByEventAndAccount(event.id, account.id)
  const alreadyJoined = (registrationId) =>
    conflict('ALREADY_JOINED', 'You have already joined this gift exchange', { registrationId })
  if (existing) throw alreadyJoined(existing.id)

  // A finalized draw must stay complete: nobody may join until it is reset.
  if (await isDrawFinalized(event.id)) {
    throw conflict('REGISTRATION_CLOSED', 'Registration is closed because assignments have been finalized')
  }

  try {
    const record = await participantRepository.create({
      eventId: event.id,
      accountId: account.id,
      fullName: account.fullName,
      email: account.email,
      wishlist,
      dislikes,
      notes
    })
    return getRegistrationView(record)
  } catch (error) {
    if (!(error instanceof UniqueConstraintError)) throw error
    // The same account joined twice at the same moment.
    const winner = await participantRepository.findByEventAndAccount(event.id, account.id)
    throw alreadyJoined(winner?.id ?? null)
  }
}

/** Every gift exchange an account has joined, newest first, with event facts. */
export async function listAccountRegistrations(accountId) {
  const records = await participantRepository.findByAccountId(accountId)
  return Promise.all(records.map(getRegistrationView))
}

/** Updates the wishlist, dislikes or notes of one registration. */
export async function updateRegistration(record, changes) {
  const updated = await participantRepository.update(record.id, changes)
  if (!updated) throw notFound('Registration not found', 'REGISTRATION_NOT_FOUND')
  return getRegistrationView(updated)
}

/** Leaves an event. Not allowed once names are drawn (it would break the draw). */
export async function withdrawRegistration(record) {
  if (await isDrawFinalized(record.eventId)) {
    throw conflict('ASSIGNMENTS_FINALIZED', 'You cannot leave this exchange after names have been drawn')
  }
  const deleted = await participantRepository.delete(record.id)
  if (!deleted) throw notFound('Registration not found', 'REGISTRATION_NOT_FOUND')
}

/**
 * A participant of one specific event, for its organizer. A participant of
 * any other event is reported as not found.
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
