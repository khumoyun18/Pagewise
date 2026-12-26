import { parseResults, number } from './results.js'

const cycle = ['CO', 'CE', 'Grammaire', 'EE', 'EO']
const topics = {
  CO: [
    'Suhbatdagi asosiy fikrni toping',
    'E’londagi son va sanalarni yozing',
    'Intervyuda so‘zlovchi munosabatini aniqlang',
  ],
  CE: [
    'Xabarning maqsadini toping',
    'Maqoladan dalillarni ajrating',
    'Matndan muallif fikrini aniqlang',
  ],
  Grammaire: [
    'Fe’l zamonlarini mashq qiling',
    'Olmosh va artikllarni takrorlang',
    'Bog‘lovchilar bilan gaplarni to‘ldiring',
  ],
  EE: [
    'Do‘stingizga taklif xati yozing',
    'Sayohat haqida qisqa matn yozing',
    'Ikki fikrni taqqoslab, xulosa yozing',
  ],
  EO: [
    'O‘zingizni tanishtirib, ovozingizni yozing',
    'Kurs haqida savollar bering',
    'Masofaviy ta’lim haqida fikringizni asoslang',
  ],
}

export const daysBetween = (from, to) => (Date.parse(to) - Date.parse(from)) / 86400000
export const offsetDate = (start, n) =>
  new Date(Date.parse(start) + n * 86400000).toISOString().slice(0, 10)
export const suggested = (days, minutes) =>
  days * Math.min(5, Math.max(1, Math.floor(minutes / 20)))
export const maximum = (days, minutes) => days * Math.min(5, Math.floor(minutes / 10))

export function schedule({ start, exam, minutes, total, marks }, skills = cycle) {
  const days = daysBetween(start, exam)
  return Array.from({ length: days }, (_, i) => {
    const date = offsetDate(start, i)
    // Cumulative rounding spreads extra tasks over the entire calendar.
    const first = Math.ceil((i * total) / days)
    const count = Math.ceil(((i + 1) * total) / days) - first
    const phase =
      days === 1
        ? 'Yakuniy mashq'
        : i === days - 1
          ? 'Takrorlash'
          : i / days < 0.25
            ? 'Asosiy mashqlar'
            : i / days < 0.75
              ? 'Mustahkamlash'
              : 'Vaqt bilan ishlash'
    const tasks = Array.from({ length: count }, (_, j) => {
      const index = first + j
      const key = String(index)
      const skill = skills[index % skills.length]
      const duration = Math.floor(minutes / count) + Number(j < minutes % count)
      const questions = Math.max(
        1,
        Math.floor(
          duration / { RW: 2, Math: 3, CO: 2, CE: 2, Grammaire: 1, EE: 20, EO: 10 }[skill],
        ),
      )
      const unit = skill === 'EE' ? 'matn' : skill === 'EO' ? 'javob' : 'savol'
      const topic = topics[skill]?.[Math.floor(index / skills.length) % topics[skill]?.length]
      const instruction = phase === 'Takrorlash' ? 'Avvalgi xatolaringizni qayta ishlang' : topic
      return { key, skill, duration, questions, unit, instruction, ...marks[key] }
    })
    return { date, tasks, phase }
  })
}

export function setMark(plan, key, status, resultId) {
  const marks = { ...plan.marks }
  if (!status) delete marks[key]
  else marks[key] = resultId === undefined ? { status } : { status, resultId }
  return { ...plan, marks }
}

export function linkedTask(plan, id) {
  if (!plan || id === undefined) return undefined
  return Object.keys(plan.marks).find((key) => plan.marks[key].resultId === id)
}

export function summarize(tasks) {
  const done = tasks.filter((t) => t.status === 'done').length
  const missed = tasks.filter((t) => t.status === 'missed').length
  return {
    done,
    missed,
    remaining: tasks.length - done - missed,
    percent: tasks.length
      ? done === tasks.length
        ? 100
        : Math.min(99, Math.round((100 * done) / tasks.length))
      : 0,
  }
}

export function averages(results) {
  const groups = []
  for (const type of ['raw', 'TCF', '/20']) {
    const rows = results.filter((r) => r.type === type)
    if (!rows.length) continue
    const score = rows.reduce((sum, r) => sum + r.score, 0)
    const max = rows.reduce((sum, r) => sum + r.max, 0)
    const label =
      type === 'raw' ? 'To‘g‘ri javoblar' : type === 'TCF' ? 'TCF o‘rtachasi' : '20 ballik o‘rtacha'
    const value =
      type === 'raw'
        ? number((100 * score) / max) + '%'
        : number(score / rows.length) + (type === 'TCF' ? ' ball' : '/20')
    groups.push({ label, value, count: rows.length })
  }
  return groups
}

// Original result arrays remain valid. When a plan exists, store both in one atomic write.
export function decode(text) {
  const data = JSON.parse(text)
  if (Array.isArray(data)) return { results: parseResults(text), plan: null }
  if (data.version !== 2) throw Error('Noma’lum format')
  const results = parseResults(JSON.stringify(data.results))
  const { start, exam, minutes, total, marks } = data.plan
  const days = daysBetween(start, exam)
  if (
    ![start, exam].every(
      (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && offsetDate(d, 0) === d,
    ) ||
    !Number.isInteger(days) ||
    days < 1 ||
    days > 730 ||
    !Number.isInteger(minutes) ||
    minutes < 10 ||
    minutes > 300 ||
    !Number.isInteger(total) ||
    total < days ||
    total > maximum(days, minutes) ||
    !marks ||
    typeof marks !== 'object' ||
    Array.isArray(marks)
  )
    throw Error('Reja yaroqsiz')
  const plan = { start, exam, minutes, total, marks: {} }
  const byId = new Map(results.map((r) => [r.id, r]))
  for (const [key, { status, resultId }] of Object.entries(marks)) {
    const index = Number(key)
    if (
      !Number.isInteger(index) ||
      key !== String(index) ||
      index < 0 ||
      index >= total ||
      !['done', 'missed'].includes(status)
    )
      throw Error('Vazifa yaroqsiz')
    if (resultId !== undefined) {
      if (status !== 'done' || byId.get(resultId)?.skill !== cycle[index % cycle.length])
        throw Error('Natija yaroqsiz')
      byId.delete(resultId)
    }
    plan.marks[key] = { status, ...(resultId === undefined ? {} : { resultId }) }
  }
  return { results, plan }
}
export const encode = (results, plan) => (plan ? { version: 2, results, plan } : results)
