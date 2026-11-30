import type { FieldErrors } from '../../shared/types/api.ts'
import { emailRule } from './email.ts'
import { validationError } from './errors.ts'
import { stringRule, validate } from './validation.ts'
import type { Rule } from './validation.ts'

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

/** A validated registration, ready for an account service. */
export interface AccountRegistration {
  fullName: string
  email: string
  password: string
}

/** A validated sign-in. */
export interface AccountLogin {
  email: string
  password: string
}

/** A validated participant sign-in, which may ask to stay signed in. */
export interface RememberingAccountLogin extends AccountLogin {
  remember: boolean
}

// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/

/** Returns an error message for a weak password, or '' when it is acceptable. */
export function passwordProblem(password: string): string {
  if (password.length < PASSWORD_RULES.min) return `Password must be at least ${PASSWORD_RULES.min} characters`
  if (password.length > PASSWORD_RULES.max) return `Password must be at most ${PASSWORD_RULES.max} characters`
  if (CONTROL_CHARS.test(password)) return 'Password contains invalid characters'
  if (!/\p{L}/u.test(password) || !/\p{N}/u.test(password)) {
    return 'Password must contain at least one letter and one number'
  }
  return ''
}

const passwordRule = (label: string, { checkStrength }: { checkStrength: boolean }): Rule<string, true> => ({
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

const rememberRule: Rule<boolean, false> = {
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

const profileSchema = {
  fullName: stringRule({ label: 'Full name', required: true, min: 2, max: 100 })
}

const loginSchema = {
  email: emailRule({ label: 'Email address' }),
  password: passwordRule('Password', { checkStrength: false })
}

/** Validates a participant profile update; only the full name can change. */
export function validateProfileUpdate(body: unknown): { fullName: string } {
  return validate(body, profileSchema)
}

/** Validates a registration body and returns { fullName, email, password }. */
export function validateAccountRegistration(body: unknown): AccountRegistration {
  const data = validate(body, registrationSchema)
  const errors: FieldErrors = {}
  if (data.confirmPassword !== data.password) errors.confirmPassword = 'Passwords do not match'
  if (data.password.toLowerCase() === data.email) errors.password = 'Password must not be your email address'
  if (Object.keys(errors).length > 0) throw validationError(errors)
  return { fullName: data.fullName, email: data.email, password: data.password }
}

/**
 * Validates a sign-in body and returns { email, password } (plus `remember`
 * when `allowRemember` is set; it defaults to false).
 */
export function validateAccountLogin(body: unknown, options: { allowRemember: true }): RememberingAccountLogin
export function validateAccountLogin(body: unknown, options?: { allowRemember?: false }): AccountLogin
export function validateAccountLogin(
  body: unknown,
  { allowRemember = false }: { allowRemember?: boolean } = {}
): AccountLogin | RememberingAccountLogin {
  if (!allowRemember) return validate(body, loginSchema)
  return { remember: false, ...validate(body, { ...loginSchema, remember: rememberRule }) }
}
