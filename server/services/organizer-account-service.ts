import type { PublicOrganizer } from '../../shared/types/api.ts'
import type { OrganizerRecord } from '../repositories/contracts.ts'
import { organizerRepository, UniqueConstraintError } from '../repositories/index.ts'
import type { AccountRegistration } from '../utils/account-validation.ts'
import { accountDisabled, conflict } from '../utils/errors.ts'
import { hashPassword, verifyAgainstDummy, verifyPassword } from '../utils/passwords.ts'

/**
 * Organizer account management.
 *
 * Expects input already validated by utils/organizer-validation.ts and
 * reaches storage only through the repository index, so moving accounts to
 * a database needs no change here. Password hashes never leave this module.
 */

const emailTaken = () =>
  conflict('EMAIL_ALREADY_REGISTERED', 'An organizer account with this email address already exists')

/** Strips server-only fields (password hash, role, status) before organizer data leaves the service. */
export function toPublicOrganizer(record: OrganizerRecord): PublicOrganizer {
  const { passwordHash: _passwordHash, role: _role, status: _status, ...publicFields } = record
  return publicFields
}

/**
 * Creates an organizer account with an Argon2id password hash.
 * @throws 409 EMAIL_ALREADY_REGISTERED when the email already has an account.
 */
export async function registerOrganizer({ fullName, email, password }: AccountRegistration): Promise<PublicOrganizer> {
  if (await organizerRepository.findByEmail(email)) throw emailTaken()
  const passwordHash = await hashPassword(password)
  try {
    return toPublicOrganizer(await organizerRepository.create({ fullName, email, passwordHash }))
  } catch (error) {
    // Two registrations for the same email raced; the repository caught it.
    if (error instanceof UniqueConstraintError) throw emailTaken()
    throw error
  }
}

/**
 * Checks an email and password. Returns the public organizer, or null when
 * either is wrong. Unknown emails still pay the cost of one hash so timing
 * does not reveal which emails have accounts.
 * @throws 403 ACCOUNT_DISABLED for a disabled account with the right password.
 */
export async function authenticateOrganizer(email: string, password: string): Promise<PublicOrganizer | null> {
  const record = await organizerRepository.findByEmail(email)
  if (!record) return verifyAgainstDummy(password).then(() => null)
  if (!(await verifyPassword(password, record.passwordHash))) return null
  if (record.status !== 'active') throw accountDisabled()
  return toPublicOrganizer(record)
}

/** The public organizer for an id, or null (also for disabled accounts, ending their sessions). */
export async function findOrganizer(id: string): Promise<PublicOrganizer | null> {
  const record = await organizerRepository.findById(id)
  return record && record.status === 'active' ? toPublicOrganizer(record) : null
}
