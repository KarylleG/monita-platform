#!/usr/bin/env node
/**
 * Runs the Bruno API collection against a running server.
 *
 *   npm run dev        # in one terminal
 *   npm run test:api   # in another
 *
 * The collection registers its own organizer accounts, so no secrets are
 * needed. Bruno's cookie jar is disabled: each request sends the organizer
 * session cookie explicitly, which keeps "no session" tests honest.
 * Extra arguments are forwarded to `bru run`.
 * Results are written to bruno/results/latest.json (git-ignored).
 */
import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const require = createRequire(import.meta.url)
const bruCli = join(dirname(require.resolve('@usebruno/cli/package.json')), 'bin', 'bru.js')

const args = [
  bruCli,
  'run',
  '-r',
  '--env', 'Local',
  '--disable-cookies',
  '--reporter-json', 'results/latest.json',
  ...process.argv.slice(2)
]

mkdirSync(join(root, 'bruno', 'results'), { recursive: true })

const result = spawnSync(process.execPath, args, { cwd: join(root, 'bruno'), stdio: 'inherit' })
process.exit(result.status ?? 1)
