import React, { useEffect, useRef, useState } from 'react'
import { X, Trash2, Check } from 'lucide-react'
import { skills, types, day, limit, official, number, level } from './results'

export default function Editor({ entry, close, save, remove, linked }) {
  const dialog = useRef(null)
  const [skill, setSkill] = useState(entry.skill)
  const [type, setType] = useState(entry.type || (official(skill) === '/20' ? '/20' : 'raw'))
  const [date, setDate] = useState(entry.date || day())
  const [score, setScore] = useState(entry.score ?? '')
  const [total, setTotal] = useState(entry.type === 'raw' ? entry.max : 39)
  const max = type === 'raw' ? Number(total) : limit(type)
  const editing = entry.id !== undefined
  useEffect(() => {
    dialog.current.showModal()
  }, [])

  function submit(event) {
    event.preventDefault()
    save({ id: entry.id, skill, date, score: Number(score), max, type })
  }

  return (
    <dialog ref={dialog} aria-labelledby="editorTitle" onCancel={close}>
      <div className="between">
        <h2 id="editorTitle">{editing ? 'Natijani tahrirlash' : 'Natija qo‘shish'}</h2>
        <button className="plain" onClick={close} aria-label="Yopish">
          <X size={20} />
        </button>
      </div>
      <form onSubmit={submit}>
        <label>
          Ko‘nikma
          <select
            value={skill}
            disabled={linked}
            onChange={(e) => {
              const next = e.target.value
              setSkill(next)
              setType(official(next) === '/20' ? '/20' : 'raw')
              setTotal(next === 'Grammaire' ? 18 : 39)
              setScore('')
            }}
          >
            {Object.entries(skills).map(([code, name]) => (
              <option key={code} value={code}>
                {name}
                {code !== 'Grammaire' && ' (' + code + ')'}
              </option>
            ))}
          </select>
        </label>
        <label>
          Baholash turi
          <select
            value={type}
            onChange={(e) => {
              setType(e.target.value)
              setScore('')
            }}
          >
            {['raw', official(skill)].map((t) => (
              <option key={t} value={t}>
                {types[t]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Sana
          <input
            type="date"
            required
            min="0001-01-01"
            max={entry.date > day() ? entry.date : day()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <div className="scores">
          <label>
            {type === 'raw' ? 'To‘g‘ri javoblar' : 'Ball'}
            <input
              required
              type="number"
              min="0"
              max={max}
              step={linked && type === 'raw' ? '1' : 'any'}
              placeholder={'0 – ' + max}
              value={score}
              onChange={(e) => setScore(e.target.value)}
            />
          </label>
          {type === 'raw' && (
            <label>
              Jami savollar
              <input
                required
                type="number"
                min="1"
                value={total}
                onChange={(e) => setTotal(e.target.value)}
              />
            </label>
          )}
        </div>
        {score !== '' && max > 0 && score >= 0 && score <= max && (
          <output>
            {type === 'raw'
              ? number((100 * score) / max) + '%'
              : level({ type, score: Number(score) })}
          </output>
        )}
        <div className="between">
          {editing && (
            <button
              className="plain danger"
              type="button"
              onClick={() => remove(entry)}
              aria-label="Natijani o‘chirish"
            >
              <Trash2 size={19} />
            </button>
          )}
          <button className="primary">
            <Check size={18} /> Saqlash
          </button>
        </div>
      </form>
    </dialog>
  )
}
