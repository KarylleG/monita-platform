import { defineEventHandler, getRouterParam } from 'h3'
import type { H3Event } from 'h3'
import type { PublicParticipantAccount } from '../../shared/types/api.ts'
import type { ParticipantRecord } from '../repositories/contracts.ts'
import { participantRepository } from '../repositories/index.ts'
import { notFound } from './errors.ts'
import { requireParticipantAccount } from './participant-auth.ts'

/**
 * Participant authorization for registration-scoped routes
 * (/api/participant/events/:registrationId/...).
 *
 * A participant may only read or change their OWN registrations. A
 * registration that exists but belongs to another account is answered
 * exactly like a missing one (404 REGISTRATION_NOT_FOUND), so ids cannot be
 * probed and nobody can reach another person's wishlist or recipient.
 */

/** What a registration-scoped handler receives besides the request. */
export interface OwnedRegistrationContext {
  registration: ParticipantRecord
  account: PublicParticipantAccount
}

export function ownsRegistration(
  record: Pick<ParticipantRecord, 'accountId'> | null | undefined,
  accountId: string | null | undefined
): record is ParticipantRecord {
  return Boolean(record && accountId && record.accountId === accountId)
}

export async function requireOwnedRegistration(event: H3Event, paramName = 'registrationId'): Promise<ParticipantRecord> {
  const account = await requireParticipantAccount(event)
  const id = getRouterParam(event, paramName)
  const record = typeof id === 'string' && id ? await participantRepository.findById(id) : null
  if (!ownsRegistration(record, account.id)) throw notFound('Registration not found', 'REGISTRATION_NOT_FOUND')
  return record
}

/** Wraps a handler: (event, { registration, account }) for the caller's own registration. */
export function defineOwnedRegistrationHandler<T>(
  handler: (event: H3Event, context: OwnedRegistrationContext) => T | Promise<T>
) {
  return defineEventHandler(async (event) => {
    const registration = await requireOwnedRegistration(event)
    const account = await requireParticipantAccount(event)
    return handler(event, { registration, account })
  })
}
