import test from 'node:test'
import assert from 'node:assert/strict'
import { tcfDays, tcfTasks, withTcfScore } from '../src/tcf20.js'
import { initialState, validate } from '../src/exams.js'

test('TCF-20-kun checklist keeps the daily groups, test numbering and last-day review', () => {
  assert.equal(tcfTasks.length, 337)
  assert.equal(tcfDays.length, 20)
  for (let i = 0; i < 19; i++) {
    const groups = tcfDays[i],
      d = i + 1
    assert.deepEqual(
      groups.map((g) => g.tasks.length),
      [d % 2 ? 2 : 4, d % 4 === 2 ? 2 : 4, 2, 4, 4, 1],
    )
    assert.equal(groups[2].tasks[0].max, 30)
    assert.ok(
      groups.slice(0, 2).every((g) => g.tasks.every((t, i) => (i % 2 ? !t.max : t.max === 39))),
    )
  }
  assert.deepEqual(
    tcfTasks.filter((t) => t.label === 'coTest').map((t) => t.n),
    Array.from({ length: 28 }, (_, i) => i + 1),
  )
  assert.deepEqual(
    tcfTasks.filter((t) => t.label === 'ceTest').map((t) => t.n),
    Array.from({ length: 33 }, (_, i) => i + 1),
  )
  assert.deepEqual(
    tcfDays[19][0].tasks.map((t) => t.label),
    ['reviewCO', 'reviewCE', 'reviewGrammar', 'reviewEE', 'reviewEO', 'sleep'],
  )
})

test('template score, checkbox and daily note round trip independently', () => {
  const state = initialState(),
    book = state.books.TCF
  book.plan = {
    template: 'tcf20',
    total: 337,
    start: '2027-01-01',
    exam: '2027-01-21',
    studyTime: '09:00',
    examTime: '09:00',
    zone: 'UTC',
    examAt: '2027-01-21T09:00:00Z',
    viewDay: 19,
    marks: {},
    notes: { 19: 'Review' },
  }
  book.results.push({ id: 10, type: 'raw', max: 39, score: 0, skill: 'CO', date: book.plan.start })
  book.plan = withTcfScore(book.plan, '0', 10)
  assert.equal(book.plan.marks[0].status, 'pending')
  assert.deepEqual(validate(JSON.parse(JSON.stringify(state))), state)
  book.plan.marks[0].status = 'done'
  book.plan = withTcfScore(book.plan, '0')
  assert.deepEqual(book.plan.marks[0], { status: 'done' })
  book.plan = withTcfScore(book.plan, '1', 10)
  assert.throws(() => validate(state))
})
