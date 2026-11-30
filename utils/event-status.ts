import type { EventSummary, RegistrationClosedReason } from '~~/shared/types/api'
import { formatEventDate } from './organizer-paths'

/**
 * Wording for an event's registration state, shared by the organizer and
 * participant pages. The server decides whether registration is open
 * (names drawn, closed by the organizer, or past the deadline); these only
 * describe it.
 */

const PARTICIPANT_TITLES: Record<RegistrationClosedReason, string> = {
  'names-drawn': 'Names have already been drawn',
  'closed-by-organizer': 'The organizer closed registration',
  'deadline-passed': 'The registration deadline has passed'
}

/** Heading for a participant who can no longer join. */
export function closedRegistrationTitle(reason: RegistrationClosedReason | null): string {
  return reason ? PARTICIPANT_TITLES[reason] : 'Registration is closed'
}

/** Explanation for a participant who can no longer join `eventName`. */
export function closedRegistrationMessage(reason: RegistrationClosedReason | null, eventName: string): string {
  switch (reason) {
    case 'names-drawn':
      return `The organizer has already drawn names for ${eventName}. Please ask them if you would still like to join.`
    case 'deadline-passed':
      return `The last day to join ${eventName} has passed. Please ask the organizer if you would still like to join.`
    default:
      return `The organizer is not accepting new participants for ${eventName} right now. Please ask them if you would still like to join.`
  }
}

/** One-line registration status for the organizer's overview. */
export function organizerRegistrationDetail(event: Pick<EventSummary, 'registrationOpen' | 'registrationClosedReason' | 'registrationDeadline'>): string {
  if (event.registrationOpen) {
    return event.registrationDeadline
      ? `Open until ${formatEventDate(event.registrationDeadline)}`
      : 'New participants can join'
  }
  switch (event.registrationClosedReason) {
    case 'names-drawn':
      return 'Closed while names are drawn'
    case 'deadline-passed':
      return 'The registration deadline has passed'
    default:
      return 'You closed registration'
  }
}
