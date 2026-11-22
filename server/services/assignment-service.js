import {
  assignmentRepository,
  DrawAlreadyFinalizedError
} from '../repositories/assignment-repository.js'
import { participantRepository } from '../repositories/participant-repository.js'
import { getMinParticipants } from '../utils/config.js'
import { generateDerangement } from '../utils/derangement.js'
import { conflict, notFound, unprocessable } from '../utils/errors.js'

/**
 * Assignment (draw) business logic.
 *
 * Lifecycle: OPEN (registration allowed) -> generate -> FINALIZED
 * (assignments locked, no re-draw) -> organizer reset -> OPEN.
 */

let generationInProgress = false

const alreadyFinalized = () =>
  conflict(
    'ASSIGNMENTS_ALREADY_FINALIZED',
    'Assignments have already been finalized. Reset them before generating again.'
  )

export async function getAssignmentStatus() {
  return assignmentRepository.getStatus()
}

export async function isDrawFinalized() {
  return (await assignmentRepository.getStatus()).finalized
}

/**
 * Draws and finalizes assignments for every registered participant.
 * @throws 409 if already finalized or a draw is in progress,
 *         422 if there are not enough participants.
 */
export async function generateAssignments() {
  if (generationInProgress) {
    throw conflict('ASSIGNMENT_GENERATION_IN_PROGRESS', 'Assignments are already being generated')
  }
  generationInProgress = true
  try {
    if (await isDrawFinalized()) throw alreadyFinalized()

    const participants = await participantRepository.findAll()
    const required = getMinParticipants()
    if (participants.length < required) {
      throw unprocessable(
        'INSUFFICIENT_PARTICIPANTS',
        `At least ${required} participants are required to generate assignments`,
        { required, registered: participants.length }
      )
    }

    const pairs = generateDerangement(participants.map((p) => p.id))
    await assignmentRepository.saveFinalized(pairs)
    return getOrganizerAssignments()
  } catch (error) {
    if (error instanceof DrawAlreadyFinalizedError) throw alreadyFinalized()
    throw error
  } finally {
    generationInProgress = false
  }
}

/**
 * Discards the finalized draw so registration reopens and a new draw can
 * be generated. Organizer-only.
 * @throws 409 when there is nothing to reset.
 */
export async function resetAssignments() {
  if (generationInProgress) {
    throw conflict('ASSIGNMENT_GENERATION_IN_PROGRESS', 'Assignments are currently being generated')
  }
  if (!(await isDrawFinalized())) {
    throw conflict('ASSIGNMENTS_NOT_GENERATED', 'There are no assignments to reset')
  }
  const removedAssignments = await assignmentRepository.clear()
  return { reset: true, removedAssignments }
}

const summarize = (participant) =>
  participant
    ? { id: participant.id, fullName: participant.fullName, email: participant.email }
    : null

/** Full assignment list for the organizer, resolved to names and emails. */
export async function getOrganizerAssignments() {
  const [status, pairs, participants] = await Promise.all([
    assignmentRepository.getStatus(),
    assignmentRepository.findAll(),
    participantRepository.findAll()
  ])
  const byId = new Map(participants.map((p) => [p.id, p]))
  return {
    ...status,
    assignments: pairs.map(({ giverId, receiverId }) => ({
      giver: summarize(byId.get(giverId)),
      receiver: summarize(byId.get(receiverId))
    }))
  }
}

/**
 * The single assignment visible to a participant: who they give to and that
 * person's gift preferences. Never reveals who gives to the caller, and
 * never reveals the recipient's email address.
 */
export async function getAssignmentForGiver(giverId) {
  const status = await assignmentRepository.getStatus()
  if (!status.finalized) {
    throw notFound('Assignments have not been generated yet')
  }
  const pair = await assignmentRepository.findByGiverId(giverId)
  if (!pair) throw notFound('No assignment found for this participant')

  const receiver = await participantRepository.findById(pair.receiverId)
  if (!receiver) throw notFound('Assigned recipient no longer exists')

  return {
    finalizedAt: status.finalizedAt,
    recipient: {
      id: receiver.id,
      fullName: receiver.fullName,
      wishlist: receiver.wishlist,
      dislikes: receiver.dislikes,
      notes: receiver.notes
    }
  }
}
