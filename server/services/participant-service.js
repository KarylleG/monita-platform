import {
  participantRepository,
  UniqueConstraintError
} from '../repositories/participant-repository.js'
import { conflict, notFound } from '../utils/errors.js'
import { generateAccessToken, hashToken } from '../utils/tokens.js'
import { isDrawFinalized } from './assignment-service.js'

/**
 * Participant business logic.
 *
 * Expects input that has already been validated by
 * utils/participant-validation.js. Talks to storage only through the
 * repository, so swapping in a database in Part 2 needs no changes here.
 */

const emailTaken = () =>
  conflict('EMAIL_ALREADY_REGISTERED', 'A participant with this email address is already registered')

/** Strips server-only fields (the token hash) before data leaves the service. */
export function toPublicParticipant(record) {
  const { tokenHash, ...publicFields } = record
  return publicFields
}

/**
 * Registers a participant and issues their personal access token.
 * The plain token is returned exactly once and never stored.
 */
export async function registerParticipant(data) {
  // A finalized draw must stay complete: nobody may join until it is reset.
  if (await isDrawFinalized()) {
    throw conflict(
      'REGISTRATION_CLOSED',
      'Registration is closed because assignments have been finalized'
    )
  }
  if (await participantRepository.findByEmail(data.email)) throw emailTaken()

  const accessToken = generateAccessToken()
  try {
    const record = await participantRepository.create({
      fullName: data.fullName,
      email: data.email,
      wishlist: data.wishlist,
      dislikes: data.dislikes,
      notes: data.notes,
      tokenHash: hashToken(accessToken)
    })
    return { participant: toPublicParticipant(record), accessToken }
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw emailTaken()
    throw error
  }
}

export async function getParticipant(id) {
  const record = await participantRepository.findById(id)
  if (!record) throw notFound('Participant not found')
  return toPublicParticipant(record)
}

/** Resolves an access token to its participant record, or null. */
export async function findParticipantByAccessToken(token) {
  if (!token) return null
  return participantRepository.findByTokenHash(hashToken(token))
}

export async function updateParticipant(id, changes) {
  if (changes.email !== undefined) {
    const owner = await participantRepository.findByEmail(changes.email)
    if (owner && owner.id !== id) throw emailTaken()
  }
  try {
    const record = await participantRepository.update(id, changes)
    if (!record) throw notFound('Participant not found')
    return toPublicParticipant(record)
  } catch (error) {
    if (error instanceof UniqueConstraintError) throw emailTaken()
    throw error
  }
}

export async function deleteParticipant(id) {
  // Removing someone would leave a giver without a recipient (and vice versa).
  if (await isDrawFinalized()) {
    throw conflict(
      'ASSIGNMENTS_FINALIZED',
      'Participants cannot be removed while assignments are finalized'
    )
  }
  const deleted = await participantRepository.delete(id)
  if (!deleted) throw notFound('Participant not found')
}

export async function listParticipants() {
  const records = await participantRepository.findAll()
  return records.map(toPublicParticipant)
}

export async function countParticipants() {
  return participantRepository.count()
}
