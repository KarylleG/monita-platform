/**
 * The Monita REST API contract, shared by the server (services and routes
 * in server/) and the browser client (composables/useApi.ts).
 *
 * These describe exactly what crosses the wire: public shapes only. Server
 * records add private fields on top (password hashes, owner ids, account
 * links) in server/repositories/contracts.ts and never leave the server.
 *
 * Type-only module: no runtime code, so Node can load it when the unit
 * tests import server code.
 */

/** ISO 8601 timestamp in UTC, e.g. "2026-12-01T09:00:00.000Z". */
export type IsoDateTime = string

/** Calendar date 'YYYY-MM-DD', or '' when not set. */
export type CalendarDate = string

// ----- Accounts and sessions ------------------------------------------------

/** An account as the API returns it (organizer and participant accounts share this shape). */
export interface PublicAccount {
  id: string
  fullName: string
  /** Lower-cased. */
  email: string
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

export type PublicOrganizer = PublicAccount
export type PublicParticipantAccount = PublicAccount

/** What the API reveals about an organizer session (never its id or token). */
export interface OrganizerSessionInfo {
  createdAt: IsoDateTime
  expiresAt: IsoDateTime
}

/** What the API reveals about a participant session. */
export interface ParticipantSessionInfo extends OrganizerSessionInfo {
  /** True for "keep me signed in" sessions. */
  persistent: boolean
}

export interface StorageInfo {
  /** False while the server uses the temporary in-memory adapters. */
  persistent: boolean
  /** 'mongodb' when data is stored in MongoDB. */
  adapter?: 'memory' | 'mongodb'
}

// ----- Events ---------------------------------------------------------------

/** Whether the organizer currently lets people join (independent of the draw and deadline). */
export type RegistrationStatus = 'open' | 'closed'

/** Why joining is not possible right now. */
export type RegistrationClosedReason = 'names-drawn' | 'closed-by-organizer' | 'deadline-passed'

/** An event as its owner sees it (the owner id is implied). */
export interface OrganizerEvent {
  id: string
  name: string
  description: string
  exchangeDate: CalendarDate
  /** Free-text spending guide, e.g. "₱500" or "Up to $25"; '' when not set. */
  giftBudget: string
  /** Last day to join ('YYYY-MM-DD', inclusive, UTC) or '' for no deadline. */
  registrationDeadline: CalendarDate
  registrationStatus: RegistrationStatus
  /** WORD-4DIGITS access code participants use to join, e.g. MERRY-4821. Never changes. */
  joinCode: string
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

/** The draw state of one event. */
export interface DrawStatus {
  finalized: boolean
  finalizedAt: IsoDateTime | null
  assignmentCount: number
}

/** An event plus live registration and draw figures, for its organizer. */
export interface EventSummary extends OrganizerEvent {
  participantCount: number
  minimumRequired: number
  assignmentsFinalized: boolean
  finalizedAt: IsoDateTime | null
  assignmentCount: number
  canGenerate: boolean
  /** Whether participants can join right now, and why not. */
  registrationOpen: boolean
  registrationClosedReason: RegistrationClosedReason | null
}

/** What anyone holding the join code may see. */
export interface PublicEventPreview {
  name: string
  description: string
  exchangeDate: CalendarDate
  giftBudget: string
  registrationDeadline: CalendarDate
  registrationOpen: boolean
  registrationClosedReason: RegistrationClosedReason | null
}

// ----- Registrations (a participant account in one event) -------------------

/** The per-event gift preferences a participant shares. */
export interface PreferenceFields {
  wishlist: string
  dislikes: string
  notes: string
}

/** A registration as the organizer sees it (no account link). */
export interface EventParticipant extends PreferenceFields {
  id: string
  eventId: string
  /** Copied from the account when joining. */
  fullName: string
  /** Copied from the account when joining; shown to the organizer only. */
  email: string
  createdAt: IsoDateTime
  updatedAt: IsoDateTime
}

/** Participant-safe facts about the event a registration belongs to. */
export interface RegistrationEventFacts extends PublicEventPreview {
  namesDrawn: boolean
  drawnAt: IsoDateTime | null
}

/** A participant's own view of one of their registrations. */
export interface RegistrationView extends EventParticipant {
  /** Null only if the event disappeared underneath the registration. */
  event: RegistrationEventFacts | null
}

// ----- Assignments (the draw) -----------------------------------------------

export interface ParticipantSummary {
  id: string
  fullName: string
  email: string
}

export interface AssignmentPair {
  giver: ParticipantSummary | null
  receiver: ParticipantSummary | null
}

/** The event's full draw, for its organizer. */
export interface OrganizerAssignments extends DrawStatus {
  assignments: AssignmentPair[]
}

export interface AssignmentResetResult {
  reset: true
  removedAssignments: number
}

/** The recipient a participant gives to: preferences, never their email. */
export interface AssignedRecipient extends PreferenceFields {
  id: string
  fullName: string
}

/** The one assignment visible to a participant. */
export interface GiverAssignment {
  finalizedAt: IsoDateTime | null
  recipient: AssignedRecipient
}

// ----- Request bodies -------------------------------------------------------

export interface AccountRegistrationInput {
  fullName: string
  email: string
  password: string
  confirmPassword: string
}

export interface AccountLoginInput {
  email: string
  password: string
  /** Participants only: "keep me signed in". */
  remember?: boolean
}

export interface EventCreateInput {
  name: string
  description?: string
  exchangeDate?: CalendarDate
  giftBudget?: string
  registrationDeadline?: CalendarDate
}

export interface EventUpdateInput extends Partial<EventCreateInput> {
  registrationStatus?: RegistrationStatus
}

/** A participant's own account details that they may change. */
export interface ProfileUpdateInput {
  fullName: string
}

export interface JoinEventInput extends Partial<PreferenceFields> {
  eventCode: string
}

export type RegistrationUpdateInput = Partial<PreferenceFields>

// ----- Responses ------------------------------------------------------------

export interface OrganizerSessionResponse {
  organizer: PublicOrganizer
  session: OrganizerSessionInfo
}

export interface OrganizerRegistrationResponse extends OrganizerSessionResponse {
  storage: StorageInfo
}

export interface ParticipantSessionResponse {
  account: PublicParticipantAccount
  session: ParticipantSessionInfo
}

export interface ParticipantRegistrationResponse extends ParticipantSessionResponse {
  storage: StorageInfo
}

export interface ProfileResponse {
  account: PublicParticipantAccount
}

export interface EventPreviewResponse {
  event: PublicEventPreview
}

export interface EventResponse {
  event: EventSummary
}

export interface EventListResponse {
  count: number
  events: EventSummary[]
}

export interface ParticipantResponse {
  participant: EventParticipant
}

export interface ParticipantListResponse {
  count: number
  participants: EventParticipant[]
}

export interface RegistrationResponse {
  registration: RegistrationView
}

export interface RegistrationListResponse {
  count: number
  registrations: RegistrationView[]
}

export interface HealthResponse {
  status: 'ok'
  timestamp: IsoDateTime
  /** Which storage the server uses (never any connection details). */
  storage: StorageInfo
}

/** Error codes the API puts in `data.code`. */
export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'INVALID_CREDENTIALS'
  | 'ACCOUNT_DISABLED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'EVENT_NOT_FOUND'
  | 'REGISTRATION_NOT_FOUND'
  | 'EMAIL_ALREADY_REGISTERED'
  | 'ALREADY_JOINED'
  | 'REGISTRATION_CLOSED'
  | 'ASSIGNMENTS_FINALIZED'
  | 'ASSIGNMENTS_ALREADY_FINALIZED'
  | 'ASSIGNMENTS_NOT_GENERATED'
  | 'ASSIGNMENT_GENERATION_IN_PROGRESS'
  | 'INSUFFICIENT_PARTICIPANTS'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'TOO_MANY_REQUESTS'
  | 'SERVICE_UNAVAILABLE'

/** Per-field validation messages in a VALIDATION_ERROR's `details`. */
export type FieldErrors = Record<string, string>

/** The JSON body of every API error (see server/error-handler.ts). */
export interface ApiErrorBody {
  error: true
  statusCode: number
  message: string
  data?: {
    code: ApiErrorCode | (string & {})
    details?: unknown
  }
}
