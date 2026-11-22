#!/usr/bin/env node
/**
 * Runs the Bruno API collection against a running server.
 *
 *   npm run dev        # in one terminal
 *   npm run test:api   # in another
 *
 * The organizer key is read from NUXT_ORGANIZER_API_KEY (or from .env) and
 * passed to Bruno as the secret `organizerKey` variable, so it never has to
 * be written into the collection. Extra arguments are forwarded to `bru run`.
 * Results are written to bruno/results/latest.json (git-ignored).
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')

function readDotEnv(name) {
  const file = join(root, '.env')
  if (!existsSync(file)) return undefined
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line)
    if (match && match[1] === name) return match[2].replace(/^(['"])(.*)\1$/, '$2')
  }
  return undefined
}

const organizerKey = process.env.NUXT_ORGANIZER_API_KEY || readDotEnv('NUXT_ORGANIZER_API_KEY')
if (!organizerKey) {
  console.error('NUXT_ORGANIZER_API_KEY is not set (environment or .env).')
  process.exit(1)
}

const require = createRequire(import.meta.url)
const bruCli = join(dirname(require.resolve('@usebruno/cli/package.json')), 'bin', 'bru.js')

const args = [
  bruCli,
  'run',
  '-r',
  '--env', 'Local',
  '--env-var', `organizerKey=${organizerKey}`,
  '--reporter-json', 'results/latest.json',
  ...process.argv.slice(2)
]

mkdirSync(join(root, 'bruno', 'results'), { recursive: true })

const result = spawnSync(process.execPath, args, { cwd: join(root, 'bruno'), stdio: 'inherit' })
process.exit(result.status ?? 1)
