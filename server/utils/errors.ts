import { createError, isError } from 'h3'
import type { H3Error } from 'h3'
import type { ApiErrorCode } from '../../shared/types/api.ts'

/**
 * Consistent HTTP error factories used by services and API handlers.
 *
 * Every error carries a stable machine-readable `code` in `data.code`, so
 * clients can branch on it without parsing human-readable messages.
 */

/** The `data` every API error carries. */
export interface ApiErrorData {
  code: ApiErrorCode
  details?: unknown
}

export type ApiHttpError = H3Error<ApiErrorData>

function httpError(statusCode: number, code: ApiErrorCode, message: string, details?: unknown): ApiHttpError {
  const data: ApiErrorData = { code }
  if (details !== undefined) data.details = details
  return createError<ApiErrorData>({ statusCode, statusMessage: message, message, data })
}

/** True when `error` is an HTTP error carrying the given `data.code`. */
export function hasErrorCode(error: unknown, code: ApiErrorCode): boolean {
  return isError(error) && (error.data as Partial<ApiErrorData> | undefined)?.code === code
}

export const badRequest =(message = 'Bad request', details?: unknown) =>
  httpError(400, 'BAD_REQUEST', message, details)

export const validationError = (details: unknown) =>
  httpError(400, 'VALIDATION_ERROR', 'Validation failed', details)

export const unauthorized = (message = 'Authentication required') =>
  httpError(401, 'UNAUTHORIZED', message)

// Deliberately identical for unknown emails and wrong passwords or codes.
export const invalidCredentials = (message?: string) =>
  httpError(401, 'INVALID_CREDENTIALS', message || 'Email or password is incorrect')

export const forbidden = (message = 'You are not allowed to perform this action') =>
  httpError(403, 'FORBIDDEN', message)

// Only ever sent after the correct password, so it reveals nothing to guessers.
export const accountDisabled = (message = 'This account has been disabled. Please contact the organizer.') =>
  httpError(403, 'ACCOUNT_DISABLED', message)

export const notFound = (message = 'Resource not found', code: ApiErrorCode = 'NOT_FOUND') =>
  httpError(404, code, message)

export const conflict = (code: ApiErrorCode, message: string, details?: unknown) =>
  httpError(409, code, message, details)

export const unprocessable = (code: ApiErrorCode, message: string, details?: unknown) =>
  httpError(422, code, message, details)

export const payloadTooLarge = (message = 'Request body is too large') =>
  httpError(413, 'PAYLOAD_TOO_LARGE', message)

export const unsupportedMediaType = (message = 'Unsupported media type') =>
  httpError(415, 'UNSUPPORTED_MEDIA_TYPE', message)

export const tooManyRequests = (message?: string, details?: unknown) =>
  httpError(429, 'TOO_MANY_REQUESTS', message || 'Too many attempts. Please try again later.', details)

export const serviceUnavailable = (message = 'Service unavailable') =>
  httpError(503, 'SERVICE_UNAVAILABLE', message)
