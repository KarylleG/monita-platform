import type { RegistrationStatus } from '../../shared/types/api.ts'
import type { EventDetailsChanges } from '../repositories/contracts.ts'
import { validationError } from './errors.ts'
import { stringRule, validate } from './validation.ts'
import type { Rule } from './validation.ts'

/**
 * Event input rules. Only these fields can be written by organizers; the
 * owner, id and join code are always set by the server.
 *
 *   name                  required, 3-80 chars, single line
 *   description           optional, up to 500 chars
 *   exchangeDate          optional, 'YYYY-MM-DD' calendar date
 *   giftBudget            optional, up to 40 chars (e.g. "₱500" or "Up to $25")
 *   registrationDeadline  optional, 'YYYY-MM-DD', not after the exchange date
 *   registrationStatus    updates only: 'open' or 'closed'
 */
export const EVENT_LIMITS = Object.freeze({ nameMin: 3, nameMax: 80, descriptionMax: 500, giftBudgetMax: 40 })

/** A validated create-event body with optional fields defaulted to ''. */
export interface EventCreation {
  name: string
  description: string
  exchangeDate: string
  giftBudget: string
  registrationDeadline: string
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

function isCalendarDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value)
  if (!match) return false
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number]
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

const dateRule = (label: string): Rule<string, false> => ({
  required: false,
  validate(raw) {
    if (raw === null || raw === '') return { value: '' }
    if (typeof raw !== 'string' || !isCalendarDate(raw.trim())) {
      return { error: `${label} must be a valid date (YYYY-MM-DD)` }
    }
    return { value: raw.trim() }
  }
})

const registrationStatusRule: Rule<RegistrationStatus, false> = {
  required: false,
  validate(raw) {
    return raw === 'open' || raw === 'closed'
      ? { value: raw }
      : { error: 'Registration status must be "open" or "closed"' }
  }
}

const eventSchema = {
  name: stringRule({ label: 'Event name', required: true, min: EVENT_LIMITS.nameMin, max: EVENT_LIMITS.nameMax }),
  description: stringRule({ label: 'Description', max: EVENT_LIMITS.descriptionMax, multiline: true }),
  exchangeDate: dateRule('Exchange date'),
  giftBudget: stringRule({ label: 'Gift budget', max: EVENT_LIMITS.giftBudgetMax }),
  registrationDeadline: dateRule('Registration deadline')
}

const eventUpdateSchema = { ...eventSchema, registrationStatus: registrationStatusRule }

/** Both dates set: joining must close on or before the exchange day. */
function assertDeadlineBeforeExchange({ exchangeDate, registrationDeadline }: { exchangeDate?: string, registrationDeadline?: string }): void {
  if (exchangeDate && registrationDeadline && registrationDeadline > exchangeDate) {
    throw validationError({ registrationDeadline: 'Registration deadline must be on or before the exchange date' })
  }
}

/** Validates a create-event body. Optional fields default to ''. */
export function validateEventCreation(body: unknown): EventCreation {
  const data = { description: '', exchangeDate: '', giftBudget: '', registrationDeadline: '', ...validate(body, eventSchema) }
  assertDeadlineBeforeExchange(data)
  return data
}

/**
 * Validates an event update (details, budget, deadline, registration status).
 * At least one field is required. The access code is not an accepted field,
 * so it is rejected like any other unknown field. `current` is the stored
 * event, so a deadline is checked against the exchange date it will end up with.
 */
export function validateEventUpdate(
  body: unknown,
  current?: Pick<EventCreation, 'exchangeDate' | 'registrationDeadline'>
): EventDetailsChanges {
  const changes = validate(body, eventUpdateSchema, { partial: true })
  assertDeadlineBeforeExchange({ ...current, ...changes })
  return changes
}
