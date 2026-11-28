import { argon2, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

/**
 * Password hashing with Argon2id (Node's built-in crypto.argon2, so there is
 * no native dependency to compile).
 *
 * Parameters follow the OWASP Password Storage Cheat Sheet minimum for
 * Argon2id: 19 MiB memory, 2 iterations, 1 degree of parallelism. Hashes are
 * stored as standard PHC strings, so they stay verifiable by other Argon2
 * libraries (useful if storage moves to a database managed elsewhere):
 *
 *   $argon2id$v=19$m=19456,t=2,p=1$<base64 salt>$<base64 hash>
 *
 * Plain-text passwords are never stored or logged.
 */

export interface Argon2Params {
  /** Memory cost in KiB. */
  memory: number
  passes: number
  parallelism: number
  /** Hash length in bytes. */
  tagLength: number
}

const argon2Async = promisify(argon2)

export const ARGON2_PARAMS: Readonly<Argon2Params> = Object.freeze({ memory: 19456, passes: 2, parallelism: 1, tagLength: 32 })
const SALT_BYTES = 16
const VERSION = 19
// Hashing cost grows with input size; refuse absurdly long input outright.
const MAX_PASSWORD_BYTES = 1024

const PHC_PATTERN = /^\$argon2id\$v=(\d+)\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/

const b64 = (buffer: Buffer): string => buffer.toString('base64').replace(/=+$/, '')

async function derive(password: string, salt: Buffer, { memory, passes, parallelism, tagLength }: Argon2Params): Promise<Buffer> {
  return argon2Async('argon2id', { message: password, nonce: salt, memory, passes, parallelism, tagLength })
}

function assertUsablePassword(password: unknown): asserts password is string {
  if (typeof password !== 'string' || password.length === 0) {
    throw new TypeError('Password must be a non-empty string')
  }
  if (Buffer.byteLength(password, 'utf8') > MAX_PASSWORD_BYTES) {
    throw new RangeError('Password is too long to hash')
  }
}

/** Hashes a password with a fresh random salt and returns a PHC string. */
export async function hashPassword(password: string): Promise<string> {
  assertUsablePassword(password)
  const salt = randomBytes(SALT_BYTES)
  const hash = await derive(password, salt, ARGON2_PARAMS)
  const { memory, passes, parallelism } = ARGON2_PARAMS
  return `$argon2id$v=${VERSION}$m=${memory},t=${passes},p=${parallelism}$${b64(salt)}$${b64(hash)}`
}

/**
 * Checks a password against a stored PHC string in constant time.
 * Returns false (never throws) for malformed hashes or unusable input.
 */
export async function verifyPassword(password: unknown, storedHash: unknown): Promise<boolean> {
  const match = PHC_PATTERN.exec(String(storedHash ?? ''))
  if (!match || Number(match[1]) !== VERSION) return false
  try {
    assertUsablePassword(password)
  } catch {
    return false
  }
  const [, , memory, passes, parallelism, saltB64 = '', hashB64 = ''] = match
  const expected = Buffer.from(hashB64, 'base64')
  const actual = await derive(password, Buffer.from(saltB64, 'base64'), {
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
    tagLength: expected.length
  })
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

/** True when a stored hash was made with weaker parameters than today's. */
export function needsRehash(storedHash: unknown): boolean {
  const match = PHC_PATTERN.exec(String(storedHash ?? ''))
  if (!match) return true
  const [version, memory, passes, parallelism] = match.slice(1, 5).map(Number) as [number, number, number, number]
  return version !== VERSION ||
    memory < ARGON2_PARAMS.memory ||
    passes < ARGON2_PARAMS.passes ||
    parallelism !== ARGON2_PARAMS.parallelism
}

// Hash of a random value nobody knows. Verifying against it when an email
// is unknown makes failed logins take the same time either way, so response
// timing does not reveal which emails have accounts.
let dummyHash: string | null = null
export async function verifyAgainstDummy(password: unknown): Promise<false> {
  dummyHash ??= await hashPassword(randomBytes(32).toString('base64url'))
  await verifyPassword(typeof password === 'string' && password ? password : 'x', dummyHash)
  return false
}
