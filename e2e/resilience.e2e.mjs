// Network failures, duplicate submissions, authorization and accessibility.
import { BASE, api, createSuite, launch, sleep } from './browser.mjs'

const suite = createSuite('Resilience, security and accessibility')
const { check, assert } = suite
const page = await launch()
const organizer = await api.createOrganizer('Resilience Organizer')
const event = await api.createEvent(organizer, 'Resilience exchange')
const joinPath = `/register?code=${event.joinCode}`
const API_PATTERN = `${BASE}/api/*`
const stamp = Date.now()
let token = '' // session token (from signing in through the API)
let accessCode = '' // personal access code shown after registration
const rapidEmail = `rapid${stamp}@example.com`

const blockApi = () => page.send('Network.setBlockedURLs', { urls: [API_PATTERN] })
const unblockApi = () => page.send('Network.setBlockedURLs', { urls: [] })

await check('network failure while registering keeps the form and explains', async () => {
  await page.goto(joinPath)
  await page.waitFor(`!!document.querySelector('#register-fullName')`)
  await page.type('#register-fullName', 'Offline Person')
  await page.type('#register-email', `offline${stamp}@example.com`)
  await blockApi()
  try {
    await page.clickText('Register me')
    await page.waitFor(`document.body.innerText.includes('could not reach the server')`)
    assert(await page.exists('#register-fullName'), 'form disappeared')
  } finally {
    await unblockApi()
  }
})

