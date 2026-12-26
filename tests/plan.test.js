import test from 'node:test'
import assert from 'node:assert/strict'
import {
  schedule,
  daysBetween,
  offsetDate,
  suggested,
  summarize,
  setMark,
  linkedTask,
  averages,
  decode,
  encode,
} from '../src/plan.js'

const plan = { start: '2026-12-25', exam: '2027-01-14', minutes: 60, total: 60, marks: {} }
const score = { id: 1, date: plan.start, skill: 'CO', type: 'raw', max: 10, score: 8 }

test('20 days include today and exclude exam day, with balanced skills', () => {
  assert.equal(suggested(20, 60), 60)
  const days = schedule(plan)
  assert.equal(days.length, 20)
  assert.equal(days[0].date, plan.start)
  assert.equal(days.at(-1).date, '2027-01-13')
  assert.equal(days.at(-1).phase, 'Takrorlash')
  const tasks = days.flatMap((d) => d.tasks)
  assert.equal(new Set(tasks.map((t) => t.key)).size, 60)
  for (const skill of ['CO', 'CE', 'Grammaire', 'EE', 'EO'])
    assert.equal(tasks.filter((t) => t.skill === skill).length, 12)
})

test('manual totals and minutes are distributed without losing remainders', () => {
  const days = schedule({ ...plan, total: 48, minutes: 61 })
  assert.equal(days.flatMap((d) => d.tasks).length, 48)
  for (const { tasks } of days) {
    assert.ok([2, 3].includes(tasks.length))
    assert.equal(
      tasks.reduce((sum, t) => sum + t.duration, 0),
      61,
    )
    assert.equal(new Set(tasks.map((t) => t.skill)).size, tasks.length)
  }
})

test('calendar works across leap days and for a single day', () => {
  assert.equal(offsetDate('2028-02-28', 1), '2028-02-29')
  assert.equal(daysBetween('2028-02-28', '2028-03-01'), 2)
  assert.equal(schedule({ ...plan, exam: '2026-12-26', total: 1 })[0].tasks[0].duration, 60)
})

test('mark, undo and calculate completion independently of exam scores', () => {
  const marked = setMark(setMark(plan, '0', 'done', 1), '1', 'missed')
  assert.equal(linkedTask(marked, 1), '0')
  assert.deepEqual(summarize(schedule(marked)[0].tasks), {
    done: 1,
    missed: 1,
    remaining: 1,
    percent: 33,
  })
  assert.deepEqual(setMark(marked, '1', null).marks, { 0: { status: 'done', resultId: 1 } })
  assert.deepEqual(plan.marks, {})
})

test('raw scores are weighted by question count, scales stay separate', () => {
  const rows = [
    score,
    { ...score, max: 20, score: 10 },
    { type: 'TCF', max: 699, score: 450 },
    { type: '/20', max: 20, score: 13 },
    { type: '/20', max: 20, score: 10 },
  ]
  assert.deepEqual(
    averages(rows).map((a) => a.value),
    ['60%', '450 ball', '11,5/20'],
  )
})

test('old arrays and linked plans round trip, broken links and invalid plans fail', () => {
  const linked = setMark(plan, '0', 'done', 1)
  const load = (p) => decode(JSON.stringify(encode([score], p)))
  assert.deepEqual(load(null), { results: [score], plan: null })
  assert.deepEqual(load(linked), { results: [score], plan: linked })
  for (const change of [
    { minutes: 0 },
    { total: 101 },
    { exam: plan.start },
    { marks: { 0: { status: 'done', resultId: 2 } } },
    { marks: { 1: { status: 'done', resultId: 1 } } },
    { marks: { 60: { status: 'done' } } },
  ]) {
    assert.throws(() => load({ ...plan, ...change }))
  }
})
