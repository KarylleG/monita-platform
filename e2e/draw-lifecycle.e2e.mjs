// Organizer sign in, overview, participants, draw, reveal, reset and completion.
import { api, createSuite, launch, organizerKey, sleep } from './browser.mjs'

const suite = createSuite('Organizer and draw lifecycle')
const { check, assert } = suite
const page = await launch()

await api.organizer('DELETE', '/assignments') // Start from an open draw.
const people = [
  await api.register('Ana Reyes', { wishlist: 'Plants', dislikes: 'Mugs', notes: 'Loves green' }),
  await api.register('Ben Cruz', { wishlist: 'Board games' }),
  await api.register('Cara Lim', { wishlist: 'Tea' })
]
const [ana] = people

async function signInOrganizer() {
  await page.goto('/organizer/login')
  await page.waitFor(`!!document.querySelector('#organizer-key')`)
  await page.type('#organizer-key', organizerKey())
  await page.clickText('Sign in as organizer')
  await page.waitFor(`location.pathname === '/organizer'`)
}

async function signInParticipant(token) {
  await page.eval(`sessionStorage.clear(); localStorage.clear()`)
  await page.goto('/login')
  await page.waitFor(`!!document.querySelector('#login-token')`)
  await page.type('#login-token', token)
  await page.clickText('Sign in')
  await page.waitFor(`location.pathname === '/dashboard'`)
}

await check('organizer pages require sign in', async () => {
  await page.goto('/organizer/assignments')
  await page.waitFor(`location.pathname === '/organizer/login'`)
})

await check('wrong organizer key is rejected', async () => {
  await page.waitFor(`!!document.querySelector('#organizer-key')`)
  await page.type('#organizer-key', 'definitely-not-the-right-key')
  await page.clickText('Sign in as organizer')
  await page.waitFor(`document.body.innerText.includes('organizer key is not correct')`)
})

await check('overview shows live statistics', async () => {
  await signInOrganizer()
  await page.waitFor(`document.body.innerText.includes('Registered participants')`)
  const total = await api.count()
  assert(await page.eval(`[...document.querySelectorAll('.stat-value')][0].innerText.trim() === '${total}'`), 'participant count mismatch')
  await page.screenshot('organizer-overview')
})

await check('participant list supports search and details', async () => {
  await page.goto('/organizer/participants')
  await page.waitFor(`document.querySelectorAll('.p-grid li').length >= 3`)
  await page.type('#participant-search', 'Ben Cruz')
  await page.waitFor(`document.querySelectorAll('.p-grid li').length === 1`)
  await page.clickText('View details')
  await page.waitFor(`document.querySelector('[role=dialog]')?.innerText.includes('Board games')`)
  await page.press('Escape', 'Escape', 27)
  await page.waitFor(`!document.querySelector('[role=dialog]')`)
})

await check('participant sees that the draw is pending', async () => {
  await signInParticipant(ana.accessToken)
  await page.goto('/reveal')
  await page.waitFor(`document.body.innerText.includes('been drawn yet')`)
})

await check('cancelling the draw confirmation changes nothing', async () => {
  await signInOrganizer()
  await page.goto('/organizer/assignments')
  await page.waitFor(`document.body.innerText.includes('Ready to draw')`)
  await page.clickText('Draw names')
  await page.waitFor(`!!document.querySelector('[role=dialog]')`)
  await page.clickText('Cancel', '[role=dialog] button')
  const status = await (await api.organizer('GET', '/participants/count')).json()
  assert(!status.assignmentsFinalized, 'cancel still drew names')
})

await check('confirming the draw shows the completion page', async () => {
  await page.clickText('Draw names')
  await page.waitFor(`!!document.querySelector('[role=dialog]')`)
  await page.clickText('Yes, draw names')
  await page.waitFor(`location.pathname === '/organizer/complete' && document.body.innerText.includes('Assignments complete')`, { timeout: 10000 })
  await sleep(1200)
  await page.screenshot('completion')
})

await check('pairings are hidden until requested', async () => {
  const total = await api.count()
  await page.goto('/organizer/assignments')
  await page.waitFor(`document.body.innerText.includes('Names have been drawn')`)
  assert(!(await page.exists('.pairs-table')), 'pairings visible by default')
  await page.clickText('Show pairings')
  await page.waitFor(`document.querySelectorAll('.pairs-table tbody tr').length === ${total}`)
})

await check('participant reveals exactly their backend assignment', async () => {
  await signInParticipant(ana.accessToken)
  await page.waitFor(`document.body.innerText.includes('Ready to reveal')`)
  await page.clickText('Reveal my Monito/Monita', 'main a')
  await page.waitFor(`!!document.querySelector('.gift-button')`)
  await page.click('.gift-button')
  await page.waitFor(`!!document.querySelector('#recipient-name')`, { timeout: 4000 })
  const shown = await page.text('#recipient-name')
  const response = await fetch(`${process.env.BASE || 'http://localhost:3000'}/api/participants/me/assignment`, { headers: { Authorization: `Bearer ${ana.accessToken}` } })
  const assignment = await response.json()
  assert(shown === assignment.recipient.fullName, 'reveal does not match the backend')
  assert(shown !== 'Ana Reyes', 'participant was shown themselves')
  assert(await page.eval(`document.activeElement.id === 'recipient-name'`), 'focus did not move to the reveal')
  await sleep(1200)
  await page.screenshot('reveal')
})

await check('registration is closed while the draw is final', async () => {
  await page.eval(`sessionStorage.clear()`)
  await page.goto('/register')
  await page.type('#register-fullName', 'Late Comer')
  await page.type('#register-email', `late${Date.now()}@example.com`)
  await page.clickText('Register me')
  await page.waitFor(`document.body.innerText.includes('Registration is closed')`)
})

await check('reset asks for confirmation and reopens registration', async () => {
  await signInOrganizer()
  await page.goto('/organizer/assignments')
  await page.waitFor(`document.body.innerText.includes('Reset assignments')`)
  await page.clickText('Reset assignments')
  await page.waitFor(`!!document.querySelector('[role=dialog]')`)
  await page.clickText('Yes, reset assignments')
  await page.waitFor(`document.body.innerText.includes('Ready to draw') && !document.querySelector('[role=dialog]')`)
})

await check('completion page reports when no draw exists', async () => {
  await page.goto('/organizer/complete')
  await page.waitFor(`document.body.innerText.includes('No assignments yet')`)
})

await check('an invalid stored organizer key ends the session', async () => {
  await page.eval(`sessionStorage.setItem('monita.organizerKey', 'stale-key-stale-key-stale-key-stale')`)
  await page.goto('/organizer')
  await page.waitFor(`location.pathname === '/organizer/login' && location.search.includes('expired')`)
})

for (const person of people) await api.withdraw(person)
await suite.finish(page)
