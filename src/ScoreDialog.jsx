import React, { useState, useEffect, useRef } from 'react'
import { scale, sections } from './exams'
import { day } from './results'
export function ScoreDialog({ entry, exam, t, save, close, remove, busy, error }) {
  const ref = useRef(null)
  useEffect(() => {
    ref.current.showModal()
  }, [])
  const [skill, setSkill] = useState(entry.skill),
    [raw, setRaw] = useState(
      entry.type ? entry.type === 'raw' : exam === 'TCF' && !['EE', 'EO'].includes(entry.skill),
    ),
    [score, setScore] = useState(entry.score ?? ''),
    [date, setDate] = useState(entry.date || day()),
    [max, setMax] = useState(entry.max || 39)
  const s = scale(exam, skill)
  // Preserve historic TCF practice scores below the current scaled-score range.
  const min = !raw && entry.type === 'TCF' && entry.score < s.min ? entry.score : s.min
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) close()
      }}
      aria-labelledby="scoreTitle"
    >
      <div className="between">
        <h2 id="scoreTitle">
          {t(entry.id !== undefined ? 'edit' : 'add')} · {exam}
        </h2>
        <button onClick={close} disabled={busy} aria-label={t('close')}>
          ✕
        </button>
      </div>
      <form
        onSubmit={async (e) => {
          e.preventDefault()
          await save({
            id: entry.id ?? Date.now(),
            skill,
            date,
            score: Number(score),
            max: raw ? +max : s.max,
            type: raw
              ? 'raw'
              : entry.skill === skill && ['TCF', '/20'].includes(entry.type)
                ? entry.type
                : 'scaled',
          })
        }}
      >
        <label>
          {t('section')}
          <select
            value={skill}
            disabled={entry.taskKey !== undefined}
            onChange={(e) => {
              setSkill(e.target.value)
              setScore('')
            }}
          >
            {sections[exam].map((s) => (
              <option key={s} value={s}>
                {t(s)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('mode')}
          <select
            disabled={Boolean(entry.fixedMax)}
            value={raw ? 'raw' : 'scaled'}
            onChange={(e) => {
              setRaw(e.target.value === 'raw')
              setScore('')
            }}
          >
            <option value="scaled">{t('scaled')}</option>
            <option value="raw">{t('raw')}</option>
          </select>
        </label>
        <label>
          {t('date')}
          <input
            type="date"
            value={date}
            required
            max={entry.date > day() ? entry.date : day()}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <div className="scores">
          <label>
            {t(raw ? 'raw' : 'score')}
            <input
              type="number"
              required
              value={score}
              placeholder={(raw ? 0 : min) + ' – ' + (raw ? max : s.max)}
              min={raw ? 0 : min}
              max={raw ? max : s.max}
              step={
                entry.fixedMax
                  ? 1
                  : entry.skill === skill &&
                      ['TCF', '/20', 'raw'].includes(entry.type) &&
                      entry.type !== 'scaled' &&
                      (raw || entry.type !== 'raw')
                    ? 'any'
                    : raw
                      ? 1
                      : s.step
              }
              onChange={(e) => setScore(e.target.value)}
            />
          </label>
          {raw && (
            <label>
              {t('maximum')}
              <input
                type="number"
                min="1"
                required
                readOnly={Boolean(entry.fixedMax)}
                value={max}
                onChange={(e) => setMax(e.target.value)}
              />
            </label>
          )}
        </div>
        {raw && score !== '' && max > 0 && <output>{((100 * score) / max).toFixed(1)}%</output>}
        {error && <p role="alert">{t(error)}</p>}
        <div className="between">
          {entry.id !== undefined && (
            <button type="button" disabled={busy} onClick={remove}>
              {t('del')}
            </button>
          )}
          <button disabled={busy} className="primary">
            {t('save')}
          </button>
        </div>
      </form>
    </dialog>
  )
}
