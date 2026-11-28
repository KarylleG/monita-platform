import { createError } from 'h3'

/**
 * Consistent HTTP error factories used by services and API handlers.
 *
 * Every error carries a stable machine-readable `code` in `data.code`, so
 * clients can branch on it without parsing human-readable messages.
 */
function httpError(statusCode, code, message, details) {
  const data = { code }
  if (details !== undefined) data.details = details
  return createError({ statusCode, statusMessage: message, message, data })
}

export const badRequest = (message = 'Bad request', details) =>
  httpError(400, 'BAD_REQUEST', message, details)

export const validationError = (details) =>
  httpError(400, 'VALIDATION_ERROR', 'Validation failed', details)

export const unauthorized = (message = 'Authentication required') =>
  httpError(401, 'UNAUTHORIZED', message)

// Deliberately identical for unknown emails and wrong passwords or codes.
export const invalidCredentials = (message) =>
  httpError(401, 'INVALID_CREDENTIALS', message || 'Email or password is incorrect')

export const forbidden =(message = 'You are not allowed to perform this action') =>
  httpError(403, 'FORBIDDEN', message)

export const notFound = (message = 'Resource not found', code = 'NOT_FOUND') =>
  httpError(404, code, message)

export const conflict = (code, message, details) =>
  httpError(409, code, message, details)

export const unprocessable = (code, message, details) =>
  httpError(422, code, message, details)

export const payloadTooLarge = (message = 'Request body is too large') =>
  httpError(413, 'PAYLOAD_TOO_LARGE', message)

export const unsupportedMediaType = (message = 'Unsupported media type') =>
  httpError(415, 'UNSUPPORTED_MEDIA_TYPE', message)

export const tooManyRequests = (message, details) =>
  httpError(429, 'TOO_MANY_REQUESTS', message || 'Too many attempts. Please try again later.', details)

export const serviceUnavailable =(message = 'Service unavailable') =>
  httpError(503, 'SERVICE_UNAVAILABLE', message)
