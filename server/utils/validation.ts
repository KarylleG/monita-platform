import type { FieldErrors } from '../../shared/types/api.ts'
import { badRequest, validationError } from './errors.ts'

/**
 * Small, dependency-free validation toolkit.
 *
 * A schema maps field names to rules. A rule is `{ required, validate }`,
 * where `validate(value)` returns `{ value }` on success or `{ error }`.
 * Unknown fields are rejected so clients can never set server-owned
 * properties such as `id` or `tokenHash` (mass-assignment protection).
 */

export type RuleResult<T> = { value: T, error?: undefined } | { error: string, value?: undefined }

/** One field rule. `Required` is a literal so the validated type knows which fields are always present. */
export interface Rule<T, Required extends boolean = boolean> {
  required: Required
  validate(raw: unknown): RuleResult<T>
}

export type Schema = Record<string, Rule<unknown>>

type RuleValue<R> = R extends Rule<infer T> ? T : never
type RequiredKeys<S extends Schema> = { [K in keyof S]: S[K] extends Rule<unknown, true> ? K : never }[keyof S]
type OptionalKeys<S extends Schema> = Exclude<keyof S, RequiredKeys<S>>

/** The validated data for a schema: required fields are present, optional ones may be absent. */
export type Validated<S extends Schema> =
  { [K in RequiredKeys<S>]: RuleValue<S[K]> } & { [K in OptionalKeys<S>]?: RuleValue<S[K]> }

export interface ValidateOptions {
  /**
   * When true (updates), required fields may be omitted but at least one
   * field must be supplied.
   */
  partial?: boolean
}

// eslint-disable-next-line no-control-regex
const DISALLOWED_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export interface StringRuleOptions<Required extends boolean> {
  label: string
  required?: Required
  min?: number
  max?: number
  multiline?: boolean
}

/**
 * Builds a rule for a trimmed text field.
 * Optional fields accept `null` or an empty string and normalise them to ''.
 */
export function stringRule<Required extends boolean = false>({
  label,
  required = false as Required,
  min = 0,
  max,
  multiline = false
}: StringRuleOptions<Required>): Rule<string, Required> {
  return {
    required,
    validate(raw) {
      if (raw === null && !required) return { value: '' }
      if (typeof raw !== 'string') return { error: `${label} must be a string` }

      const value = raw.trim()
      if (DISALLOWED_CONTROL_CHARS.test(value)) {
        return { error: `${label} contains invalid characters` }
      }
      if (!multiline && /[\r\n\t]/.test(value)) {
        return { error: `${label} must be a single line` }
      }
      if (required && value.length === 0) return { error: `${label} is required` }
      if (value.length > 0 && value.length < min) {
        return { error: `${label} must be at least ${min} characters` }
      }
      if (max !== undefined && value.length > max) {
        return { error: `${label} must be at most ${max} characters` }
      }
      return { value }
    }
  }
}

/**
 * Validates `input` (a parsed request body) against `schema` and returns
 * only the validated, normalised fields.
 * @throws 400 BAD_REQUEST when the body is not an object (or a partial
 *   update is empty), 400 VALIDATION_ERROR with a per-field `details` map.
 */
export function validate<S extends Schema>(input: unknown, schema: S, options?: { partial?: false }): Validated<S>
export function validate<S extends Schema>(input: unknown, schema: S, options: { partial: true }): Partial<Validated<S>>
export function validate<S extends Schema>(
  input: unknown,
  schema: S,
  { partial = false }: ValidateOptions = {}
): Partial<Validated<S>> {
  if (!isPlainObject(input)) {
    throw badRequest('Request body must be a JSON object')
  }

  const errors: FieldErrors = {}
  const data: Record<string, unknown> = {}

  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(schema, key)) errors[key] = 'Unknown field'
  }

  for (const [field, rule] of Object.entries(schema)) {
    if (input[field] === undefined) {
      if (rule.required && !partial) errors[field] = 'This field is required'
      continue
    }
    const result = rule.validate(input[field])
    if (result.error !== undefined) errors[field] = result.error
    else data[field] = result.value
  }

  if (partial && Object.keys(errors).length === 0 && Object.keys(data).length === 0) {
    throw badRequest('At least one field must be provided')
  }
  if (Object.keys(errors).length > 0) throw validationError(errors)

  return data as Partial<Validated<S>>
}
