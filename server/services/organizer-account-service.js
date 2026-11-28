import { organizerRepository, UniqueConstraintError } from '../repositories/index.js'
import { conflict } from '../utils/errors.js'
import { hashPassword, verifyAgainstDummy, verifyPassword } from '../utils/passwords.js'

/**
 * Organizer account management.
 *
 * Expects input already validated by utils/organizer-validation.js and
 * reaches storage only through the repository index, so moving accounts to
 * a database needs no change here. Password hashes never leave this module.
 */

const emailTaken = () =>
  conflict('EMAIL_ALREADY_REGISTERED', 'An organizer account with this email address already exists')

/** Strips server-only fields before organizer data leaves the service. */
export function toPublicOrganizer(record) {
  const { passwordHash, ...publicFields } = record
  return publicFields
}

/**
 * Creates an organizer account with an Argon2id password hash.
 * @throws 409 EMAIL_ALREADY_REGISTERED when the email already has an account.
 */
export async function registerOrganizer({ fullName, email, password }) {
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
 */
export async function authenticateOrganizer(email, password) {
  const record = await organizerRepository.findByEmail(email)
  if (!record) return verifyAgainstDummy(password).then(() => null)
  return (await verifyPassword(password, record.passwordHash)) ? toPublicOrganizer(record) : null
}

/** The public organizer for an id, or null. */
export async function findOrganizer(id) {
  const record = await organizerRepository.findById(id)
  return record ? toPublicOrganizer(record) : null
}
