/**
 * Storage-level errors shared by every repository implementation.
 * A database adapter should translate its own constraint violations into
 * these, so services never depend on a specific storage engine.
 */

export class UniqueConstraintError extends Error {
  readonly field: string

  constructor(field: string) {
    super(`Unique constraint violated on ${field}`)
    this.name = 'UniqueConstraintError'
    this.field = field
  }
}

export class DrawAlreadyFinalizedError extends Error {
  constructor() {
    super('Assignments have already been finalized')
    this.name = 'DrawAlreadyFinalizedError'
  }
}
