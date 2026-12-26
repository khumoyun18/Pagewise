import test from 'node:test'
import assert from 'node:assert/strict'
import { parseResults, order, sampleResults, level, format, difference } from '../src/results.js'

const entry = { id: 1, date: '2026-12-24', score: 9, max: 12, type: 'raw', skill: 'CO' }

test('v1 data survives a JSON round trip, including zero scores', () => {
  const results = [entry, { ...entry, id: 2, score: 0 }, ...sampleResults()]
  assert.deepEqual(parseResults(JSON.stringify(results)), results)
})

test('raw scores compare by percentage points, only within one skill and scale', () => {
  assert.equal(format(entry), '75%')
  assert.equal(level(entry), null)
  assert.equal(difference(entry, { ...entry, score: 2, max: 3 }), 8.3)
  assert.equal(difference(entry, { ...entry, skill: 'CE' }), null)
  assert.equal(difference(entry, { ...entry, type: 'TCF' }), null)
  assert.equal(difference(entry), null)
})

test('sort by local calendar day then id', () => {
  const sameDay = { ...entry, id: 2 }
  const older = { ...entry, id: 3, date: '2026-12-23' }
  assert.deepEqual([sameDay, older, entry].sort(order), [older, entry, sameDay])
})

test('B2 and adjacent boundaries use each scale separately', () => {
  for (const [type, scores] of [
    ['TCF', [399, 400, 499, 500]],
    ['/20', [9, 10, 13, 14]],
  ]) {
    assert.deepEqual(
      scores.map((score) => level({ type, score })),
      ['B1', 'B2', 'B2', 'C1'],
    )
  }
})

test('reject the entire import if any row is invalid', () => {
  for (const invalid of [
    { date: '2026-02-29' },
    { score: -1 },
    { score: 13 },
    { score: '9' },
    { max: 0 },
    { skill: 'other' },
    { type: 'TCF', max: 20 },
    { skill: 'EO', type: 'TCF', max: 699 },
    { type: '/20', max: 20 },
    { id: 1 },
  ]) {
    assert.throws(() => parseResults(JSON.stringify([entry, { ...entry, id: 2, ...invalid }])))
  }
  for (const text of ['invalid', 'null', '{}', '[null]']) assert.throws(() => parseResults(text))
})
