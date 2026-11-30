import type { NitroFetchOptions } from 'nitropack'
import type {
  AccountLoginInput,
  AccountRegistrationInput,
  ApiErrorBody,
  AssignmentResetResult,
  EventCreateInput,
  EventListResponse,
  EventPreviewResponse,
  EventResponse,
  EventUpdateInput,
  GiverAssignment,
  JoinEventInput,
  OrganizerAssignments,
  OrganizerRegistrationResponse,
  OrganizerSessionResponse,
  ParticipantListResponse,
  ParticipantRegistrationResponse,
  ParticipantResponse,
  ParticipantSessionResponse,
  ProfileResponse,
  ProfileUpdateInput,
  RegistrationListResponse,
  RegistrationResponse,
  RegistrationUpdateInput
} from '~~/shared/types/api'

/**
 * Thin client for the Monita REST API (server/api).
 *
 * Every failure is normalised into an ApiError carrying the HTTP status, the
 * backend's stable `data.code`, a human-friendly message and any per-field
 * validation `details`, so pages never have to parse raw fetch errors.
 */

export interface ApiErrorInit {
  status?: number
  code?: string
  message: string
  details?: unknown
}

export class ApiError extends Error {
  /** HTTP status, or 0 when the server could not be reached. */
  readonly status: number
  /** The backend's `data.code`, or NETWORK_ERROR / UNKNOWN_ERROR. */
  readonly code: string
  /** Per-field messages for VALIDATION_ERROR, other structured details, or null. */
  readonly details: unknown

  constructor({ status = 0, code = 'NETWORK_ERROR', message, details = null }: ApiErrorInit) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }

  get isNetworkError(): boolean {
    return this.status === 0
  }
}

const FRIENDLY_STATUS_MESSAGES: Readonly<Record<number, string>> = {
  401: 'Please sign in to continue.',
  403: 'You are not allowed to do that.',
  404: 'We could not find what you were looking for.',
  413: 'That message is too long to send.',
  429: 'Too many attempts. Please wait a moment and try again.',
  500: 'Something went wrong on our side. Please try again shortly.',
  503: 'The service is temporarily unavailable.'
}

/** The parts of an ofetch / H3 error this module reads. */
interface FetchFailure {
  statusCode?: number
  data?: Partial<ApiErrorBody>
  response?: { status?: number, _data?: Partial<ApiErrorBody> }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error

  const failure = (error ?? {}) as FetchFailure
  const status = failure.response?.status ?? failure.statusCode ?? 0
  if (!status) {
    return new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'We could not reach the server. Check your connection and try again.'
    })
  }

  const body = failure.data ?? failure.response?._data
  const apiMessage = typeof body?.message === 'string' ? body.message : ''
  // Generic 5xx messages from the backend are not useful to show verbatim.
  const message = status >= 500 && status !== 503
    ? FRIENDLY_STATUS_MESSAGES[500]!
    : apiMessage || FRIENDLY_STATUS_MESSAGES[status] || 'The request could not be completed.'

  return new ApiError({
    status,
    code: body?.data?.code ?? 'UNKNOWN_ERROR',
    message,
    details: body?.data?.details ?? null
  })
}

type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE'

export interface ApiRequestOptions {
  method?: HttpMethod
  body?: Record<string, unknown> | object
  headers?: Record<string, string>
  /** Bearer token, for clients that do not use the session cookies. */
  token?: string
}

/**
 * Low-level request helper.
 * @param path     API path such as '/api/participant/events'.
 * @param options  Method, JSON body, extra headers and an optional bearer `token`.
 */
export async function apiRequest<T>(path: string, { token, headers, ...options }: ApiRequestOptions = {}): Promise<T> {
  const fetchOptions: NitroFetchOptions<string> = {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    // Never let the browser cache private participant or organizer data.
    cache: 'no-store'
  }
  try {
    return await $fetch<T, string>(path, fetchOptions)
  } catch (error) {
    throw toApiError(error)
  }
}

