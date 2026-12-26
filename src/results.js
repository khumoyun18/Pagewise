export const skills = {
  CO: 'Tinglash',
  CE: 'O‘qish',
  Grammaire: 'Grammatika',
  EE: 'Yozish',
  EO: 'Gapirish',
}

export const types = { raw: 'To‘g‘ri javoblar', TCF: 'TCF (699 ball)', '/20': 'Umumiy (20 ball)' }
export const official = (skill) => (['EE', 'EO'].includes(skill) ? '/20' : 'TCF')
export const limit = (type) => (type === 'raw' ? 100 : type === 'TCF' ? 699 : 20)
export const value = (entry) =>
  entry.type === 'raw' ? 100 * (entry.score / entry.max) : entry.score
export const number = (n) => Number(n.toFixed(1)).toString().replace('.', ',')
export const format = (entry) =>
  number(value(entry)) + (entry.type === 'raw' ? '%' : entry.type === '/20' ? '/20' : ' ball')
export const order = (a, b) => a.date.localeCompare(b.date) || a.id - b.id

export function day(offset = 0) {
  const date = new Date()
  date.setDate(date.getDate() + offset)
  const pad = (n) => String(n).padStart(2, '0')
  return [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}

export function shortDate(date, year = false) {
  const [y, m, d] = date.split('-')
  const months = [
    'yan',
    'fev',
    'mar',
    'apr',
    'may',
    'iyun',
    'iyul',
    'avg',
    'sen',
    'okt',
    'noy',
    'dek',
  ]
  return Number(d) + ' ' + months[Number(m) - 1] + (year ? ' ' + y : '')
}

export function level({ type, score }) {
  if (type === 'raw') return null
  const thresholds = type === 'TCF' ? [100, 200, 300, 400, 500, 600] : [1, 4, 6, 10, 14, 18]
  return ['A1 dan past', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'][
    thresholds.filter((n) => score >= n).length
  ]
}

export function difference(a, b) {
  if (!a || !b || a.skill !== b.skill || a.type !== b.type) return null
  return Number((value(a) - value(b)).toFixed(1))
}

function validDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(date)
  return Number.isFinite(+parsed) && parsed.toISOString().startsWith(date)
}

// Keep the original tcf-v1 array format. Only copy recognized fields from files.
export function parseResults(text) {
  const rows = JSON.parse(text)
  if (!Array.isArray(rows)) throw Error('Ro‘yxat kutilgan.')
  const ids = new Set()
  return rows.map(({ id, skill, date, type, score, max }) => {
    if (
      !Number.isSafeInteger(id) ||
      id < 0 ||
      ids.has(id) ||
      !validDate(date) ||
      !Object.hasOwn(skills, skill) ||
      typeof skill !== 'string' ||
      (type !== 'raw' && type !== official(skill)) ||
      !Number.isFinite(max) ||
      max <= 0 ||
      (type !== 'raw' && max !== limit(type)) ||
      !Number.isFinite(score) ||
      score < 0 ||
      score > max
    ) {
      throw Error('Natija formati noto‘g‘ri.')
    }
    ids.add(id)
    return { id, skill, date, type, score, max }
  })
}

export function sampleResults() {
  const sets = [
    ['CO', 'raw', [19, 23, 21, 26, 25, 29, 28, 32]],
    ['CE', 'TCF', [342, 366, 380, 372, 396, 424, 408, 445]],
    ['Grammaire', 'raw', [8, 11, 10, 9, 12, 11, 12, 14]],
    ['EE', '/20', [6, 8, 9, 8, 11, 12, 10, 13]],
    ['EO', '/20', [7, 10, 8, 11, 10, 12, 13, 12]],
  ]
  return sets.flatMap(([skill, type, scores], i) =>
    scores.map((score, j) => ({
      id: 100 + j * 5 - i,
      date: day((j - 7) * 4 - i),
      skill,
      type,
      score,
      max: type === 'raw' ? (skill === 'CO' ? 39 : 18) : limit(type),
    })),
  )
}
