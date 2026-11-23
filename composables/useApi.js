/**
 * Thin client for the Monita REST API (server/api).
 *
 * Every failure is normalised into an ApiError carrying the HTTP status, the
 * backend's stable `data.code`, a human-friendly message and any per-field
 * validation `details`, so pages never have to parse raw fetch errors.
 */
export class ApiError extends Error {
  constructor({ status = 0, code = 'NETWORK_ERROR', message, details = null }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }

  get isNetworkError() {
    return this.status === 0
  }
}

const FRIENDLY_STATUS_MESSAGES = {
  401: 'Please sign in to continue.',
  403: 'You are not allowed to do that.',
  404: 'We could not find what you were looking for.',
  413: 'That message is too long to send.',
  429: 'Too many attempts. Please wait a moment and try again.',
  500: 'Something went wrong on our side. Please try again shortly.',
  503: 'The service is temporarily unavailable.'
}

export function toApiError(error) {
  if (error instanceof ApiError) return error

  const status = error?.response?.status ?? error?.statusCode ?? 0
  if (!status) {
    return new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: 'We could not reach the server. Check your connection and try again.'
    })
  }

  const body = error?.data ?? error?.response?._data
  const apiMessage = typeof body?.message === 'string' ? body.message : ''
  // Generic 5xx messages from the backend are not useful to show verbatim.
  const message = status >= 500 && status !== 503
    ? FRIENDLY_STATUS_MESSAGES[500]
    : apiMessage || FRIENDLY_STATUS_MESSAGES[status] || 'The request could not be completed.'

  return new ApiError({
    status,
    code: body?.data?.code ?? 'UNKNOWN_ERROR',
    message,
    details: body?.data?.details ?? null
  })
}

/**
 * Low-level request helper.
 * @param {string} path      API path such as '/api/participants/me'.
 * @param {object} [options] $fetch options plus `token` for a bearer token.
 */
export async function apiRequest(path, { token, headers, ...options } = {}) {
  try {
    return await $fetch(path, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers
      },
      // Never let the browser cache private participant or organizer data.
      cache: 'no-store'
    })
  } catch (error) {
    throw toApiError(error)
  }
}

/** Endpoints grouped by audience. Paths mirror server/api exactly. */
export function useApi() {
  return {
    participants: {
      register: (payload) => apiRequest('/api/participants', { method: 'POST', body: payload }),
      me: (token) => apiRequest('/api/participants/me', { token }),
      update: (token, id, changes) =>
        apiRequest(`/api/participants/${encodeURIComponent(id)}`, { method: 'PATCH', body: changes, token }),
      withdraw: (token, id) =>
        apiRequest(`/api/participants/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
      myAssignment: (token) => apiRequest('/api/participants/me/assignment', { token })
    },
    organizer: {
      count: (key) => apiRequest('/api/organizer/participants/count', { token: key }),
      participants: (key) => apiRequest('/api/organizer/participants', { token: key }),
      participant: (key, id) =>
        apiRequest(`/api/organizer/participants/${encodeURIComponent(id)}`, { token: key }),
      assignments: (key) => apiRequest('/api/organizer/assignments', { token: key }),
      generate: (key) => apiRequest('/api/organizer/assignments', { method: 'POST', token: key }),
      reset: (key) => apiRequest('/api/organizer/assignments', { method: 'DELETE', token: key })
    }
  }
}