/** Endpoints grouped by audience. Paths mirror server/api exactly. */
export function useApi() {
  return {
    // Participant accounts. Like organizers, the session lives in an HttpOnly
    // cookie the browser sends automatically; no token is handled in JavaScript.
    participantAuth: {
      register: (payload: AccountRegistrationInput) =>
        apiRequest<ParticipantRegistrationResponse>('/api/auth/participant/register', { method: 'POST', body: payload }),
      login: (payload: AccountLoginInput) =>
        apiRequest<ParticipantSessionResponse>('/api/auth/participant/login', { method: 'POST', body: payload }),
      logout: () => apiRequest<null>('/api/auth/participant/logout', { method: 'POST' }),
      session: () => apiRequest<ParticipantSessionResponse>('/api/auth/participant/session')
    },
    // The signed-in participant's own gift exchanges (one registration per event).
    participant: {
      profile: () => apiRequest<ProfileResponse>('/api/participant/profile'),
      updateProfile: (changes: ProfileUpdateInput) =>
        apiRequest<ProfileResponse>('/api/participant/profile', { method: 'PATCH', body: changes }),
      registrations: () => apiRequest<RegistrationListResponse>('/api/participant/events'),
      join: (payload: JoinEventInput) =>
        apiRequest<RegistrationResponse>('/api/participant/events', { method: 'POST', body: payload }),
      registration: (id: string) => apiRequest<RegistrationResponse>(registrationPath(id)),
      update: (id: string, changes: RegistrationUpdateInput) =>
        apiRequest<RegistrationResponse>(registrationPath(id), { method: 'PATCH', body: changes }),
      withdraw: (id: string) => apiRequest<null>(registrationPath(id), { method: 'DELETE' }),
      assignment: (id: string) => apiRequest<GiverAssignment>(registrationPath(id, '/assignment'))
    },
    // Public preview of an event by its join code.
    events: {
      byCode: (code: string) => apiRequest<EventPreviewResponse>(`/api/events/${encodeURIComponent(code)}`)
    },
    // Organizer accounts. The session lives in an HttpOnly cookie that the
    // browser sends automatically; no token is ever handled in JavaScript.
    organizerAuth: {
      register: (payload: AccountRegistrationInput) =>
        apiRequest<OrganizerRegistrationResponse>('/api/auth/organizer/register', { method: 'POST', body: payload }),
      login: (payload: AccountLoginInput) =>
        apiRequest<OrganizerSessionResponse>('/api/auth/organizer/login', { method: 'POST', body: payload }),
      logout: () => apiRequest<null>('/api/auth/organizer/logout', { method: 'POST' }),
      session: () => apiRequest<OrganizerSessionResponse>('/api/auth/organizer/session')
    },
    organizer: {
      events: () => apiRequest<EventListResponse>('/api/organizer/events'),
      createEvent: (payload: EventCreateInput) =>
        apiRequest<EventResponse>('/api/organizer/events', { method: 'POST', body: payload }),
      event: (eventId: string) => apiRequest<EventResponse>(eventPath(eventId)),
      updateEvent: (eventId: string, changes: EventUpdateInput) =>
        apiRequest<EventResponse>(eventPath(eventId), { method: 'PATCH', body: changes }),
      deleteEvent: (eventId: string) => apiRequest<null>(eventPath(eventId), { method: 'DELETE' }),
      participants: (eventId: string) => apiRequest<ParticipantListResponse>(eventPath(eventId, '/participants')),
      participant: (eventId: string, id: string) =>
        apiRequest<ParticipantResponse>(eventPath(eventId, `/participants/${encodeURIComponent(id)}`)),
      assignments: (eventId: string) => apiRequest<OrganizerAssignments>(eventPath(eventId, '/assignments')),
      generate: (eventId: string) => apiRequest<OrganizerAssignments>(eventPath(eventId, '/assignments'), { method: 'POST' }),
      reset: (eventId: string) => apiRequest<AssignmentResetResult>(eventPath(eventId, '/assignments'), { method: 'DELETE' })
    }
  }
}

export type MonitaApi = ReturnType<typeof useApi>

function registrationPath(registrationId: string, suffix = ''): string {
  return `/api/participant/events/${encodeURIComponent(registrationId)}${suffix}`
}

function eventPath(eventId: string, suffix = ''): string {
  return `/api/organizer/events/${encodeURIComponent(eventId)}${suffix}`
}
