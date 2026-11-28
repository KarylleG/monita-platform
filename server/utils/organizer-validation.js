import { validateAccountLogin, validateAccountRegistration } from './account-validation.js'

/**
 * Organizer account input rules. They are the shared account rules from
 * ./account-validation.js (participants use the same ones for their own,
 * separate accounts).
 */
export { passwordProblem, PASSWORD_RULES } from './account-validation.js'

/** Validates an organizer registration body and returns { fullName, email, password }. */
export const validateOrganizerRegistration = (body) => validateAccountRegistration(body)

/** Validates an organizer sign-in body and returns { email, password }. */
export const validateOrganizerLogin = (body) => validateAccountLogin(body)
