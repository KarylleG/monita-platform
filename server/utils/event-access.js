import { defineEventHandler, getRouterParam } from 'h3'
import { findEventById } from '../services/event-service.js'
import { getMinParticipants } from './config.js'
import { notFound } from './errors.js'
import { requireOrganizer } from './organizer-auth.js'

/**
 * Organizer authorization for event-scoped routes.
 *
 * Authentication (utils/organizer-auth.js) proves who the organizer is;
 * this module decides whether they may touch a given event. The rule is
 * simple: only the organizer who created an event may read or change it,
 * its participants, their wishlists or its secret draw.
 *
 * An event that exists but belongs to someone else is answered exactly like
 * an event that does not exist (404 EVENT_NOT_FOUND). That way the API never
 * confirms that a guessed id is real (no insecure direct object references).
 */

/** Pure ownership rule, kept separate so it is easy to test and reuse. */
export function isEventOwner(eventRecord, organizerId) {
  return Boolean(eventRecord && organizerId && eventRecord.organizerId === organizerId)
}

const eventNotFound = () => notFound('Event not found', 'EVENT_NOT_FOUND')

/**
 * Authenticates the organizer and loads the `:eventId` route parameter,
 * refusing events they do not own. Returns the event record.
 */
export async function requireOwnedEvent(event, paramName = 'eventId') {
  const organizer = await requireOrganizer(event)
  const record = await findEventById(getRouterParam(event, paramName))
  if (!isEventOwner(record, organizer.id)) throw eventNotFound()
  event.context.ownedEvent = record
  return record
}

/**
 * Wraps an event-scoped organizer handler. The handler receives the owned
 * event record and the configured draw minimum:
 *   defineOwnedEventHandler((event, { ownedEvent, minimumRequired }) => ...)
 */
export function defineOwnedEventHandler(handler) {
  return defineEventHandler(async (event) => {
    const ownedEvent = await requireOwnedEvent(event)
    return handler(event, { ownedEvent, minimumRequired: getMinParticipants() })
  })
}
