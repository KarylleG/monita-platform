// Organizer sign in, events, overview, participants, draw, reveal, reset and completion.
import { BASE, api, createSuite, launch, sleep } from './browser.mjs'

const suite = createSuite('Organizer and draw lifecycle')
const { check, assert } = suite
const page = await launch()

const organizer = await api.createOrganizer('Lifecycle Organizer')
const event = await api.createEvent(organizer, 'Lifecycle exchange')
const eventPath = `/organizer/events/${event.id}`
const people = [
  await api.register(event, 'Ana Reyes', { wishlist: 'Plants', dislikes: 'Mugs', notes: 'Loves green' }),
  await api.register(event, 'Ben Cruz', { wishlist: 'Board games' }),
  await api.register(event, 'Cara Lim', { wishlist: 'Tea' })
]
const [ana] = people

async function signInOrganizer(target = '/organizer') {
  await page.clearOrganizerSession()
  await page.goto(`/organizer/login?redirect=${encodeURIComponent(target)}`)
  await page.waitFor(`!!document.querySelector('#organizer-email')`)
  await page.type('#organizer-email', organizer.email)
  await page.type('#organizer-password', organizer.password)
  await page.clickText('Sign in as organizer')
  await page.waitFor(`location.pathname === ${JSON.stringify(target)}`)
}

async function signInParticipant(person) {
  await page.eval(`sessionStorage.clear(); localStorage.clear()`)
  await page.goto('/login')
  await page.waitFor(`!!document.querySelector('#login-code')`)
  await page.type('#login-email', person.participant.email)
  await page.type('#login-code', person.accessCode)
  await page.clickText('Sign in')
  await page.waitFor(`location.pathname === '/dashboard'`)
}

await check('organizer pages require sign in', async () => {
  await page.goto(`${eventPath}/assignments`)
  await page.waitFor(`location.pathname === '/organizer/login'`)
})

await check('wrong organizer password is rejected', async () => {
  await page.waitFor(`!!document.querySelector('#organizer-email')`)
  await page.type('#organizer-email', organizer.email)
  await page.type('#organizer-password', 'Not-the-password-1')
  await page.clickText('Sign in as organizer')
  await page.waitFor(`document.body.innerText.includes('email and password combination is not correct')`)
  assert(await page.eval(`document.querySelector('#organizer-password').value === ''`), 'password kept after failure')
})

await check('session cookie is HttpOnly and nothing is stored in Web Storage', async () => {
  await signInOrganizer()
  assert(await page.eval(`!document.cookie.includes('monita_organizer_session')`), 'session cookie readable from JavaScript')
  const stored = await page.eval(`JSON.stringify({ ...localStorage, ...sessionStorage })`)
  assert(!stored.includes(organizer.token), 'session token found in Web Storage')
})

await check('events dashboard lists the organizer’s event', async () => {
  await page.waitFor(`document.body.innerText.includes(${JSON.stringify(event.name)})`)
  await page.screenshot('organizer-events')
})

await check('event overview shows live statistics and the invite link', async () => {
  await page.goto(eventPath)
  await page.waitFor(`document.body.innerText.includes('Registered participants')`)
  const total = await api.count(organizer, event)
  assert(await page.eval(`[...document.querySelectorAll('.stat-value')][0].innerText.trim() === '${total}'`), 'participant count mismatch')
  assert((await page.eval(`document.querySelector('#invite-link').value`)).endsWith(`/register?code=${event.joinCode}`), 'invite link missing')
  await page.screenshot('organizer-overview')
})

await check('renaming the event keeps its code', async () => {
  await page.clickText('Edit details')
  await page.waitFor(`!!document.querySelector('#edit-event-name')`)
  await page.type('#edit-event-name', 'Renamed lifecycle exchange')
  await page.clickText('Save details', '[role=dialog] button')
  await page.waitFor(`document.querySelector('h1').innerText === 'Renamed lifecycle exchange'`)
  assert((await page.text('#event-code')) === event.joinCode, 'event code changed after renaming')
  const preview = await (await fetch(`${BASE}/api/events/${event.joinCode}`)).json()
  assert(preview.event.name === 'Renamed lifecycle exchange', 'participants do not see the new name')
})

await check('participant list supports search and details', async () => {
  await page.goto(`${eventPath}/participants`)
  await page.waitFor(`document.querySelectorAll('.p-grid li').length >= 3`)
  await page.type('#participant-search', 'Ben Cruz')
  await page.waitFor(`document.querySelectorAll('.p-grid li').length === 1`)
  await page.clickText('View details')
  await page.waitFor(`document.querySelector('[role=dialog]')?.innerText.includes('Board games')`)
  await page.press('Escape', 'Escape', 27)
  await page.waitFor(`!document.querySelector('[role=dialog]')`)
})

