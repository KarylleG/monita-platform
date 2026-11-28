import type { EventSummary, OrganizerEvent, PublicEventPreview } from '../../shared/types/api.ts'
import type { EventDetailsChanges, EventRecord } from '../repositories/contracts.ts'
import {
  assignmentRepository,
  eventRepository,
  participantRepository,
  UniqueConstraintError
} from '../repositories/index.ts'
import { generateEventCode, normalizeEventCode } from '../utils/event-codes.ts'
import type { EventCreation } from '../utils/event-validation.ts'

/**
 * Gift exchange events.
 *
 * Every event belongs to the organizer who created it (`organizerId`).
 * This service does not check ownership itself: organizer routes resolve
 * the event through utils/event-access.ts, which refuses events owned by
 * someone else, before calling in here.
 *
 * Participants join an event with its access code (`joinCode`), a memorable
 * WORD-4DIGITS code generated here when the event is created
 * (utils/event-codes.ts). The code never changes afterwards, not even when
 * the organizer renames the event.
 */
const MAX_CODE_ATTEMPTS = 25

/** The draw minimum every summary reports. */
export interface DrawRequirement {
  minimumRequired: number
}

/** The event as its owner sees it (the owner id is implied). */
export function toOrganizerEvent(record: EventRecord): OrganizerEvent {
  const { organizerId: _organizerId, ...fields } = record
  return fields
}

/**
 * Draws codes until one is not used by any existing event. The repository
 * still enforces uniqueness on save, which covers two events being created
 * at the same moment with the same fresh code.
 */
async function generateUnusedEventCode(): Promise<string> {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    const code = generateEventCode()
    if (!(await eventRepository.findByJoinCode(code))) return code
  }
  throw new Error('Could not generate an unused event code')
}

/** Creates an event owned by `organizerId` with a fresh access code. */
export async function createEvent(
  organizerId: string,
  { name, description = '', exchangeDate = '' }: Pick<EventCreation, 'name'> & Partial<EventCreation>
): Promise<OrganizerEvent> {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt++) {
    try {
      const record = await eventRepository.create({
        organizerId,
        name,
        description,
        exchangeDate,
        joinCode: await generateUnusedEventCode()
      })
      return toOrganizerEvent(record)
    } catch (error) {
      if (!(error instanceof UniqueConstraintError)) throw error
      // Another event took this code between the check and the save: draw again.
    }
  }
  throw new Error('Could not save the event with a unique code')
}

export async function findEventById(id: unknown): Promise<EventRecord | null> {
  return typeof id === 'string' && id ? eventRepository.findById(id) : null
}

/** Looks up an event by what a participant typed (any case, spacing or separator). */
export async function findEventByJoinCode(raw: unknown): Promise<EventRecord | null> {
  const code = normalizeEventCode(raw)
  return code ? eventRepository.findByJoinCode(code) : null
}

/**
 * Changes an event's display details. The access code, owner and id are
 * never touched, so participants, their access keys and the draw keep
 * pointing at the same event.
 */
export async function updateEventDetails(eventId: string, changes: EventDetailsChanges): Promise<EventRecord | null> {
  return eventRepository.update(eventId, changes)
}

/** Event plus live registration and draw figures for the organizer. */
export async function getEventSummary(record: EventRecord, { minimumRequired }: DrawRequirement): Promise<EventSummary> {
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
export async function listOrganizerEvents(organizerId: string, { minimumRequired }: DrawRequirement): Promise<EventSummary[]> {
  const records = await eventRepository.findByOrganizerId(organizerId)
  return Promise.all(records.map((record) => getEventSummary(record, { minimumRequired })))
}

/**
 * What anyone holding the join code may see: enough to recognise the
 * event, nothing about the organizer or other participants.
 */
export async function getPublicEventPreview(record: EventRecord): Promise<PublicEventPreview> {
  const status = await assignmentRepository.getStatus(record.id)
  return {
    name: record.name,
    description: record.description,
    exchangeDate: record.exchangeDate,
    registrationOpen: !status.finalized
  }
}

/** Deletes an event together with its participants and draw. */
export async function deleteEvent(eventId: string): Promise<boolean> {
  await assignmentRepository.clear(eventId)
  await participantRepository.deleteByEventId(eventId)
  return eventRepository.delete(eventId)
}
