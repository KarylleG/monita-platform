#!/usr/bin/env node
/**
 * Runs the browser end-to-end suites in e2e/ against a running server.
 *
 *   npm run dev            # in one terminal
 *   npm run test:e2e       # in another
 *
 * Like the Bruno collection, the suites create, draw, reset and delete their
 * own data, so run them against a development or test server only, never
 * against a live event. Options (environment variables):
 *   BASE            Server URL (default http://localhost:3000)
 *   E2E_BROWSER     Path to Edge or Chrome if it is not auto-detected
 *   E2E_SCREENSHOTS Directory to save screenshots into (optional)
 * Pass suite names to run a subset, e.g. `npm run test:e2e -- responsive`.
 */
import { spawnSync } from 'node:child_process'
import { readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const e2eDir = join(root, 'e2e')
const only = process.argv.slice(2)

const suites = readdirSync(e2eDir)
  .filter((file) => file.endsWith('.e2e.mjs'))
  .filter((file) => only.length === 0 || only.some((name) => file.startsWith(name)))
  .sort()

const base = process.env.BASE || 'http://localhost:3000'
try {
  const response = await fetch(`${base}/api/health`)
  if (!response.ok) throw new Error(`status ${response.status}`)
} catch (error) {
  console.error(`Server is not reachable at ${base} (${error.message}). Start it with "npm run dev" first.`)
  process.exit(1)
}

let failed = 0
for (const suite of suites) {
  const result = spawnSync(process.execPath, [join(e2eDir, suite)], { cwd: root, stdio: 'inherit' })
  if (result.status !== 0) failed++
}

console.log(`\n${suites.length - failed}/${suites.length} suites passed`)
process.exit(failed === 0 ? 0 : 1)
