import type { EventDetailsChanges } from '../repositories/contracts.ts'
import { stringRule, validate } from './validation.ts'
import type { Rule } from './validation.ts'

/**
 * Event input rules. Only these fields can be written by organizers; the
 * owner, id and join code are always set by the server.
 *
 *   name          required, 3-80 chars, single line
 *   description   optional, up to 500 chars
 *   exchangeDate  optional, 'YYYY-MM-DD' calendar date
 */
export const EVENT_LIMITS = Object.freeze({ nameMin: 3, nameMax: 80, descriptionMax: 500 })

/** A validated create-event body with optional fields defaulted to ''. */
export interface EventCreation {
  name: string
  description: string
  exchangeDate: string
}

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

function isCalendarDate(value: string): boolean {
  const match = DATE_PATTERN.exec(value)
  if (!match) return false
  const [year, month, day] = match.slice(1).map(Number) as [number, number, number]
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

const exchangeDateRule: Rule<string, false> = {
  required: false,
  validate(raw) {
    if (raw === null || raw === '') return { value: '' }
    if (typeof raw !== 'string' || !isCalendarDate(raw.trim())) {
      return { error: 'Exchange date must be a valid date (YYYY-MM-DD)' }
    }
    return { value: raw.trim() }
  }
}

const eventSchema = {
  name: stringRule({ label: 'Event name', required: true, min: EVENT_LIMITS.nameMin, max: EVENT_LIMITS.nameMax }),
  description: stringRule({ label: 'Description', max: EVENT_LIMITS.descriptionMax, multiline: true }),
  exchangeDate: exchangeDateRule
}

/** Validates a create-event body. Optional fields default to ''. */
export function validateEventCreation(body: unknown): EventCreation {
  return { description: '', exchangeDate: '', ...validate(body, eventSchema) }
}

/**
 * Validates an event details update (name, description, exchange date).
 * At least one field is required. The access code is not an accepted field,
 * so it is rejected like any other unknown field.
 */
export function validateEventUpdate(body: unknown): EventDetailsChanges {
  return validate(body, eventSchema, { partial: true })
}
