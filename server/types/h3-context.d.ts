import type {
  OrganizerSessionInfo,
  ParticipantSessionInfo,
  PublicOrganizer,
  PublicParticipantAccount
} from '../../shared/types/api.ts'
import type { EventRecord } from '../repositories/contracts.ts'

/**
 * What the authentication helpers put on `event.context` for later
 * handlers (see utils/organizer-auth.ts, utils/participant-auth.ts and
 * utils/event-access.ts). Each is set only after the matching check passed.
 */
declare module 'h3' {
  interface H3EventContext {
    organizer?: PublicOrganizer
    organizerSession?: OrganizerSessionInfo
    participantAccount?: PublicParticipantAccount
    participantSession?: ParticipantSessionInfo
    /** The event behind `:eventId`, owned by the signed-in organizer. */
    ownedEvent?: EventRecord
  }
}

export {}
