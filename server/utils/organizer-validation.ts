import { validateAccountLogin, validateAccountRegistration } from './account-validation.ts'
import type { AccountLogin, AccountRegistration } from './account-validation.ts'

/**
 * Organizer account input rules. They are the shared account rules from
 * ./account-validation.ts (participants use the same ones for their own,
 * separate accounts).
 */

/** Validates an organizer registration body and returns { fullName, email, password }. */
export const validateOrganizerRegistration = (body: unknown): AccountRegistration => validateAccountRegistration(body)

/** Validates an organizer sign-in body and returns { email, password }. */
export const validateOrganizerLogin = (body: unknown): AccountLogin => validateAccountLogin(body)
