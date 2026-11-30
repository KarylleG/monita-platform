import { MongoClient } from 'mongodb'
import type { ClientSession, Db } from 'mongodb'

/**
 * The shared MongoDB connection.
 *
 * - The connection string comes from the MONGODB_URI environment variable
 *   (a lower-case `mongodb_uri` is accepted too). It is read on the server at
 *   runtime only: never through runtimeConfig in nuxt.config.ts, which would
 *   copy it into the build output, and never sent to the browser.
 * - The database name is MONGODB_DATABASE, else the one in the URI path
 *   (mongodb+srv://.../monita), else "monita". MongoDB creates the database
 *   and collections on first use.
 * - One client is shared by every request (the driver pools connections). A
 *   failed attempt is forgotten, so the next request simply tries again.
 */

const DEFAULT_DATABASE = 'monita'

interface MongoConnection {
  client: MongoClient
  db: Db
}

let connection: Promise<MongoConnection> | null = null

/** The configured connection string, or null when MongoDB is not configured. */
export function getMongoUri(): string | null {
  const value = (process.env.MONGODB_URI ?? process.env.mongodb_uri ?? '').trim()
  return value || null
}

export function isMongoConfigured(): boolean {
  return getMongoUri() !== null
}

/** Which database to use (see the module comment). */
export function getDatabaseName(uri: string | null = getMongoUri()): string {
  const configured = (process.env.MONGODB_DATABASE ?? '').trim()
  if (configured) return configured
  if (uri) {
    try {
      const path = decodeURIComponent(new URL(uri).pathname.replace(/^\/+/, ''))
      if (path) return path
    } catch {
      // Not parseable as a URL; fall back to the default name.
    }
  }
  return DEFAULT_DATABASE
}

async function connect(): Promise<MongoConnection> {
  const uri = getMongoUri()
  if (!uri) throw new Error('MONGODB_URI is not set')
  const client = new MongoClient(uri, {
    appName: 'monita-platform',
    // Fail a request within seconds when the cluster cannot be reached.
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000
  })
  await client.connect()
  return { client, db: client.db(getDatabaseName(uri)) }
}

function connection$(): Promise<MongoConnection> {
  connection ??= connect().catch((error: unknown) => {
    connection = null
    throw error
  })
  return connection
}

/** The application database (connects on first use). */
export async function getMongoDb(): Promise<Db> {
  return (await connection$()).db
}

export async function getMongoClient(): Promise<MongoClient> {
  return (await connection$()).client
}

/** Closes the shared client (used by tests and on server shutdown). */
export async function closeMongo(): Promise<void> {
  const current = connection
  connection = null
  if (current) await (await current.catch(() => null))?.client.close()
}

/**
 * True when MongoDB refused a transaction because the server is a
 * standalone instance (transactions need a replica set or Atlas cluster).
 */
export function isTransactionUnsupported(error: unknown): boolean {
  const { code, message } = (error ?? {}) as { code?: unknown, message?: unknown }
  return code === 20 || /Transaction numbers are only allowed|transactions are not supported/i.test(String(message ?? ''))
}

/**
 * Runs `work` inside a multi-document transaction (retried by the driver on
 * transient errors). Throws whatever `work` throws; check
 * isTransactionUnsupported() to fall back on standalone servers.
 */
export async function withTransaction<T>(work: (session: ClientSession) => Promise<T>): Promise<T> {
  const client = await getMongoClient()
  return client.withSession((session) => session.withTransaction(() => work(session)))
}

/** True for driver errors that mean the database could not be reached. */
export function isMongoUnavailable(error: unknown): boolean {
  const name = String((error as { name?: unknown } | null)?.name ?? '')
  return /^Mongo(ServerSelection|Network|NetworkTimeout|NotConnected|Topology|ServerClosed)/.test(name)
}

/** Duplicate key (unique index) violation; returns the offending field, or null. */
export function duplicateKeyField(error: unknown): string | null {
  const { code, keyPattern } = (error ?? {}) as { code?: unknown, keyPattern?: Record<string, unknown> }
  if (code !== 11000) return null
  const fields = Object.keys(keyPattern ?? {})
  return fields.at(-1) ?? 'unknown'
}
