/**
 * Client-side organizer account rules.
 *
 * They mirror server/utils/organizer-validation.js for instant feedback; the
 * backend re-validates every request and its answer always wins.
 */
export const ORGANIZER_PASSWORD_RULES = Object.freeze({ min: 10, max: 128 })

/** Checklist shown under the password field. */
export function passwordChecks(password) {
  const value = String(password ?? '')
  return [
    { id: 'length', label: `At least ${ORGANIZER_PASSWORD_RULES.min} characters`, met: value.length >= ORGANIZER_PASSWORD_RULES.min },
    { id: 'letter', label: 'At least one letter', met: /\p{L}/u.test(value) },
    { id: 'number', label: 'At least one number', met: /\p{N}/u.test(value) }
  ]
}

export function emptyOrganizerForm() {
  return { fullName: '', email: '', password: '', confirmPassword: '' }
}

/** Returns { field: message } for every problem in the registration form. */
export function validateOrganizerForm(form) {
  const errors = {}
  const nameProblem = validateParticipantField('fullName', form.fullName)
  if (nameProblem) errors.fullName = nameProblem
  const emailProblem = validateParticipantField('email', form.email)
  if (emailProblem) errors.email = emailProblem

  const password = String(form.password ?? '')
  if (!password) errors.password = 'Please choose a password.'
  else if (password.length > ORGANIZER_PASSWORD_RULES.max) errors.password = `Password must be at most ${ORGANIZER_PASSWORD_RULES.max} characters.`
  else if (passwordChecks(password).some((check) => !check.met)) errors.password = 'Password does not meet the requirements below.'
  else if (password.toLowerCase() === String(form.email ?? '').trim().toLowerCase()) errors.password = 'Password must not be your email address.'

  if (!form.confirmPassword) errors.confirmPassword = 'Please type your password again.'
  else if (form.confirmPassword !== password) errors.confirmPassword = 'Passwords do not match.'
  return errors
}
