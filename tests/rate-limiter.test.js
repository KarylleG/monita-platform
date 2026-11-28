import assert from 'node:assert/strict'
import { afterEach, describe, it, mock } from 'node:test'
import { createRateLimiter } from '../server/utils/rate-limiter.ts'

describe('rate limiter', () => {
  afterEach(() => mock.timers.reset())

  it('blocks after the limit and reports when to retry', () => {
    mock.timers.enable({ apis: ['Date'], now: 0 })
    const limiter = createRateLimiter({ limit: 3, windowMs: 60_000 })
    assert.equal(limiter.hit('a').limited, false)
    assert.equal(limiter.hit('a').limited, false)
    assert.equal(limiter.check('a').limited, false)
    assert.equal(limiter.hit('a').limited, true)
    mock.timers.tick(15_000)
    assert.deepEqual(limiter.check('a'), { limited: true, retryAfterSeconds: 45 })
  })

  it('keeps keys independent', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 })
    limiter.hit('a')
    assert.equal(limiter.check('a').limited, true)
    assert.equal(limiter.check('b').limited, false)
  })

  it('opens again when the window ends or the key is reset', () => {
    mock.timers.enable({ apis: ['Date'], now: 0 })
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000 })
    limiter.hit('a')
    mock.timers.tick(1_000)
    assert.equal(limiter.check('a').limited, false)
    limiter.hit('a')
    limiter.reset('a')
    assert.equal(limiter.check('a').limited, false)
  })

  it('stays within its key budget', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 3 })
    for (const key of ['a', 'b', 'c', 'd']) limiter.hit(key)
    assert.equal(limiter.check('a').limited, false, 'oldest key was not evicted')
    assert.equal(limiter.check('d').limited, true)
  })
})
