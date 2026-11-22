import { badRequest, validationError } from './errors.js'

/**
 * Small, dependency-free validation toolkit.
 *
 * A schema maps field names to rules. A rule is `{ required, validate }`,
 * where `validate(value)` returns `{ value }` on success or `{ error }`.
 * Unknown fields are rejected so clients can never set server-owned
 * properties such as `id` or `tokenHash` (mass-assignment protection).
 */

// eslint-disable-next-line no-control-regex
const DISALLOWED_CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/

export function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Builds a rule for a trimmed text field.
 * Optional fields accept `null` or an empty string and normalise them to ''.
 */
export function stringRule({ label, required = false, min = 0, max, multiline = false }) {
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
 * Validates `input` against `schema`.
 *
 * @param {unknown} input   Parsed request body.
 * @param {object}  schema  Field rules.
 * @param {object}  [options]
 * @param {boolean} [options.partial=false] When true (updates), required
 *   fields may be omitted but at least one field must be supplied.
 * @returns {object} Only the validated, normalised fields.
 * @throws 400 VALIDATION_ERROR with a per-field `details` map.
 */
export function validate(input, schema, { partial = false } = {}) {
  if (!isPlainObject(input)) {
    throw badRequest('Request body must be a JSON object')
  }

  const errors = {}
  const data = {}

  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(schema, key)) errors[key] = 'Unknown field'
  }

  for (const [field, rule] of Object.entries(schema)) {
    if (input[field] === undefined) {
      if (rule.required && !partial) errors[field] = 'This field is required'
      continue
    }
    const result = rule.validate(input[field])
    if (result.error) errors[field] = result.error
    else data[field] = result.value
  }

  if (partial && Object.keys(errors).length === 0 && Object.keys(data).length === 0) {
    throw badRequest('At least one field must be provided')
  }
  if (Object.keys(errors).length > 0) throw validationError(errors)

  return data
}
