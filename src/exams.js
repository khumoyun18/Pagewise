import { daysBetween, maximum, offsetDate } from './plan.js'
import { isTcf20, tcfTasks } from './tcf20.js'
export const sections = {
  TCF: ['CO', 'CE', 'Grammaire', 'EE', 'EO'],
  DELF: ['CO', 'CE', 'EE', 'EO'],
  IELTS: ['CO', 'CE', 'EE', 'EO'],
  SAT: ['RW', 'Math'],
}
export const emptyBook = () => ({ results: [], plan: null })
export const initialState = () => ({
  exam: 'TCF',
  lang: 'uz',
  books: Object.fromEntries(Object.keys(sections).map((id) => [id, emptyBook()])),
})
export function scale(exam, skill) {
  if (exam === 'SAT') return { min: 200, max: 800, step: 10 }
  if (exam === 'IELTS') return { min: 0, max: 9, step: 0.5 }
  if (exam === 'DELF') return { min: 0, max: 25, step: 0.25 }
  if (['EE', 'EO'].includes(skill)) return { min: 0, max: 20, step: 1 }
  return { min: 100, max: 699, step: 1 }
}
export function estimate(exam, results) {
  if (exam === 'TCF') return null
  const scores = sections[exam].map(
    (skill) => results.find((r) => r.skill === skill && r.type !== 'raw')?.score,
  )
  if (scores.some((n) => n === undefined)) return null
  const sum = scores.reduce((a, b) => a + b, 0)
  return exam === 'IELTS' ? Math.round((sum / 4) * 2) / 2 : sum
}
function check(ok) {
  if (!ok) throw Error('invalid')
}
function date(d) {
  return typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && offsetDate(d, 0) === d
}
export function validate(state) {
  check(Object.hasOwn(sections, state.exam) && ['uz', 'en', 'fr'].includes(state.lang))
  for (const [exam, skills] of Object.entries(sections)) {
    const { results, plan } = state.books[exam]
    check(Array.isArray(results))
    const ids = new Map()
    for (const r of results) {
      check(
        Number.isSafeInteger(r.id) &&
          !ids.has(r.id) &&
          skills.includes(r.skill) &&
          date(r.date) &&
          Number.isFinite(r.score) &&
          Number.isFinite(r.max),
      )
      const s = scale(exam, r.skill)
      if (r.type === 'raw') check(r.max > 0 && r.score >= 0 && r.score <= r.max)
      else if (exam === 'TCF' && ['TCF', '/20'].includes(r.type))
        check(
          r.max === s.max &&
            r.type === (s.max === 20 ? '/20' : 'TCF') &&
            r.score >= 0 &&
            r.score <= s.max,
        )
      else
        check(
          r.type === 'scaled' &&
            r.score >= s.min &&
            r.score <= s.max &&
            (r.score - s.min) % s.step === 0 &&
            r.max === s.max,
        )
      ids.set(r.id, r)
    }
    if (plan === null) continue
    const { start, exam: end, total, minutes, marks, examAt, studyTime } = plan
    check(typeof plan.zone === 'string' && plan.zone.length <= 100)
    new Intl.DateTimeFormat('en', { timeZone: plan.zone })
    const days = daysBetween(start, end)
    check(
      date(start) &&
        date(end) &&
        days >= 1 &&
        days <= 730 &&
        (isTcf20(plan)
          ? exam === 'TCF' && days === 20 && total === tcfTasks.length
          : Number.isInteger(minutes) &&
            minutes >= 10 &&
            minutes <= 300 &&
            Number.isInteger(total) &&
            total >= days &&
            total <= maximum(days, minutes)),
    )
    check(
      /^([01]\d|2[0-3]):[0-5]\d$/.test(studyTime) &&
        Number.isFinite(Date.parse(examAt)) &&
        typeof plan.examTime === 'string' &&
        /^([01]\d|2[0-3]):[0-5]\d$/.test(plan.examTime),
    )
    if (isTcf20(plan)) {
      check(
        plan.viewDay === undefined ||
          (Number.isInteger(plan.viewDay) && plan.viewDay >= 0 && plan.viewDay < 20),
      )
      check(plan.notes && typeof plan.notes === 'object' && !Array.isArray(plan.notes))
      for (const [k, v] of Object.entries(plan.notes))
        check(/^(?:[0-9]|1[0-9])$/.test(k) && typeof v === 'string' && v.length <= 12000)
    } else check(plan.template === undefined)
    check(marks && typeof marks === 'object' && !Array.isArray(marks))
    for (const [k, m] of Object.entries(marks)) {
      const i = Number(k)
      check(
        Number.isInteger(i) &&
          String(i) === k &&
          i >= 0 &&
          i < total &&
          (isTcf20(plan) ? ['done', 'pending'] : ['done', 'missed']).includes(m.status),
      )
      if (m.resultId !== undefined) {
        const row = ids.get(m.resultId)
        if (isTcf20(plan)) {
          const task = tcfTasks[i]
          check(
            row &&
              task.max &&
              row.skill === task.skill &&
              row.max === task.max &&
              row.type === 'raw' &&
              Number.isInteger(row.score),
          )
        } else check(m.status === 'done' && row?.skill === skills[i % skills.length])
        ids.delete(m.resultId)
      }
    }
  }
  return state
}
