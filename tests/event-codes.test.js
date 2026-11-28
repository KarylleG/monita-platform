import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createEvent, findEventById, findEventByJoinCode } from '../server/services/event-service.js'
import {
  EVENT_CODE_PATTERN,
  EVENT_CODE_WORDS,
  generateEventCode,
  normalizeEventCode
} from '../server/utils/event-codes.js'

describe('event access codes', () => {
  it('generates WORD-4DIGITS codes from the word list', () => {
    for (let i = 0; i < 2000; i++) {
      const code = generateEventCode()
      assert.match(code, EVENT_CODE_PATTERN)
      const [word, digits] = code.split('-')
      assert.ok(EVENT_CODE_WORDS.includes(word), `${word} is not in the word list`)
      assert.equal(digits.length, 4)
    }
  })

  it('uses a clean word list: unique, upper-case letters only, 3 to 8 long', () => {
    assert.equal(new Set(EVENT_CODE_WORDS).size, EVENT_CODE_WORDS.length)
    for (const word of EVENT_CODE_WORDS) assert.match(word, /^[A-Z]{3,8}$/)
  })

  it('spreads digits across the whole range, including leading zeros', () => {
    const digits = new Set()
    for (let i = 0; i < 5000; i++) digits.add(generateEventCode().slice(-4, -3))
    assert.equal(digits.size, 10)
  })

  it('normalises case, spaces and separators', () => {
    assert.equal(normalizeEventCode('MERRY-4821'), 'MERRY-4821')
    assert.equal(normalizeEventCode('  merry-4821  '), 'MERRY-4821')
    assert.equal(normalizeEventCode('Merry 4821'), 'MERRY-4821')
    assert.equal(normalizeEventCode('merry4821'), 'MERRY-4821')
    assert.equal(normalizeEventCode('noel_2026'), 'NOEL-2026')
  })

  it('reads look-alike letters in the digit part as digits', () => {
    assert.equal(normalizeEventCode('noel-2O26'), 'NOEL-2026')
    assert.equal(normalizeEventCode('GIFT-73l9'), 'GIFT-7319')
    assert.equal(normalizeEventCode('star-I0I0'), 'STAR-1010')
  })

  it('rejects anything that cannot be a code', () => {
    for (const bad of ['', 'MERRY', 'MERRY-482', 'MERRY-48211', 'NOTAWORD-1234', '4821-MERRY', 'MER RY-4821', 'MERRY--4821', 'x'.repeat(40), null, 1234]) {
      assert.equal(normalizeEventCode(bad), null, `accepted ${bad}`)
    }
  })
})

describe('event code assignment', () => {
  it('gives every event its own code and finds it again from loose input', async () => {
    const codes = new Set()
    for (let i = 0; i < 200; i++) {
      const event = await createEvent('code-owner', { name: `Event ${i}` })
      assert.match(event.joinCode, EVENT_CODE_PATTERN)
      codes.add(event.joinCode)
    }
    assert.equal(codes.size, 200, 'two events received the same code')

    const [code] = codes
    const found = await findEventByJoinCode(` ${code.toLowerCase().replace('-', ' ')} `)
    assert.equal(found.joinCode, code)
  })

  it('returns null for well-formed codes that no event uses', async () => {
    const used = new Set()
    for (let i = 0; i < 50; i++) used.add((await createEvent('o', { name: 'Taken' })).joinCode)
    let unused
    do unused = generateEventCode()
    while (used.has(unused) || (await findEventByJoinCode(unused)))
    assert.equal(await findEventByJoinCode(unused), null)
  })

  it('keeps the code when the event is renamed', async () => {
    const created = await createEvent('o', { name: 'Old name' })
    const { updateEventDetails } = await import('../server/services/event-service.js')
    const renamed = await updateEventDetails(created.id, { name: 'New name', joinCode: 'HACK-0000', organizerId: 'thief' })
    assert.equal(renamed.name, 'New name')
    assert.equal(renamed.joinCode, created.joinCode)
    assert.equal(renamed.organizerId, 'o')
    assert.equal((await findEventByJoinCode(created.joinCode)).name, 'New name')
  })
})
