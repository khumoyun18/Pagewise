import React, { useState } from 'react'
import {
  Headphones,
  BookOpen,
  Layers,
  PenLine,
  Mic,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  ChartNoAxesCombined,
  ChevronDown,
  CalendarDays,
} from 'lucide-react'
import {
  skills,
  types,
  level,
  value,
  limit,
  number,
  format,
  day,
  shortDate,
  difference,
} from './results'

const icons = { CO: Headphones, CE: BookOpen, Grammaire: Layers, EE: PenLine, EO: Mic }

export function SkillIcon({ skill }) {
  const Icon = icons[skill]
  return (
    <span className={'icon ' + skill}>
      <Icon size={20} />
    </span>
  )
}

function points(rows, min, max) {
  return rows.map((r, i) => [
    rows.length === 1 ? 50 : (i * 100) / (rows.length - 1),
    ((max - value(r)) * 100) / (max - min),
  ])
}

function Sparkline({ rows }) {
  const values = rows.map(value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const coords = points(rows, min - 0.5, max + 0.5)
  return (
    <svg className="spark" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polyline
        points={coords.join(' ')}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function Card({ skill, rows, active, select }) {
  const last = rows.at(-1)
  const series = rows.filter((r) => r.type === last?.type).slice(-10)
  const diff = difference(last, series.at(-2))
  const Trend = diff > 0 ? TrendingUp : TrendingDown
  return (
    <button className={'card ' + skill} aria-pressed={active} onClick={select}>
      <span className="row">
        <SkillIcon skill={skill} />
        {skills[skill]}
      </span>
      <span className="between metric">
        <strong>{last ? format(last) : '—'}</strong>
        {series.length > 1 && <Sparkline rows={series} />}
      </span>
      <span className="caption">
        {!last ? (
          'Natija yo‘q'
        ) : diff === null ? (
          'Ilk natija'
        ) : diff === 0 ? (
          'O‘zgarish yo‘q'
        ) : (
          <span className={diff > 0 ? 'up' : 'down'}>
            <Trend size={15} />
            {diff > 0 && '+'}
            {number(diff)} {last.type === 'raw' ? 'foiz bandi' : 'ball'}
          </span>
        )}
        {last && level(last) && <b>{level(last)}</b>}
      </span>
    </button>
  )
}

function Chart({ rows, type }) {
  const [hover, setHover] = useState(null)
  const max = limit(type)
  const coords = points(rows, 0, max)
  const labels = type === 'TCF' ? [699, 500, 300, 100, 0] : [max, max * 0.75, max / 2, max / 4, 0]
  const shown = hover !== null && rows[hover]
  const focus = shown ? hover : rows.length - 1
  const suffix = type === 'raw' ? '%' : ''
  const ticks = Math.min(rows.length, 6)
  return (
    <div
      className="plot"
      role="img"
      aria-label={rows.map((r) => shortDate(r.date) + ' ' + format(r)).join(', ')}
    >
      {labels.map((n) => (
        <div key={n} className="gridline" style={{ top: (1 - n / max) * 100 + '%' }}>
          <span>
            {n}
            {suffix}
          </span>
        </div>
      ))}
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="area" x1="0" x2="0" y1="0" y2="1">
            <stop stopColor="currentColor" stopOpacity=".21" />
            <stop offset="1" stopColor="currentColor" stopOpacity=".01" />
          </linearGradient>
        </defs>
        {rows.length > 1 && (
          <>
            <polygon points={'0,100 ' + coords.join(' ') + ' 100,100'} fill="url(#area)" />
            <polyline
              points={coords.join(' ')}
              vectorEffect="non-scaling-stroke"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </>
        )}
      </svg>
      {Array.from({ length: ticks }, (_, i) => {
        const index = Math.round((i * (rows.length - 1)) / Math.max(1, ticks - 1))
        return (
          <span className="tick" key={i} style={{ left: coords[index][0] + '%' }}>
            {shortDate(rows[index].date)}
          </span>
        )
      })}
      {coords.map(
        ([x, y], i) =>
          (rows.length <= 20 || i === focus) && (
            <span
              key={i}
              className={'dot' + (i === focus ? ' current' : '')}
              style={{ left: x + '%', top: y + '%' }}
            />
          ),
      )}
      {shown && (
        <span
          className="tip"
          style={{
            left: Math.max(14, Math.min(86, coords[hover][0])) + '%',
            top: coords[hover][1] + '%',
          }}
        >
          {shortDate(shown.date)} · {format(shown)}
        </span>
      )}
      <div
        className="pointer"
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          setHover(Math.round(((e.clientX - rect.left) / rect.width) * (rows.length - 1)))
        }}
      />
    </div>
  )
}

export function ResultRow({ entry, onClick, detailed }) {
  return (
    <button className="result" onClick={onClick}>
      <SkillIcon skill={entry.skill} />
      <span>
        {skills[entry.skill]}
        <small>
          {shortDate(entry.date, detailed)}
          {detailed && ' · ' + types[entry.type]}
        </small>
      </span>
      <span>
        {format(entry)}
        <small>{entry.type === 'raw' ? entry.score + ' / ' + entry.max : level(entry)}</small>
      </span>
    </button>
  )
}

export default function Dashboard({ rows, selected, select, edit, history, emptyAction }) {
  const [period, setPeriod] = useState('all')
  const entries = rows.filter((r) => r.skill === selected)
  const available = [...new Set(entries.map((r) => r.type))]
  const [chosen, setChosen] = useState('')
  const type = available.includes(chosen) ? chosen : available.at(-1)
  const start = period === 'all' ? '' : day(1 - Number(period))
  const series = entries.filter((r) => r.type === type && r.date >= start)
  return (
    <>
      <section className="cards" aria-label="Ko‘nikmalar">
        {Object.keys(skills).map((skill) => (
          <Card
            key={skill}
            skill={skill}
            rows={rows.filter((r) => r.skill === skill)}
            active={skill === selected}
            select={() => {
              select(skill)
              setChosen('')
            }}
          />
        ))}
      </section>
      <div className="columns">
        <section className={'panel graph ' + selected}>
          <div className="between">
            <h2>O‘sish grafigi</h2>
            <label className="period">
              <CalendarDays size={15} />
              <select aria-label="Davr" value={period} onChange={(e) => setPeriod(e.target.value)}>
                <option value="all">Barcha vaqt</option>
                <option value="7">Oxirgi 7 kun</option>
                <option value="30">Oxirgi 30 kun</option>
                <option value="90">Oxirgi 90 kun</option>
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
          <div className="legend">
            <i />
            {skills[selected]}
            {type && ' · '}
            {available.length > 1 ? (
              <select
                aria-label="Grafik turi"
                value={type}
                onChange={(e) => setChosen(e.target.value)}
              >
                {available.map((t) => (
                  <option key={t} value={t}>
                    {types[t]}
                  </option>
                ))}
              </select>
            ) : (
              types[type]
            )}
          </div>
          {series.length ? (
            <Chart rows={series} type={type} />
          ) : (
            <div className="blank graphBlank">
              <ChartNoAxesCombined size={32} />
              <strong>{type ? 'Bu davrda natija yo‘q' : 'Grafik uchun natija kiriting'}</strong>
              {type ? (
                <button className="link" onClick={() => setPeriod('all')}>
                  Barcha vaqt
                </button>
              ) : (
                emptyAction
              )}
            </div>
          )}
        </section>
        <section className="panel recent">
          <div className="between">
            <h2>So‘nggi natijalar</h2>
            <button className="link" onClick={history}>
              Barchasi <ArrowRight size={16} />
            </button>
          </div>
          {rows.length ? (
            rows
              .slice(-4)
              .reverse()
              .map((entry) => (
                <ResultRow key={entry.id} entry={entry} onClick={() => edit(entry)} />
              ))
          ) : (
            <div className="blank">
              <CalendarDays size={30} />
              <strong>Hali natijalar yo‘q</strong>Saqlangan natijalar shu yerda ko‘rinadi.
            </div>
          )}
        </section>
      </div>
    </>
  )
}
