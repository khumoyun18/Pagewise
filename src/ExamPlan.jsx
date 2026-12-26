import React, { useState } from 'react'
import { day } from './results'
import { schedule, daysBetween, offsetDate, suggested, maximum, summarize, setMark } from './plan'
import { TcfChecklist } from './TcfChecklist'
import { isTcf20, tcfTasks, tcfDays } from './tcf20'
import { sections } from './exams'
export function ExamPlan({ exam, book, t, change, edit, now, fmt, demo }) {
  const plan = book.plan
  const [template, setTemplate] = useState(exam === 'TCF' ? 'tcf20' : 'flex')
  const fixed = exam === 'TCF' && template === 'tcf20'
  const [setup, setSetup] = useState(false),
    [date, setDate] = useState(plan?.exam > day() ? plan.exam : day(20)),
    [time, setTime] = useState(plan?.examTime || '09:00'),
    [study, setStudy] = useState(plan?.studyTime || '18:00'),
    [minutes, setMinutes] = useState(60),
    [target, setTarget] = useState(''),
    [pick, setPick] = useState('')
  const start = day(),
    days = daysBetween(start, date),
    total = target === '' ? suggested(days, +minutes) : +target
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  async function create(e) {
    e.preventDefault()
    if (plan && !confirm(t('replace'))) return
    const next = {
      start: fixed ? offsetDate(date, -20) : start,
      exam: date,
      ...(fixed
        ? { template: 'tcf20', notes: {}, total: tcfTasks.length }
        : { minutes: +minutes, total }),
      marks: {},
      studyTime: study,
      examTime: time,
      zone,
      examAt: new Date(date + 'T' + time).toISOString(),
    }
    if (await change({ ...book, plan: next })) {
      setSetup(false)
      setPick('')
    }
  }
  if (!plan || setup)
    return (
      <>
        <h1 className="title">
          {t('setup')} · {exam}
        </h1>
        <div className="planGrid setup">
          <section className="panel">
            <h2>{t('deadline')}</h2>
            <form onSubmit={create}>
              {exam === 'TCF' && (
                <label>
                  {t('type')}
                  <select value={template} onChange={(e) => setTemplate(e.target.value)}>
                    <option value="tcf20">TCF TP B2 · {t('template')}</option>
                    <option value="flex">{t('custom')}</option>
                  </select>
                </label>
              )}
              <div className="formPair">
                <label>
                  {t('date')}
                  <input
                    type="date"
                    required
                    min={day(1)}
                    max={day(730)}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
                <label>
                  {t('deadline')}
                  <input
                    type="time"
                    required
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </label>
              </div>
              <div className="formPair">
                <label>
                  {t('days')}
                  <input
                    type="number"
                    min="1"
                    max="730"
                    readOnly={fixed}
                    value={fixed ? 20 : days || ''}
                    onChange={(e) =>
                      setDate(
                        e.target.value && +e.target.value <= 730
                          ? offsetDate(start, +e.target.value)
                          : '',
                      )
                    }
                  />
                </label>
                <label>
                  {t('study')}
                  <input
                    type="time"
                    required
                    value={study}
                    onChange={(e) => setStudy(e.target.value)}
                  />
                </label>
              </div>
              {!fixed && (
                <div className="formPair">
                  <label>
                    {t('minutes')}
                    <input
                      required
                      type="number"
                      min="10"
                      max="300"
                      value={minutes}
                      onChange={(e) => setMinutes(e.target.value)}
                    />
                  </label>
                  <label>
                    {t('total')}
                    <input
                      type="number"
                      min={days || 1}
                      max={maximum(days, +minutes) || 1}
                      placeholder={String(total || 0)}
                      value={target}
                      onChange={(e) => setTarget(e.target.value)}
                    />
                  </label>
                </div>
              )}
              <small>
                {t('zone')} · {zone}
              </small>
              <button className="primary">{t('setup')}</button>
              {plan && (
                <button type="button" onClick={() => setSetup(false)}>
                  {t('back')}
                </button>
              )}
            </form>
          </section>
          <section className="panel preview">
            <h2>{exam}</h2>
            <strong>
              {fixed ? 20 : days || 0} {t('day')} · {fixed ? tcfTasks.length : total || 0}{' '}
              {t('tasks')}
            </strong>
            <p>
              {fixed && date
                ? offsetDate(date, -20) + ' – ' + offsetDate(date, -1)
                : t('createHint')}
            </p>
            {(fixed ? tcfDays[0].map((g) => g.title) : sections[exam]).map((s) => (
              <p key={s}>{t(s)}</p>
            ))}
          </section>
        </div>
      </>
    )
  if (isTcf20(plan))
    return <TcfChecklist {...{ book, t, change, now }} newPlan={() => setSetup(true)} />
  const calendar = schedule(plan, sections[exam])
  const localDay = new Intl.DateTimeFormat('sv-SE', { timeZone: plan.zone }).format(now)
  const dateKey = pick || [plan.start, localDay, calendar.at(-1).date].sort()[1]
  const index = Math.max(
    0,
    calendar.findIndex((d) => d.date === dateKey),
  )
  const chosen = calendar[index],
    stats = summarize(calendar.flatMap((d) => d.tasks))
  const remain = Math.max(0, Math.ceil((Date.parse(plan.examAt) - now) / 60000))
  const marked = Object.values(plan.marks)
    .map((m) => m.resultId)
    .filter((id) => id !== undefined)
  const scores = book.results.filter((r) => marked.includes(r.id))
  const groups = Object.groupBy(scores, (r) => (r.type === 'raw' ? '%' : String(r.max)))
  const mark = (task, status) => {
    if (task.resultId !== undefined && !confirm(t('unlink'))) return
    change({ ...book, plan: setMark(plan, task.key, task.status === status ? null : status) })
  }
  return (
    <>
      <div className="between title">
        <h1>
          {t('plan')} · {exam}
        </h1>
        <button className="secondary" onClick={() => setSetup(true)}>
          {t('newplan')}
        </button>
      </div>
      <div className="planSummary">
        <div>
          <span>
            {t('deadline')} · {plan.exam} · {plan.examTime} ({plan.zone})
          </span>
          <h2>
            {remain
              ? Math.floor(remain / 1440) +
                ' ' +
                t('day') +
                ' ' +
                Math.floor((remain % 1440) / 60) +
                ' ' +
                t('hour') +
                ' ' +
                (remain % 60) +
                ' ' +
                t('min')
              : t('ended')}
          </h2>
          <span>
            {t('schedule')} · {plan.studyTime} · {plan.minutes} {t('min')}
          </span>
        </div>
        <div>
          <div className="between">
            <b>{t('progress')}</b>
            <strong>{stats.percent}%</strong>
          </div>
          <progress value={stats.done} max={plan.total} />
          <span>
            {stats.done}/{plan.total} · {t('done')}
          </span>
        </div>
      </div>
      <div className="planGrid">
        <section className="panel agenda">
          <h2>{t('daily')}</h2>
          <div className="dateNav">
            <button
              disabled={!index}
              onClick={() => setPick(calendar[index - 1].date)}
              aria-label={t('back')}
            >
              ‹
            </button>
            <input
              type="date"
              aria-label={t('date')}
              value={chosen.date}
              min={plan.start}
              max={calendar.at(-1).date}
              onChange={(e) => setPick(e.target.value)}
            />
            <button
              disabled={index === calendar.length - 1}
              onClick={() => setPick(calendar[index + 1].date)}
              aria-label={t('next')}
            >
              ›
            </button>
          </div>
          {chosen.tasks.map((task) => {
            const entry = book.results.find((r) => r.id === task.resultId)
            return (
              <div className={'task ' + (task.status || '')} key={task.key}>
                <input
                  type="checkbox"
                  aria-label={t('done') + ' ' + t(task.skill)}
                  checked={task.status === 'done'}
                  onChange={() => mark(task, 'done')}
                />
                <div className="taskBody">
                  <b>
                    {t(task.skill)} · {task.duration} {t('min')}
                  </b>
                  <p>
                    {t(index === calendar.length - 1 ? 'review' : 'drill' + task.skill)} ·{' '}
                    {task.questions}{' '}
                    {t(
                      task.skill === 'EE'
                        ? 'texts'
                        : task.skill === 'EO'
                          ? 'responses'
                          : 'questions',
                    )}
                  </p>
                  <div className="taskButtons">
                    <button
                      className="link"
                      onClick={() =>
                        edit({
                          ...entry,
                          skill: task.skill,
                          taskKey: task.key,
                          date: entry?.date || [start, chosen.date].sort()[0],
                          max: entry?.max || task.questions,
                        })
                      }
                    >
                      {entry ? fmt(entry) : t('record')}
                    </button>
                    <button
                      aria-pressed={task.status === 'missed'}
                      onClick={() => mark(task, 'missed')}
                    >
                      {t('miss')}
                      {task.status === 'missed' ? ' ✓' : ''}
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </section>
        <aside className="panel">
          <h2>{t('groups')}</h2>
          {scores.length === 0 && <p>{t('empty')}</p>}
          {Object.entries(groups).map(([unit, items]) => {
            const sum = items.reduce((n, r) => n + r.score, 0),
              max = items.reduce((n, r) => n + r.max, 0)
            return (
              <p key={unit}>
                {unit === '%'
                  ? ((100 * sum) / max).toFixed(1) + '%'
                  : (sum / items.length).toFixed(1) + ' / ' + unit}
              </p>
            )
          })}
          <button
            className="link"
            onClick={() => {
              if (confirm(t('confirm'))) change({ ...book, plan: null })
            }}
          >
            {t('del')} · {t('plan')}
          </button>
        </aside>
      </div>
    </>
  )
}