await check('another organizer cannot open this event', async () => {
  const stranger = await api.createOrganizer('Stranger Organizer')
  await page.clearOrganizerSession()
  await page.useOrganizerSession(stranger)
  await page.goto(`${eventPath}/participants`)
  await page.waitFor(`document.body.innerText.includes('Event not found')`)
  assert(!(await page.eval(`document.body.innerText.includes('Ben Cruz')`)), 'foreign participants were shown')
  await page.clearOrganizerSession()
})

await check('participant sees that the draw is pending', async () => {
  await signInParticipant(ana)
  await page.goto('/reveal')
  await page.waitFor(`document.body.innerText.includes('been drawn yet')`)
})

await check('cancelling the draw confirmation changes nothing', async () => {
  await signInOrganizer(`${eventPath}/assignments`)
  await page.waitFor(`document.body.innerText.includes('Ready to draw')`)
  await page.clickText('Draw names')
  await page.waitFor(`!!document.querySelector('[role=dialog]')`)
  await page.clickText('Cancel', '[role=dialog] button')
  assert(!(await api.eventSummary(organizer, event)).assignmentsFinalized, 'cancel still drew names')
})

await check('confirming the draw shows the completion page', async () => {
  await page.clickText('Draw names')
  await page.waitFor(`!!document.querySelector('[role=dialog]')`)
  await page.clickText('Yes, draw names')
  await page.waitFor(`location.pathname === '${eventPath}/complete' && document.body.innerText.includes('Assignments complete')`, { timeout: 10000 })
  await sleep(1200)
  await page.screenshot('completion')
})

await check('pairings are hidden until requested', async () => {
  const total = await api.count(organizer, event)
  await page.goto(`${eventPath}/assignments`)
  await page.waitFor(`document.body.innerText.includes('Names have been drawn')`)
  assert(!(await page.exists('.pairs-table')), 'pairings visible by default')
  await page.clickText('Show pairings')
  await page.waitFor(`document.querySelectorAll('.pairs-table tbody tr').length === ${total}`)
})

await check('participant reveals exactly their backend assignment', async () => {
  await signInParticipant(ana)
  await page.waitFor(`document.body.innerText.includes('Ready to reveal')`)
  await page.clickText('Reveal my Monito/Monita', 'main a')
  await page.waitFor(`!!document.querySelector('.gift-button')`)
  await page.click('.gift-button')
  await page.waitFor(`!!document.querySelector('#recipient-name')`, { timeout: 4000 })
  const shown = await page.text('#recipient-name')
  const response = await fetch(`${BASE}/api/participants/me/assignment`, { headers: { Authorization: `Bearer ${ana.accessToken}` } })
  const assignment = await response.json()
  assert(shown === assignment.recipient.fullName, 'reveal does not match the backend')
  assert(shown !== 'Ana Reyes', 'participant was shown themselves')
  assert(await page.eval(`document.activeElement.id === 'recipient-name'`), 'focus did not move to the reveal')
  await sleep(1200)
  await page.screenshot('reveal')
})

await check('registration is closed while the draw is final', async () => {
  await page.eval(`sessionStorage.clear()`)
  await page.goto(`/register?code=${event.joinCode}`)
  await page.waitFor(`document.body.innerText.includes('Registration is closed')`)
  assert(!(await page.exists('#register-fullName')), 'registration form still shown')
})

await check('reset asks for confirmation and reopens registration', async () => {
  await signInOrganizer(`${eventPath}/assignments`)
  await page.waitFor(`document.body.innerText.includes('Reset assignments')`)
  await page.clickText('Reset assignments')
  await page.waitFor(`!!document.querySelector('[role=dialog]')`)
  await page.clickText('Yes, reset assignments')
  await page.waitFor(`document.body.innerText.includes('Ready to draw') && !document.querySelector('[role=dialog]')`)
})

await check('completion page reports when no draw exists', async () => {
  await page.goto(`${eventPath}/complete`)
  await page.waitFor(`document.body.innerText.includes('No assignments yet')`)
})

await check('an invalid organizer session cookie ends the session', async () => {
  await page.clearOrganizerSession()
  await page.useOrganizerSession({ token: 'stale-session-token-stale-session-token' })
  await page.goto(eventPath)
  await page.waitFor(`location.pathname === '/organizer/login'`)
})

await check('signing out revokes the server session', async () => {
  await signInOrganizer()
  const { cookies } = await page.send('Network.getCookies', { urls: [BASE] })
  const session = cookies.find((cookie) => cookie.name === 'monita_organizer_session')
  assert(session?.httpOnly, 'browser session cookie missing or not HttpOnly')
  await page.clickText('Sign out')
  await page.waitFor(`location.pathname === '/organizer/login'`)
  const response = await fetch(`${BASE}/api/auth/organizer/session`, { headers: { Cookie: `monita_organizer_session=${session.value}` } })
  assert(response.status === 401, 'the signed-out session still works on the server')
})

await api.deleteEvent(organizer, event)
await suite.finish(page)
