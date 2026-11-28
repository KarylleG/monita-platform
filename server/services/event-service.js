import { randomInt } from 'node:crypto'
import {
  assignmentRepository,
  eventRepository,
  participantRepository,
  UniqueConstraintError
} from '../repositories/index.js'

/**
 * Gift exchange events.
 *
 * Every event belongs to the organizer who created it (`organizerId`).
 * This service does not check ownership itself: organizer routes resolve
 * the event through utils/event-access.js, which refuses events owned by
 * someone else, before calling in here.
 *
 * Participants join an event with its join code: 10 characters from an
 * alphabet without look-alikes (no 0/O, 1/I/L), about 49 bits of
 * randomness, so codes cannot realistically be guessed.
 */
const JOIN_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const JOIN_CODE_LENGTH = 10
const JOIN_CODE_PATTERN = new RegExp(`^[${JOIN_CODE_ALPHABET}]{${JOIN_CODE_LENGTH}}$`)

function generateJoinCode() {
  let code = ''
  for (let i = 0; i < JOIN_CODE_LENGTH; i++) code += JOIN_CODE_ALPHABET[randomInt(JOIN_CODE_ALPHABET.length)]
  return code
}

/** Upper-cases and strips spaces/dashes; returns null when it cannot be a code. */
export function normalizeJoinCode(raw) {
  if (typeof raw !== 'string') return null
  const code = raw.replace(/[\s-]/g, '').toUpperCase()
  return JOIN_CODE_PATTERN.test(code) ? code : null
}

/** The event as its owner sees it (the owner id is implied). */
export function toOrganizerEvent(record) {
  const { organizerId, ...fields } = record
  return fields
}

/** Creates an event owned by `organizerId`. */
export async function createEvent(organizerId, { name, description = '', exchangeDate = '' }) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const record = await eventRepository.create({
        organizerId,
        name,
        description,
        exchangeDate,
        joinCode: generateJoinCode()
      })
      return toOrganizerEvent(record)
    } catch (error) {
      if (!(error instanceof UniqueConstraintError)) throw error
      // Join code collision: astronomically rare, just draw another one.
    }
  }
  throw new Error('Could not generate a unique join code')
}

export async function findEventById(id) {
  return typeof id === 'string' && id ? eventRepository.findById(id) : null
}

export async function findEventByJoinCode(raw) {
  const code = normalizeJoinCode(raw)
  return code ? eventRepository.findByJoinCode(code) : null
}

/** Event plus live registration and draw figures for the organizer. */
export async function getEventSummary(record, { minimumRequired }) {
  const [participantCount, status] = await Promise.all([
    participantRepository.countByEventId(record.id),
    assignmentRepository.getStatus(record.id)
  ])
  return {
    ...toOrganizerEvent(record),
    participantCount,
    minimumRequired,
    assignmentsFinalized: status.finalized,
    finalizedAt: status.finalizedAt,
    assignmentCount: status.assignmentCount,
    canGenerate: !status.finalized && participantCount >= minimumRequired
  }
}

/** Every event the organizer owns, newest first, with summaries. */
export async function listOrganizerEvents(organizerId, { minimumRequired }) {
  const records = await eventRepository.findByOrganizerId(organizerId)
  return Promise.all(records.map((record) => getEventSummary(record, { minimumRequired })))
}

/**
 * What anyone holding the join code may see: enough to recognise the
 * event, nothing about the organizer or other participants.
 */
export async function getPublicEventPreview(record) {
  const status = await assignmentRepository.getStatus(record.id)
  return {
    name: record.name,
    description: record.description,
    exchangeDate: record.exchangeDate,
    registrationOpen: !status.finalized
  }
}

/** Deletes an event together with its participants and draw. */
export async function deleteEvent(eventId) {
  await assignmentRepository.clear(eventId)
  await participantRepository.deleteByEventId(eventId)
  return eventRepository.delete(eventId)
}
