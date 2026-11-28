import type {
  AssignmentResetResult,
  GiverAssignment,
  OrganizerAssignments,
  ParticipantSummary
} from '../../shared/types/api.ts'
import type { ParticipantRecord } from '../repositories/contracts.ts'
import {
  assignmentRepository,
  DrawAlreadyFinalizedError,
  participantRepository
} from '../repositories/index.ts'
import { generateDerangement } from '../utils/derangement.ts'
import { conflict, notFound, unprocessable } from '../utils/errors.ts'

/**
 * Assignment (draw) business logic, one draw per event.
 *
 * Lifecycle per event: OPEN (registration allowed) -> generate -> FINALIZED
 * (assignments locked, no re-draw) -> organizer reset -> OPEN.
 *
 * Organizer callers must already have checked event ownership
 * (utils/event-access.ts); participant callers pass their own record.
 */

const generationInProgress = new Set<string>() // eventIds

const alreadyFinalized = () =>
  conflict(
    'ASSIGNMENTS_ALREADY_FINALIZED',
    'Assignments have already been finalized. Reset them before generating again.'
  )

const inProgress = (message: string) => conflict('ASSIGNMENT_GENERATION_IN_PROGRESS', message)

export async function isDrawFinalized(eventId: string): Promise<boolean> {
  return (await assignmentRepository.getStatus(eventId)).finalized
}

/**
 * Draws and finalizes assignments for every participant of the event.
 * @throws 409 if already finalized or a draw is in progress,
 *         422 if there are not enough participants.
 */
export async function generateAssignments(
  eventId: string,
  { minimumRequired }: { minimumRequired: number }
): Promise<OrganizerAssignments> {
  if (generationInProgress.has(eventId)) throw inProgress('Assignments are already being generated')
  generationInProgress.add(eventId)
  try {
    if (await isDrawFinalized(eventId)) throw alreadyFinalized()

    const participants = await participantRepository.findByEventId(eventId)
    if (participants.length < minimumRequired) {
      throw unprocessable(
        'INSUFFICIENT_PARTICIPANTS',
        `At least ${minimumRequired} participants are required to generate assignments`,
        { required: minimumRequired, registered: participants.length }
      )
    }

    const pairs = generateDerangement(participants.map((p) => p.id))
    await assignmentRepository.saveFinalized(eventId, pairs)
    return getOrganizerAssignments(eventId)
  } catch (error) {
    if (error instanceof DrawAlreadyFinalizedError) throw alreadyFinalized()
    throw error
  } finally {
    generationInProgress.delete(eventId)
  }
}

/**
 * Discards the event's finalized draw so registration reopens.
 * @throws 409 when there is nothing to reset.
 */
export async function resetAssignments(eventId: string): Promise<AssignmentResetResult> {
  if (generationInProgress.has(eventId)) throw inProgress('Assignments are currently being generated')
  if (!(await isDrawFinalized(eventId))) {
    throw conflict('ASSIGNMENTS_NOT_GENERATED', 'There are no assignments to reset')
  }
  const removedAssignments = await assignmentRepository.clear(eventId)
  return { reset: true, removedAssignments }
}

const summarize = (participant: ParticipantRecord | undefined): ParticipantSummary | null =>
  participant
    ? { id: participant.id, fullName: participant.fullName, email: participant.email }
    : null

/** The event's full assignment list, resolved to names and emails. */
export async function getOrganizerAssignments(eventId: string): Promise<OrganizerAssignments> {
  const [status, pairs, participants] = await Promise.all([
    assignmentRepository.getStatus(eventId),
    assignmentRepository.findAll(eventId),
    participantRepository.findByEventId(eventId)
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
export async function getAssignmentForGiver(participant: ParticipantRecord): Promise<GiverAssignment> {
  const { eventId } = participant
  const status = await assignmentRepository.getStatus(eventId)
  if (!status.finalized) throw notFound('Assignments have not been generated yet')

  const pair = await assignmentRepository.findByGiverId(eventId, participant.id)
  if (!pair) throw notFound('No assignment found for this participant')

  const receiver = await participantRepository.findById(pair.receiverId)
  if (!receiver || receiver.eventId !== eventId) throw notFound('Assigned recipient no longer exists')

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
