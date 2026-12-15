// Layout checks at phone, tablet and desktop widths, plus the mobile menu.
import { api, createSuite, launch, sleep } from './browser.mjs'

const suite = createSuite('Responsive layout')
const { check, assert } = suite
const page = await launch()

const DEVICES = [
  { name: 'phone', width: 375, height: 812, mobile: true },
  { name: 'tablet', width: 768, height: 1024, mobile: true },
  { name: 'desktop', width: 1280, height: 900, mobile: false }
]
const organizer = await api.createOrganizer('Layout Organizer')
const event = await api.createEvent(organizer, 'A deliberately long gift exchange name that has to wrap on phones')
const eventPath = `/organizer/events/${event.id}`
const PUBLIC_PAGES = ['/', '/register', `/register?code=${event.joinCode}`, '/login', '/organizer/login', '/organizer/register', '/privacy', '/terms']
const ORGANIZER_PAGES = ['/organizer', eventPath, `${eventPath}/participants`, `${eventPath}/assignments`]

const person = await api.register(event, 'Layout Tester', {
  wishlist: 'A long wishlist entry that should wrap nicely on small screens without overflowing its card'
})

for (const device of DEVICES) {
  await page.viewport(device.width, device.height, device.mobile)
  await page.clearOrganizerSession()

  for (const path of PUBLIC_PAGES) {
    await check(`${device.name}: ${path} has no horizontal scrolling`, async () => {
      await page.goto(path)
      assert(!(await page.hasHorizontalOverflow()), 'page is wider than the screen')
      if (path === '/') await page.screenshot(`${device.name}-home`)
    })
  }

  await check(`${device.name}: participant dashboard fits`, async () => {
    await page.eval(`sessionStorage.setItem('monita.participantToken', ${JSON.stringify(person.accessToken)})`)
    await page.goto('/dashboard')
    await page.waitFor(`document.body.innerText.includes('My registration')`)
    assert(!(await page.hasHorizontalOverflow()), 'page is wider than the screen')
  })

  for (const path of ORGANIZER_PAGES) {
    await check(`${device.name}: ${path} fits`, async () => {
      await page.useOrganizerSession(organizer)
      await page.goto(path)
      await page.waitFor(`!document.querySelector('.spinner-wrap[role=status]')`)
      assert(!(await page.hasHorizontalOverflow()), 'page is wider than the screen')
      await page.screenshot(`${device.name}${path.replace(event.id, 'event').replaceAll('/', '-')}`)
    })
  }
}

await page.viewport(375, 812, true)

await check('phone: menu button toggles navigation', async () => {
  await page.goto('/')
  assert(await page.eval(`getComputedStyle(document.querySelector('#main-menu')).display === 'none'`), 'menu open by default')
  await page.click('.menu-toggle')
  assert(await page.eval(`document.querySelector('.menu-toggle').getAttribute('aria-expanded') === 'true'`), 'aria-expanded not updated')
  assert(await page.eval(`getComputedStyle(document.querySelector('#main-menu')).display !== 'none'`), 'menu did not open')
})

await check('phone: Escape closes the menu', async () => {
  await page.press('Escape', 'Escape', 27)
  await sleep(100)
  assert(await page.eval(`getComputedStyle(document.querySelector('#main-menu')).display === 'none'`), 'menu still open')
})

await check('phone: menu closes after navigating', async () => {
  await page.click('.menu-toggle')
  await page.clickText('My dashboard', '#main-menu a')
  await page.waitFor(`location.pathname === '/dashboard'`)
  assert(await page.eval(`getComputedStyle(document.querySelector('#main-menu')).display === 'none'`), 'menu still open')
})

await api.withdraw(person)
await api.deleteEvent(organizer, event)
await suite.finish(page)
