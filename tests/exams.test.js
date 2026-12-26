import test from 'node:test'
import assert from 'node:assert/strict'
import { estimate, initialState, scale, sections, validate } from '../src/exams.js'
import { schedule } from '../src/plan.js'
test('scaled totals require every distinct section and ignore raw exercises', () => {
  for (const [exam, scores, expected] of [
    ['SAT', [670, 700], 1370],
    ['IELTS', [6, 6.5, 7, 7.5], 7],
    ['DELF', [20, 19, 16, 21], 76],
  ]) {
    const rows = sections[exam].map((skill, i) => ({ skill, score: scores[i], type: 'scaled' }))
    assert.equal(estimate(exam, rows.slice(1)), null)
    assert.equal(
      estimate(exam, [{ skill: rows[0].skill, type: 'raw', score: 500 }, ...rows]),
      expected,
    )
  }
})
test('each exam uses its own skills and scaled-score interval', () => {
  for (const [exam, skills] of Object.entries(sections)) {
    const plan = { start: '2026-01-01', exam: '2026-01-21', total: 60, minutes: 60, marks: {} }
    const tasks = schedule(plan, skills).flatMap((d) => d.tasks)
    assert.deepEqual([...new Set(tasks.map((t) => t.skill))], skills)
    assert.ok(tasks.every((t) => Number.isFinite(t.questions)))
    const state = initialState(),
      skill = skills[0],
      s = scale(exam, skill)
    const row = { id: 1, date: '2026-01-01', skill, type: 'scaled', max: s.max, score: s.max }
    state.books[exam].results.push(row)
    validate(state)
    row.score -= s.step / 2
    assert.throws(() => validate(state))
  }
})
