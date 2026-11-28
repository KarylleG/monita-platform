import { defineEventHandler, getRouterParam } from 'h3'
import { participantRepository } from '../repositories/index.js'
import { notFound } from './errors.js'
import { requireParticipantAccount } from './participant-auth.js'

/**
 * Participant authorization for registration-scoped routes
 * (/api/participant/events/:registrationId/...).
 *
 * A participant may only read or change their OWN registrations. A
 * registration that exists but belongs to another account is answered
 * exactly like a missing one (404 REGISTRATION_NOT_FOUND), so ids cannot be
 * probed and nobody can reach another person's wishlist or recipient.
 */
export function ownsRegistration(record, accountId) {
  return Boolean(record && accountId && record.accountId === accountId)
}

export async function requireOwnedRegistration(event, paramName = 'registrationId') {
  const account = await requireParticipantAccount(event)
  const id = getRouterParam(event, paramName)
  const record = typeof id === 'string' && id ? await participantRepository.findById(id) : null
  if (!ownsRegistration(record, account.id)) throw notFound('Registration not found', 'REGISTRATION_NOT_FOUND')
  return record
}

/** Wraps a handler: (event, { registration, account }) for the caller's own registration. */
export function defineOwnedRegistrationHandler(handler) {
  return defineEventHandler(async (event) => {
    const registration = await requireOwnedRegistration(event)
    return handler(event, { registration, account: event.context.participantAccount })
  })
}
