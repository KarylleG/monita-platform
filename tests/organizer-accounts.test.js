import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  authenticateOrganizer,
  findOrganizer,
  registerOrganizer
} from '../server/services/organizer-account-service.js'
import {
  validateOrganizerLogin,
  validateOrganizerRegistration
} from '../server/utils/organizer-validation.js'

const unique = () => `org${Date.now()}${Math.floor(Math.random() * 1e6)}@example.com`
const details = (fn) => {
  try {
    fn()
  } catch (error) {
    return error.data?.details
  }
  assert.fail('expected a validation error')
}

describe('organizer validation', () => {
  const valid = { fullName: 'Ava Santos', email: 'Ava@Example.com', password: 'Holly-jolly-24', confirmPassword: 'Holly-jolly-24' }

  it('accepts a valid registration and normalises the email', () => {
    assert.deepEqual(validateOrganizerRegistration(valid), {
      fullName: 'Ava Santos',
      email: 'ava@example.com',
      password: 'Holly-jolly-24'
    })
  })

  it('reports every missing field', () => {
    const errors = details(() => validateOrganizerRegistration({}))
    assert.deepEqual(Object.keys(errors).sort(), ['confirmPassword', 'email', 'fullName', 'password'])
  })

  it('rejects short passwords and passwords without a number', () => {
    assert.match(details(() => validateOrganizerRegistration({ ...valid, password: 'short1', confirmPassword: 'short1' })).password, /at least 10/)
    assert.match(details(() => validateOrganizerRegistration({ ...valid, password: 'onlyletters', confirmPassword: 'onlyletters' })).password, /letter and one number/)
  })

  it('rejects a mismatched confirmation and the email as password', () => {
    assert.match(details(() => validateOrganizerRegistration({ ...valid, confirmPassword: 'Holly-jolly-25' })).confirmPassword, /do not match/)
    const email = 'santa2026@example.com'
    assert.match(details(() => validateOrganizerRegistration({ ...valid, email, password: email, confirmPassword: email })).password, /email/)
  })

  it('rejects server-owned fields', () => {
    const errors = details(() => validateOrganizerRegistration({ ...valid, id: 'x', passwordHash: 'y' }))
    assert.equal(errors.id, 'Unknown field')
    assert.equal(errors.passwordHash, 'Unknown field')
  })

  it('does not trim passwords on login', () => {
    assert.equal(validateOrganizerLogin({ email: 'a@example.com', password: ' spaced ' }).password, ' spaced ')
  })
})

describe('organizer account service', () => {
  it('registers without exposing the password hash', async () => {
    const organizer = await registerOrganizer({ fullName: 'Ava', email: unique(), password: 'Holly-jolly-24' })
    assert.ok(organizer.id)
    assert.equal(organizer.passwordHash, undefined)
    assert.deepEqual(await findOrganizer(organizer.id), organizer)
  })

  it('rejects a duplicate email with 409', async () => {
    const email = unique()
    await registerOrganizer({ fullName: 'Ava', email, password: 'Holly-jolly-24' })
    await assert.rejects(
      registerOrganizer({ fullName: 'Copy', email, password: 'Holly-jolly-24' }),
      (error) => error.statusCode === 409 && error.data.code === 'EMAIL_ALREADY_REGISTERED'
    )
  })

  it('authenticates only with the right password', async () => {
    const email = unique()
    const { id } = await registerOrganizer({ fullName: 'Ava', email, password: 'Holly-jolly-24' })
    assert.equal((await authenticateOrganizer(email, 'Holly-jolly-24'))?.id, id)
    assert.equal(await authenticateOrganizer(email, 'Holly-jolly-25'), null)
    assert.equal(await authenticateOrganizer(unique(), 'Holly-jolly-24'), null)
  })
})
