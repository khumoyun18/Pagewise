import React, { useState } from 'react'
import { tcfDays, tcfTasks, withTcfScore } from './tcf20'
import { daysBetween, offsetDate } from './plan'
import { day } from './results'
import './tcfChecklist.css'

function ScoreField({ entry, task, date, book, change, t, title }) {
  const [draft, setDraft] = useState(entry?.score?.toString() || '')
  const saved = entry?.score?.toString() || ''
  async function save(e) {
    e.preventDefault()
    const results = book.results.filter((r) => r.id !== entry?.id)
    let id
    if (draft !== '') {
      id = entry?.id ?? Date.now()
      while (results.some((r) => r.id === id)) id++
      results.push({
        id,
        skill: task.skill,
        date: entry?.date || [date, day()].sort()[0],
        max: task.max,
        type: 'raw',
        score: Number(draft),
      })
    }
    await change({ results, plan: withTcfScore(book.plan, task.key, id) })
  }
  return (
    <form className="tcfScore" onSubmit={save}>
      <label>
        {t('raw')}
        <input
          aria-label={title + ' · ' + t('raw')}
          type="number"
          min="0"
          max={task.max}
          step="1"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      <b>/ {task.max}</b>
      {saved !== draft && <button className="link">{t('save')}</button>}
    </form>
  )
}
function Note({ value, change, t }) {
  const [draft, setDraft] = useState(value)
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault()
        await change(draft)
      }}
    >
      <label>
        {t('notes')}
        <textarea
          rows="4"
          maxLength="12000"
          placeholder={t('prompt')}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      {draft !== value && <button className="secondary">{t('save')}</button>}
    </form>
  )
}
export function TcfChecklist({ book, t, change, now, newPlan }) {
  const plan = book.plan
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: plan.zone }).format(now)
  const current = plan.viewDay ?? Math.min(19, Math.max(0, daysBetween(plan.start, today)))
  const notes = plan.notes ?? {}
  const date = offsetDate(plan.start, current)
  const groups = tcfDays[current],
    marks = plan.marks
  const progress = tcfDays.map((groups) => {
    const tasks = groups.flatMap((g) => g.tasks)
    return {
      done: tasks.filter((task) => marks[task.key]?.status === 'done').length,
      total: tasks.length,
    }
  })
  const done = progress.reduce((n, d) => n + d.done, 0)
  function update(next) {
    return change({ ...book, plan: next })
  }
  function tick(task) {
    const mark = marks[task.key],
      next = { ...marks }
    if (mark?.status === 'done') {
      if (mark.resultId !== undefined)
        next[task.key] = { status: 'pending', resultId: mark.resultId }
      else delete next[task.key]
    } else next[task.key] = { ...mark, status: 'done' }
    update({ ...plan, marks: next })
  }
  const mins = Math.max(0, Math.ceil((Date.parse(plan.examAt) - now) / 60000))
  return (
    <>
      <div className="between title">
        <h1>TCF TP · {t('template')}</h1>
        <button className="secondary" onClick={newPlan}>
          {t('newplan')}
        </button>
      </div>
      <section className="planSummary">
        <div>
          <span>TCF TOUT PUBLIC / B2</span>
          <h2>
            {progress.filter((d) => d.total === d.done).length}/20 {t('finished')}
          </h2>
          <a href="https://www.ecoutetcf.com/tests" target="_blank" rel="noopener noreferrer">
            {t('tests')}
          </a>
        </div>
        <div>
          <div className="between">
            <b>{t('progress')}</b>
            <strong>
              {done}/{tcfTasks.length}
            </strong>
          </div>
          <progress value={done} max={tcfTasks.length} />
          <span>
            {t('deadline')} · {plan.exam} {plan.examTime} ({plan.zone})
          </span>
          <span>
            {t('until')} · {Math.floor(mins / 1440)} {t('day')} {Math.floor((mins % 1440) / 60)}{' '}
            {t('hour')} {mins % 60} {t('min')}
          </span>
        </div>
      </section>
      <div className="tcfDays" role="group" aria-label={t('day')}>
        {progress.map((d, i) => (
          <button
            key={i}
            aria-label={t('dayNo').replace('{n}', i + 1)}
            className={d.done === d.total ? 'finished' : ''}
            aria-pressed={i === current}
            onClick={() => update({ ...plan, viewDay: i })}
          >
            {i + 1}
            {d.done === d.total ? ' ✓' : ''}
          </button>
        ))}
      </div>
      <section className="panel tcfChecklist">
        <div className="between dayTitle">
          <h2>
            {t('dayNo').replace('{n}', current + 1)} · {progress[current].done}/
            {progress[current].total} {t('tasks')}
          </h2>
          <span>
            {date} · {plan.studyTime}
          </span>
        </div>
        {groups.map((group) => (
          <section key={group.title}>
            <h3>{t(group.title)}</h3>
            {group.tasks.map((task) => {
              const mark = marks[task.key],
                entry = book.results.find((r) => r.id === mark?.resultId),
                title = t(task.label).replace('{n}', task.n ?? '')
              return (
                <div className="tcfItem" key={task.key}>
                  <label className="tcfCheck">
                    <input
                      type="checkbox"
                      checked={mark?.status === 'done'}
                      onChange={() => tick(task)}
                    />
                    <span>{title}</span>
                  </label>
                  {task.max && (
                    <ScoreField
                      key={task.key + '-' + (entry?.score ?? '')}
                      {...{ t, book, change, entry, title, task, date }}
                    />
                  )}
                </div>
              )
            })}
          </section>
        ))}
        <Note
          key={current + '-' + (notes[current] ?? '')}
          value={notes[current] ?? ''}
          change={(text) => update({ ...plan, notes: { ...notes, [current]: text } })}
          t={t}
        />
        <button
          className="link"
          onClick={() => {
            if (confirm(t('confirm'))) change({ ...book, plan: null })
          }}
        >
          {t('del')} · {t('plan')}
        </button>
      </section>
    </>
  )
}
