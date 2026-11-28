import type { Rule } from './validation.ts'

/**
 * Email validation and normalisation.
 *
 * Addresses are compared case-insensitively, so they are stored lower-cased.
 * The format check is a pragmatic subset of RFC 5321/5322: it accepts the
 * addresses real people use and rejects obvious garbage, without trying to
 * support quoted local parts or IP-literal domains.
 */

const MAX_EMAIL_LENGTH = 254
const MAX_LOCAL_LENGTH = 64

const LOCAL_PART = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/
const DOMAIN_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/
const TOP_LEVEL_DOMAIN = /^[a-z]{2,63}$/

export function normalizeEmail(value: unknown): string {
  return String(value).trim().toLowerCase()
}

export function isValidEmail(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const email = normalizeEmail(value)
  if (email.length === 0 || email.length > MAX_EMAIL_LENGTH) return false

  const at = email.lastIndexOf('@')
  if (at <= 0 || email.indexOf('@') !== at) return false

  const local = email.slice(0, at)
  const domain = email.slice(at + 1)
  if (local.length > MAX_LOCAL_LENGTH || !LOCAL_PART.test(local)) return false

  const labels = domain.split('.')
  if (labels.length < 2) return false
  if (!labels.every((label) => DOMAIN_LABEL.test(label))) return false
  return TOP_LEVEL_DOMAIN.test(labels.at(-1) ?? '')
}

export interface EmailRuleOptions<Required extends boolean> {
  label?: string
  required?: Required
}

/** Validation rule compatible with `validate()` from ./validation.ts. */
export function emailRule<Required extends boolean = true>({
  label = 'Email address',
  required = true as Required
}: EmailRuleOptions<Required> = {}): Rule<string, Required> {
  return {
    required,
    validate(raw) {
      if (typeof raw !== 'string') return { error: `${label} must be a string` }
      if (raw.trim().length === 0) return { error: `${label} is required` }
      if (!isValidEmail(raw)) return { error: `${label} is not a valid email address` }
      return { value: normalizeEmail(raw) }
    }
  }
}
