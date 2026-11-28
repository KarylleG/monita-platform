// Landing, registration, sign in, dashboard editing and withdrawal.
import { api, createSuite, launch } from './browser.mjs'

const suite = createSuite('Participant journey')
const { check, assert } = suite
const page = await launch()
const organizer = await api.createOrganizer('Journey Organizer')
const event = await api.createEvent(organizer, 'Journey exchange')
const email = `journey${Date.now()}@example.com`
let accessCode = ''

await check('landing page shows hero and how it works', async () => {
  await page.goto('/')
  assert((await page.text('h1')).includes('Christmas'), 'hero heading missing')
  assert(await page.exists('#how-it-works .step'), 'how it works section missing')
})

await check('get started navigates to registration', async () => {
  await page.clickText('Get started', 'main a')
  await page.waitFor(`location.pathname === '/register'`)
})

await check('registration asks for an event code first', async () => {
  await page.waitFor(`!!document.querySelector('#register-code')`)
  assert(!(await page.exists('#register-fullName')), 'form shown without an event')
  await page.clickText('Find my exchange')
  await page.waitFor(`document.body.innerText.includes('Please enter the event code')`)
})

await check('a malformed event code gets a format hint', async () => {
  await page.type('#register-code', 'hello')
  await page.clickText('Find my exchange')
  await page.waitFor(`document.body.innerText.includes('a word, a dash and four digits')`)
})

await check('a valid event code opens the registration form', async () => {
  assert(/^[A-Z]{3,8}-[0-9]{4}$/.test(event.joinCode), `unexpected code format ${event.joinCode}`)
  await page.type('#register-code', ` ${event.joinCode.toLowerCase().replace('-', ' ')} `)
  await page.clickText('Find my exchange')
  await page.waitFor(`!!document.querySelector('#register-fullName') && document.body.innerText.includes(${JSON.stringify(event.name)})`)
})

await check('required fields are validated before submitting', async () => {
  const before = await api.count(organizer, event)
  await page.clickText('Register me')
  await page.waitFor(`document.querySelectorAll('[aria-invalid="true"]').length === 2`)
  assert((await api.count(organizer, event)) === before, 'invalid form reached the API')
})

await check('invalid email is rejected on the client', async () => {
  await page.type('#register-email', 'not-an-email')
  await page.waitFor(`document.body.innerText.includes('valid email address')`)
})

await check('registration succeeds and shows the one-time access key', async () => {
  await page.type('#register-fullName', 'Journey Tester')
  await page.type('#register-email', email)
  await page.type('#register-wishlist', 'Books\nWarm socks')
  await page.clickText('Register me')
  await page.waitFor(`!!document.querySelector('#access-token')`)
  await page.click('.token-row button')
  accessCode = await page.eval(`document.querySelector('#access-token').value`)
  assert(/^[A-Z]{3,8}-[0-9]{4}$/.test(accessCode), `personal access code not shown as WORD-4DIGITS: ${accessCode}`)
  assert(accessCode !== event.joinCode, 'personal access code equals the event code')
  assert(await page.eval(`document.body.innerText.includes('Your personal access code') && document.body.innerText.includes('Copy code')`), 'success page wording not updated')
  assert(await page.eval(`[...document.querySelectorAll('button')].find(b => b.innerText.includes('Continue')).disabled`), 'continue enabled before confirming')
})

await check('continue opens the dashboard with the submitted details', async () => {
  await page.click('.check input')
  await page.clickText('Continue to my dashboard')
  await page.waitFor(`location.pathname === '/dashboard' && document.body.innerText.includes('Warm socks')`)
  assert((await page.eval('document.body.innerText')).includes('Waiting for the draw'), 'assignment status missing')
  await page.screenshot('participant-dashboard')
})

await check('sign out clears the session', async () => {
  await page.clickText('Sign out')
  await page.waitFor(`location.pathname === '/'`)
  await page.goto('/dashboard')
  await page.waitFor(`location.pathname === '/login'`)
})

await check('wrong personal access code shows an error', async () => {
  await page.type('#login-email', email)
  await page.type('#login-code', 'MERRY-0000')
  await page.clickText('Sign in')
  await page.waitFor(`document.body.innerText.includes('do not match a registration')`)
})

await check('the event code does not work as a personal code', async () => {
  await page.type('#login-code', event.joinCode)
  await page.clickText('Sign in')
  await page.waitFor(`document.body.innerText.includes('do not match a registration')`)
  assert(await page.eval(`location.pathname === '/login'`), 'signed in with the event code')
})

await check('email and loosely typed personal code sign in', async () => {
  await page.type('#login-code', ` ${accessCode.toLowerCase().replace('-', ' ')} `)
  await page.clickText('Sign in')
  await page.waitFor(`location.pathname === '/dashboard' && document.body.innerText.includes('Journey Tester')`)
})

await check('participant can edit their wishlist', async () => {
  await page.clickText('Edit details')
  await page.waitFor(`!!document.querySelector('#edit-wishlist')`)
  await page.type('#edit-wishlist', 'A red scarf')
  await page.clickText('Save changes')
  await page.waitFor(`document.body.innerText.includes('A red scarf') && !document.querySelector('#edit-wishlist')`)
})

await check('edit form validates input', async () => {
  await page.clickText('Edit details')
  await page.type('#edit-fullName', 'A')
  await page.clickText('Save changes')
  await page.waitFor(`document.body.innerText.includes('at least 2 characters')`)
  await page.clickText('Cancel')
})

await check('withdrawal asks for confirmation and removes the registration', async () => {
  const before = await api.count(organizer, event)
  await page.clickText('Withdraw registration')
  await page.waitFor(`!!document.querySelector('[role=dialog]')`)
  assert((await page.eval('document.activeElement.innerText')).includes('Cancel'), 'cancel is not the default focus')
  await page.clickText('Yes, withdraw')
  await page.waitFor(`location.pathname === '/'`)
  assert((await api.count(organizer, event)) === before - 1, 'participant was not removed')
})

await api.deleteEvent(organizer, event)
await suite.finish(page)
