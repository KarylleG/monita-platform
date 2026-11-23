/**
 * Minimal headless-browser driver for the end-to-end suites.
 *
 * Talks to Microsoft Edge or Google Chrome over the Chrome DevTools Protocol
 * using Node's built-in WebSocket, so no extra test dependencies are needed.
 * Set E2E_BROWSER to the browser executable if it is not auto-detected.
 */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const BASE = (process.env.BASE || 'http://localhost:3000').replace(/\/$/, '')
export const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const screenshotDir = process.env.E2E_SCREENSHOTS ? resolve(process.env.E2E_SCREENSHOTS) : null

const BROWSER_CANDIDATES = [
  process.env.E2E_BROWSER,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/microsoft-edge'
].filter(Boolean)

/** Organizer key from the environment or .env (never printed). */
export function organizerKey() {
  if (process.env.NUXT_ORGANIZER_API_KEY) return process.env.NUXT_ORGANIZER_API_KEY
  const file = join(root, '.env')
  if (!existsSync(file)) throw new Error('NUXT_ORGANIZER_API_KEY is not set (environment or .env).')
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*NUXT_ORGANIZER_API_KEY\s*=\s*(.*?)\s*$/.exec(line)
    if (match) return match[1].replace(/^(['"])(.*)\1$/, '$2')
  }
  throw new Error('NUXT_ORGANIZER_API_KEY is not set (environment or .env).')
}

/** Small helpers that call the real API directly to arrange test data. */
export const api = {
  async register(fullName, extra = {}) {
    const email = `${fullName.replace(/\W/g, '').toLowerCase()}${Date.now()}${Math.floor(Math.random() * 1e4)}@example.com`
    const response = await fetch(`${BASE}/api/participants`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fullName, email, ...extra })
    })
    if (response.status !== 201) throw new Error(`register ${fullName} failed with ${response.status}`)
    return response.json()
  },
  async withdraw({ participant, accessToken }) {
    await fetch(`${BASE}/api/participants/${participant.id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${accessToken}` } })
  },
  organizer(method, path) {
    return fetch(`${BASE}/api/organizer${path}`, { method, headers: { Authorization: `Bearer ${organizerKey()}` } })
  },
  async count() {
    return (await (await api.organizer('GET', '/participants/count')).json()).count
  }
}

export async function launch({ port = 9333 + Math.floor(Math.random() * 500) } = {}) {
  const executable = BROWSER_CANDIDATES.find((path) => existsSync(path))
  if (!executable) throw new Error('No Edge or Chrome found. Set E2E_BROWSER to the browser executable.')

  const profileDir = join(tmpdir(), `monita-e2e-${port}`)
  rmSync(profileDir, { recursive: true, force: true })
  mkdirSync(profileDir, { recursive: true })

  const proc = spawn(executable, [
    '--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', 'about:blank'
  ], { stdio: 'ignore' })

  let target
  for (let attempt = 0; attempt < 80 && !target; attempt++) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
      target = targets.find((entry) => entry.type === 'page')
    } catch {
      // Browser still starting.
    }
    if (!target) await sleep(250)
  }
  if (!target) throw new Error('Browser did not expose a debuggable page')

  const socket = new WebSocket(target.webSocketDebuggerUrl)
  await new Promise((ok, fail) => {
    socket.addEventListener('open', ok, { once: true })
    socket.addEventListener('error', fail, { once: true })
  })
  const page = new Page(socket, proc, profileDir)
  await page.init()
  return page
}

