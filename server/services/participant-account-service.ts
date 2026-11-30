import type { PublicParticipantAccount } from '../../shared/types/api.ts'
import type { ParticipantAccountRecord } from '../repositories/contracts.ts'
import { participantAccountRepository, participantRepository, UniqueConstraintError } from '../repositories/index.ts'
import type { AccountRegistration } from '../utils/account-validation.ts'
import { accountDisabled, conflict, notFound } from '../utils/errors.ts'
import { hashPassword, verifyAgainstDummy, verifyPassword } from '../utils/passwords.ts'

/**
 * Participant account management.
 *
 * One account per person, used to sign in and to join any number of gift
 * exchanges (see participant-service.ts for event registrations). It is a
 * different kind of account from an organizer account: the two never share
 * sessions, endpoints or pages.
 *
 * Expects input already validated by utils/account-validation.ts and reaches
 * storage only through the repository index. Password hashes (Argon2id)
 * never leave this module.
 */

const emailTaken = () =>
  conflict('EMAIL_ALREADY_REGISTERED', 'A participant account with this email address already exists')

/** Strips server-only fields (password hash, status) before account data leaves the service. */
export function toPublicParticipantAccount(record: ParticipantAccountRecord): PublicParticipantAccount {
  const { passwordHash: _passwordHash, status: _status, ...publicFields } = record
  return publicFields
}

/**
 * Creates a participant account.
 * @throws 409 EMAIL_ALREADY_REGISTERED when the email already has an account.
 */
export async function registerParticipantAccount(
  { fullName, email, password }: AccountRegistration
): Promise<PublicParticipantAccount> {
  if (await participantAccountRepository.findByEmail(email)) throw emailTaken()
  const passwordHash = await hashPassword(password)
  try {
    return toPublicParticipantAccount(await participantAccountRepository.create({ fullName, email, passwordHash }))
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw emailTaken()
    throw error
  }
}

/**
 * Returns the public account when email and password match, otherwise null.
 * Unknown emails still pay for one hash so timing does not reveal accounts.
 * @throws 403 ACCOUNT_DISABLED for a disabled account with the right password.
 */
export async function authenticateParticipantAccount(
  email: string,
  password: string
): Promise<PublicParticipantAccount | null> {
  const record = await participantAccountRepository.findByEmail(email)
  if (!record) return verifyAgainstDummy(password).then(() => null)
  if (!(await verifyPassword(password, record.passwordHash))) return null
  if (record.status !== 'active') throw accountDisabled()
  return toPublicParticipantAccount(record)
}

/**
 * Updates the signed-in participant's own profile. The new name is also
 * copied onto their event registrations, so organizers see it.
 */
export async function updateParticipantProfile(
  accountId: string,
  { fullName }: { fullName: string }
): Promise<PublicParticipantAccount> {
  const record = await participantAccountRepository.update(accountId, { fullName })
  if (!record) throw notFound('Account not found')
  await participantRepository.renameAccount(accountId, record.fullName)
  return toPublicParticipantAccount(record)
}

/** The public account for an id, or null (also for disabled accounts, ending their sessions). */
export async function findParticipantAccount(id: string): Promise<PublicParticipantAccount | null> {
  const record = await participantAccountRepository.findById(id)
  return record && record.status === 'active' ? toPublicParticipantAccount(record) : null
}
