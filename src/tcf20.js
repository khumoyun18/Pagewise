// Keep test numbering continuous across days, as in TCF-20-kun.html.
const topics = [
  'past',
  'subj',
  'cond',
  'relative',
  'pronouns',
  'prep',
  'links',
  'passive',
  'mixed',
  'mixed',
]
function buildDays() {
  let co = 0,
    ce = 0,
    key = 0
  return Array.from({ length: 20 }, (_, i) => {
    const d = i + 1,
      groups = []
    function group(title, skill) {
      const tasks = []
      groups.push({ title, tasks })
      return (label, options = {}) => tasks.push({ key: String(key++), skill, label, ...options })
    }
    if (d === 20) {
      const add = group('light')
      for (const label of [
        'reviewCO',
        'reviewCE',
        'reviewGrammar',
        'reviewEE',
        'reviewEO',
        'sleep',
      ])
        add(label)
    } else {
      const listen = group('listen', 'CO')
      for (let j = 0; j < (d % 2 ? 1 : 2); j++) {
        co++
        listen('coTest', { n: co, max: 39 })
        listen('coReview', { n: co })
      }
      const read = group('read', 'CE')
      for (let j = 0; j < (d % 4 === 2 ? 1 : 2); j++) {
        ce++
        read('ceTest', { n: ce, max: 39 })
        read('ceReview', { n: ce })
      }
      const grammar = group('grammar', 'Grammaire')
      grammar(topics[Math.floor(i / 2)], { max: 30 })
      grammar('explain')
      const write = group('write', 'EE')
      for (const label of ['ee1', 'ee2', 'ee3', 'eeReview']) write(label)
      const speak = group('speak', 'EO')
      for (const label of ['eo1', 'eo2', 'eo3', 'eoReview']) speak(label)
      group('evening')('phrases')
    }
    return groups
  })
}
export const tcfDays = buildDays()
export const tcfTasks = tcfDays.flatMap((groups) => groups.flatMap((group) => group.tasks))
export const isTcf20 = (plan) => plan?.template === 'tcf20'
export function withTcfScore(plan, key, resultId) {
  const marks = { ...plan.marks }
  if (resultId === undefined && marks[key]?.status !== 'done') delete marks[key]
  else
    marks[key] = {
      status: marks[key]?.status || 'pending',
      ...(resultId === undefined ? {} : { resultId }),
    }
  return { ...plan, marks }
}