class Page {
  constructor(socket, proc, profileDir) {
    this.socket = socket
    this.proc = proc
    this.profileDir = profileDir
    this.nextId = 0
    this.pending = new Map()
    this.listeners = []
    this.consoleErrors = []

    socket.addEventListener('message', ({ data }) => {
      const message = JSON.parse(data)
      if (message.id && this.pending.has(message.id)) {
        const { resolve: done, reject } = this.pending.get(message.id)
        this.pending.delete(message.id)
        if (message.error) reject(new Error(message.error.message))
        else done(message.result)
        return
      }
      if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
        this.consoleErrors.push(message.params.args.map((arg) => arg.value ?? arg.description ?? '').join(' '))
      }
      if (message.method === 'Runtime.exceptionThrown') {
        const details = message.params.exceptionDetails
        this.consoleErrors.push(`Uncaught ${details.exception?.description ?? details.text}`)
      }
      if (message.method === 'Log.entryAdded' && message.params.entry.level === 'error') {
        this.consoleErrors.push(`${message.params.entry.text} ${message.params.entry.url ?? ''}`)
      }
      for (const listener of this.listeners) listener(message)
    })
  }

  send(method, params = {}) {
    const id = ++this.nextId
    this.socket.send(JSON.stringify({ id, method, params }))
    return new Promise((done, reject) => this.pending.set(id, { resolve: done, reject }))
  }

  async init() {
    await this.send('Page.enable')
    await this.send('Runtime.enable')
    await this.send('Log.enable')
    await this.send('Network.enable')
    await this.viewport(1280, 900)
  }

  async viewport(width, height, mobile = false) {
    this.width = width
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })
  }

  async goto(path) {
    const loaded = new Promise((done) => {
      const listener = (message) => {
        if (message.method !== 'Page.loadEventFired') return
        this.listeners = this.listeners.filter((entry) => entry !== listener)
        done()
      }
      this.listeners.push(listener)
    })
    await this.send('Page.navigate', { url: path.startsWith('http') ? path : BASE + path })
    await loaded
    await sleep(400)
  }

  async eval(expression) {
    const result = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (result.exceptionDetails) {
      throw new Error(`Evaluation failed: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`)
    }
    return result.result.value
  }

  async waitFor(expression, { timeout = 8000 } = {}) {
    const started = Date.now()
    while (Date.now() - started < timeout) {
      try {
        if (await this.eval(expression)) return
      } catch {
        // Page may be navigating.
      }
      await sleep(100)
    }
    throw new Error(`Timed out waiting for: ${expression}`)
  }

  text(selector) {
    return this.eval(`document.querySelector(${JSON.stringify(selector)})?.innerText ?? null`)
  }

  exists(selector) {
    return this.eval(`!!document.querySelector(${JSON.stringify(selector)})`)
  }

  async click(selector) {
    const found = await this.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return false; el.click(); return true })()`)
    if (!found) throw new Error(`Element not found: ${selector}`)
    await sleep(150)
  }

  /** Clicks the first visible element whose text contains `text`. */
  async clickText(text, scope = 'button, a') {
    const found = await this.eval(`(() => {
      const el = [...document.querySelectorAll(${JSON.stringify(scope)})]
        .find((node) => node.innerText.trim().includes(${JSON.stringify(text)}) && node.offsetParent !== null)
      if (!el) return false
      el.click()
      return true
    })()`)
    if (!found) throw new Error(`No visible element with text: ${text}`)
    await sleep(150)
  }

  /** Sets an input's value the way typing would, so v-model updates. */
  async type(selector, value) {
    const found = await this.eval(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)})
      if (!el) return false
      el.focus()
      el.value = ${JSON.stringify(value)}
      el.dispatchEvent(new Event('input', { bubbles: true }))
      el.blur()
      return true
    })()`)
    if (!found) throw new Error(`Input not found: ${selector}`)
  }

  async press(key, code = key, keyCode = 0) {
    await this.send('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: keyCode })
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: keyCode })
    await sleep(80)
  }

  /** True when the page is wider than the emulated device (horizontal scroll). */
  hasHorizontalOverflow() {
    return this.eval(`document.documentElement.scrollWidth > ${this.width} + 1`)
  }

  /** Saves a screenshot when E2E_SCREENSHOTS is set; otherwise does nothing. */
  async screenshot(name) {
    if (!screenshotDir) return
    mkdirSync(screenshotDir, { recursive: true })
    const { data } = await this.send('Page.captureScreenshot', { format: 'png' })
    writeFileSync(join(screenshotDir, `${name}.png`), Buffer.from(data, 'base64'))
  }

  /** Console errors except expected HTTP failures the browser logs for 4xx responses. */
  unexpectedErrors() {
    return this.consoleErrors.filter((error) => !/status of (401|404|409)|ERR_BLOCKED_BY_CLIENT/.test(error))
  }

  async close() {
    try {
      await this.send('Browser.close')
    } catch {
      // Already closed.
    }
    this.proc.kill()
    await sleep(300)
    rmSync(this.profileDir, { recursive: true, force: true, maxRetries: 3 })
  }
}

/** Collects named checks and reports them; exit code reflects failures. */
export function createSuite(name) {
  const results = []
  console.log(`\n${name}`)
  return {
    async check(label, fn) {
      try {
        await fn()
        results.push({ label, ok: true })
        console.log(`  ✓ ${label}`)
      } catch (error) {
        results.push({ label, ok: false })
        console.log(`  ✗ ${label}\n      ${String(error.message).split('\n')[0]}`)
      }
    },
    assert(condition, message) {
      if (!condition) throw new Error(message)
    },
    async finish(page) {
      if (page) {
        const errors = page.unexpectedErrors()
        results.push({ label: 'no unexpected console errors', ok: errors.length === 0 })
        console.log(errors.length ? `  ✗ console errors:\n      ${errors.join('\n      ')}` : '  ✓ no unexpected console errors')
        await page.close()
      }
      const passed = results.filter((result) => result.ok).length
      console.log(`  ${passed}/${results.length} passed`)
      process.exit(passed === results.length ? 0 : 1)
    }
  }
}