await check('rapid repeated clicks register only once', async () => {
  const before = await api.count(organizer, event)
  await page.type('#register-email', `rapid${stamp}@example.com`)
  await page.eval(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('Register me')); b.click(); b.click(); b.click() })()`)
  await page.waitFor(`!!document.querySelector('#access-token')`)
  await sleep(400)
  assert((await api.count(organizer, event)) === before + 1, 'duplicate registrations were created')
  await page.click('.token-row button')
  accessCode = await page.eval(`document.querySelector('#access-token').value`)
  token = (await api.login(rapidEmail, accessCode)).accessToken
})

await check('duplicate email is reported on the email field', async () => {
  await page.goto(joinPath)
  await page.waitFor(`!!document.querySelector('#register-fullName')`)
  await page.type('#register-fullName', 'Same Email')
  await page.type('#register-email', `RAPID${stamp}@example.com`)
  await page.clickText('Register me')
  await page.waitFor(`document.querySelector('#register-email').getAttribute('aria-invalid') === 'true' && document.body.innerText.includes('already registered')`)
})

await check('participants cannot open organizer pages', async () => {
  await page.eval(`sessionStorage.clear(); sessionStorage.setItem('monita.participantToken', ${JSON.stringify(token)})`)
  await page.goto(`/organizer/events/${event.id}/participants`)
  await page.waitFor(`location.pathname === '/organizer/login'`)
})

await check('a participant key does not work as an organizer password', async () => {
  await page.waitFor(`!!document.querySelector('#organizer-email')`)
  await page.type('#organizer-email', organizer.email)
  await page.type('#organizer-password', accessCode)
  await page.clickText('Sign in as organizer')
  await page.waitFor(`document.body.innerText.includes('email and password combination is not correct')`)
})

await check('a tampered participant token ends the session', async () => {
  await page.eval(`sessionStorage.setItem('monita.participantToken', 'tamperedToken123')`)
  await page.goto('/dashboard')
  await page.waitFor(`location.pathname === '/login' && document.body.innerText.includes('session ended')`)
  assert(!(await page.eval(`sessionStorage.getItem('monita.participantToken')`)), 'bad token kept')
})

await check('external redirect targets are ignored after sign in', async () => {
  await page.goto('/login?redirect=//evil.example.com')
  await page.type('#login-email', rapidEmail)
  await page.type('#login-code', accessCode)
  await page.clickText('Sign in')
  await page.waitFor(`location.pathname === '/dashboard' && location.origin === ${JSON.stringify(new URL(BASE).origin)}`)
})

await check('dashboard load failure offers a working retry', async () => {
  await blockApi()
  try {
    await page.goto('/dashboard')
    await page.waitFor(`document.body.innerText.includes('Try again')`)
  } finally {
    await unblockApi()
  }
  await page.clickText('Try again')
  await page.waitFor(`document.body.innerText.includes('My registration')`)
})

await check('"keep me signed in" uses localStorage and sign out clears it', async () => {
  await page.eval(`sessionStorage.clear(); localStorage.clear()`)
  await page.goto('/login')
  await page.type('#login-email', rapidEmail)
  await page.type('#login-code', accessCode)
  await page.click('.check input')
  await page.clickText('Sign in')
  await page.waitFor(`location.pathname === '/dashboard'`)
  assert(await page.eval(`!!localStorage.getItem('monita.participantToken') && !sessionStorage.getItem('monita.participantToken')`), 'token not remembered')
  await page.clickText('Sign out')
  await page.waitFor(`location.pathname === '/'`)
  assert(await page.eval(`!localStorage.getItem('monita.participantToken')`), 'token left in localStorage')
})

await check('first Tab reaches a visible skip link, then a focus ring', async () => {
  await page.goto('/')
  await page.press('Tab', 'Tab', 9)
  assert(await page.eval(`document.activeElement.classList.contains('skip-link')`), 'skip link is not first')
  assert(await page.eval(`document.activeElement.getBoundingClientRect().top >= 0`), 'skip link stays off screen')
  await page.press('Tab', 'Tab', 9)
  assert(await page.eval(`getComputedStyle(document.activeElement).boxShadow !== 'none'`), 'no visible focus ring')
})

await check('dialogs trap focus, close on Escape and restore focus', async () => {
  await page.eval(`sessionStorage.setItem('monita.participantToken', ${JSON.stringify(token)})`)
  await page.goto('/dashboard')
  await page.waitFor(`document.body.innerText.includes('Withdraw registration')`)
  await page.eval(`[...document.querySelectorAll('button')].find((b) => b.innerText.includes('Withdraw registration')).focus()`)
  await page.clickText('Withdraw registration')
  await page.waitFor(`!!document.querySelector('[role=dialog]')`)
  for (let i = 0; i < 5; i++) await page.press('Tab', 'Tab', 9)
  assert(await page.eval(`document.querySelector('[role=dialog]').contains(document.activeElement)`), 'focus escaped the dialog')
  await page.press('Escape', 'Escape', 27)
  await sleep(300)
  assert(!(await page.exists('[role=dialog]')), 'Escape did not close the dialog')
  assert(await page.eval(`document.activeElement.innerText.includes('Withdraw registration')`), 'focus not restored')
})

await check('reduced motion reveals immediately without confetti', async () => {
  const others = [await api.register(event, 'Motion A'), await api.register(event, 'Motion B')]
  const draw = `/events/${event.id}/assignments`
  await api.organizer(organizer, 'DELETE', draw)
  await api.organizer(organizer, 'POST', draw)
  await page.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  try {
    await page.goto('/reveal')
    await page.waitFor(`!!document.querySelector('.gift-button')`)
    await page.click('.gift-button')
    assert(await page.exists('#recipient-name'), 'reveal was delayed')
    assert(await page.eval(`getComputedStyle(document.querySelector('.confetti')).display === 'none'`), 'confetti shown')
  } finally {
    await page.send('Emulation.setEmulatedMedia', { features: [] })
    await api.organizer(organizer, 'DELETE', draw)
    for (const person of others) await api.withdraw(person)
  }
})

const me = await (await fetch(`${BASE}/api/participants/me`, { headers: { Authorization: `Bearer ${token}` } })).json()
if (me.participant) await api.withdraw({ participant: me.participant, accessToken: token })
await api.deleteEvent(organizer, event)
await suite.finish(page)
