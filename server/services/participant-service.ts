import type {
  EventParticipant,
  PublicParticipantAccount,
  RegistrationEventFacts,
  RegistrationView
} from '../../shared/types/api.ts'
import type { ParticipantRecord, RegistrationChanges } from '../repositories/contracts.ts'
import { assignmentRepository, participantRepository, UniqueConstraintError } from '../repositories/index.ts'
import { conflict, notFound } from '../utils/errors.ts'
import type { JoinEventData } from '../utils/participant-validation.ts'
import { isDrawFinalized } from './assignment-service.ts'
import type { RegistrationClosedReason } from '../../shared/types/api.ts'
import { findEventById, findEventByJoinCode, registrationState } from './event-service.ts'

/**
 * Event registrations: a participant ACCOUNT taking part in one event.
 *
 * An account is global (participant-account-service.ts); a registration is
 * per event and holds the wishlist, dislikes and notes for that event only.
 * The draw also works on registrations, so recipients are per event. One
 * account may join many events, but each event only once.
 *
 * Expects input already validated by utils/participant-validation.ts and
 * talks to storage only through the repository index.
 */

const eventNotFound = () => notFound('No gift exchange matches this event code', 'EVENT_NOT_FOUND')

const CLOSED_MESSAGES: Record<RegistrationClosedReason, string> = {
  'names-drawn': 'Registration is closed because assignments have been finalized',
  'closed-by-organizer': 'The organizer has closed registration for this gift exchange',
  'deadline-passed': 'The registration deadline for this gift exchange has passed'
}

/** What an organizer sees about a registration (no account link). */
export function toPublicParticipant(record: ParticipantRecord): EventParticipant {
  const { accountId: _accountId, ...publicFields } = record
  return publicFields
}

/** Public, participant-safe facts about the event a registration belongs to. */
async function eventFacts(eventId: string): Promise<RegistrationEventFacts | null> {
  const [event, status] = await Promise.all([findEventById(eventId), assignmentRepository.getStatus(eventId)])
  if (!event) return null
  return {
    name: event.name,
    description: event.description,
    exchangeDate: event.exchangeDate,
    giftBudget: event.giftBudget,
    registrationDeadline: event.registrationDeadline,
    ...registrationState(event, status),
    namesDrawn: status.finalized,
    drawnAt: status.finalizedAt
  }
}

/** A participant's own view of one of their registrations, with its event. */
export async function getRegistrationView(record: ParticipantRecord): Promise<RegistrationView> {
  return { ...toPublicParticipant(record), event: await eventFacts(record.eventId) }
}

/**
 * Adds the signed-in account to the event behind `eventCode`.
 * @throws 404 EVENT_NOT_FOUND, 409 REGISTRATION_CLOSED, 409 ALREADY_JOINED
 *   (with details.registrationId pointing at the existing registration).
 */
export async function joinEvent(
  account: PublicParticipantAccount,
  { eventCode, wishlist, dislikes, notes }: JoinEventData
): Promise<RegistrationView> {
  const event = await findEventByJoinCode(eventCode)
  if (!event) throw eventNotFound()

  const existing = await participantRepository.findByEventAndAccount(event.id, account.id)
  const alreadyJoined = (registrationId: string | null) =>
    conflict('ALREADY_JOINED', 'You have already joined this gift exchange', { registrationId })
  if (existing) throw alreadyJoined(existing.id)

  // A finalized draw must stay complete (nobody may join until it is reset);
  // organizers can also close registration or set a deadline.
  const { registrationOpen, registrationClosedReason } = registrationState(event, await assignmentRepository.getStatus(event.id))
  if (!registrationOpen && registrationClosedReason) {
    throw conflict('REGISTRATION_CLOSED', CLOSED_MESSAGES[registrationClosedReason], { reason: registrationClosedReason })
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
export async function listAccountRegistrations(accountId: string): Promise<RegistrationView[]> {
  const records = await participantRepository.findByAccountId(accountId)
  return Promise.all(records.map(getRegistrationView))
}

/** Updates the wishlist, dislikes or notes of one registration. */
export async function updateRegistration(record: ParticipantRecord, changes: RegistrationChanges): Promise<RegistrationView> {
  const updated = await participantRepository.update(record.id, changes)
  if (!updated) throw notFound('Registration not found', 'REGISTRATION_NOT_FOUND')
  return getRegistrationView(updated)
}

/** Leaves an event. Not allowed once names are drawn (it would break the draw). */
export async function withdrawRegistration(record: ParticipantRecord): Promise<void> {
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
export async function getEventParticipant(eventId: string, participantId: unknown): Promise<EventParticipant> {
  const record = typeof participantId === 'string' && participantId
    ? await participantRepository.findById(participantId)
    : null
  if (!record || record.eventId !== eventId) throw notFound('Participant not found')
  return toPublicParticipant(record)
}

export async function listEventParticipants(eventId: string): Promise<EventParticipant[]> {
  const records = await participantRepository.findByEventId(eventId)
  return records.map(toPublicParticipant)
}
