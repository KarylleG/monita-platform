import { emailRule } from './email.js'
import { validationError } from './errors.js'
import { stringRule, validate } from './validation.js'

/**
 * Account input rules, shared by organizer and participant accounts (two
 * separate kinds of account with the same field rules).
 *
 *   fullName         required, 2-100 chars
 *   email            required, valid format, stored lower-cased
 *   password         required, 10-128 chars, at least one letter and one
 *                    number, not the email address
 *   confirmPassword  required on registration, must equal password
 *   remember         optional boolean on sign-in ("keep me signed in")
 *
 * Passwords are deliberately NOT trimmed: what the person typed is exactly
 * what gets hashed. Length beats composition rules (NIST SP 800-63B), so the
 * composition requirement is kept light.
 */
export const PASSWORD_RULES = Object.freeze({ min: 10, max: 128 })

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/

/** Returns an error message for a weak password, or '' when it is acceptable. */
export function passwordProblem(password) {
  if (password.length < PASSWORD_RULES.min) return `Password must be at least ${PASSWORD_RULES.min} characters`
  if (password.length > PASSWORD_RULES.max) return `Password must be at most ${PASSWORD_RULES.max} characters`
  if (CONTROL_CHARS.test(password)) return 'Password contains invalid characters'
  if (!/\p{L}/u.test(password) || !/\p{N}/u.test(password)) {
    return 'Password must contain at least one letter and one number'
  }
  return ''
}

const passwordRule = (label, { checkStrength }) => ({
  required: true,
  validate(raw) {
    if (typeof raw !== 'string') return { error: `${label} must be a string` }
    if (raw.length === 0) return { error: `${label} is required` }
    if (raw.length > PASSWORD_RULES.max) return { error: `${label} must be at most ${PASSWORD_RULES.max} characters` }
    if (checkStrength) {
      const problem = passwordProblem(raw)
      if (problem) return { error: problem }
    }
    return { value: raw }
  }
})

const rememberRule = {
  required: false,
  validate(raw) {
    return typeof raw === 'boolean' ? { value: raw } : { error: 'Remember me must be true or false' }
  }
}

const registrationSchema = {
  fullName: stringRule({ label: 'Full name', required: true, min: 2, max: 100 }),
  email: emailRule({ label: 'Email address' }),
  password: passwordRule('Password', { checkStrength: true }),
  confirmPassword: passwordRule('Password confirmation', { checkStrength: false })
}

const loginSchema = {
  email: emailRule({ label: 'Email address' }),
  password: passwordRule('Password', { checkStrength: false })
}

/** Validates a registration body and returns { fullName, email, password }. */
export function validateAccountRegistration(body) {
  const data = validate(body, registrationSchema)
  const errors = {}
  if (data.confirmPassword !== data.password) errors.confirmPassword = 'Passwords do not match'
  if (data.password.toLowerCase() === data.email) errors.password = 'Password must not be your email address'
  if (Object.keys(errors).length > 0) throw validationError(errors)
  return { fullName: data.fullName, email: data.email, password: data.password }
}

/**
 * Validates a sign-in body and returns { email, password } (plus `remember`
 * when `allowRemember` is set; it defaults to false).
 */
export function validateAccountLogin(body, { allowRemember = false } = {}) {
  const data = validate(body, allowRemember ? { ...loginSchema, remember: rememberRule } : loginSchema)
  return allowRemember ? { remember: false, ...data } : data
}
