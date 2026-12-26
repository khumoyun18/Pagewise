import React, { useState, useEffect } from 'react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleX,
  Clock,
  ListChecks,
  Plus,
  RefreshCw,
  Target,
  Pencil,
  ChartColumn,
  Trash2,
} from 'lucide-react'
import { day, shortDate, skills, format, official } from './results'
import {
  daysBetween,
  offsetDate,
  schedule,
  suggested,
  maximum,
  summarize,
  averages,
  setMark,
} from './plan'
import { SkillIcon } from './Dashboard'
import './planner.css'

function useToday() {
  const [today, setToday] = useState(day)
  useEffect(() => {
    const timer = setInterval(() => setToday(day()), 30000)
    return () => clearInterval(timer)
  }, [])
  return today
}

export function PlanLink({ plan, open }) {
  const today = useToday()
  const tasks = plan ? schedule(plan).find((d) => d.date === today)?.tasks : null
  return (
    <button className="planLink" onClick={open}>
      <span className="planIcon">
        <ListChecks size={21} />
      </span>
      <strong>
        {!plan ? 'Imtihongacha reja tuzish' : tasks ? 'Bugungi vazifalar' : 'Tayyorgarlik rejasi'}
      </strong>
      {tasks && (
        <span>
          {summarize(tasks).done} / {tasks.length} bajarildi
        </span>
      )}
      <ArrowRight size={18} />
    </button>
  )
}

function Setup({ today, plan, update, cancel }) {
  const [length, setLength] = useState('20')
  const [minutes, setMinutes] = useState(String(plan?.minutes || 60))
  const [target, setTarget] = useState('')
  const days = Number(length)
  const time = Number(minutes)
  const exam = Number.isInteger(days) && days > 0 && days <= 730 ? offsetDate(today, days) : ''
  const auto = suggested(days, time)
  const total = target === '' ? auto : Number(target)
  const cap = maximum(days, time)
  const valid =
    exam &&
    Number.isInteger(time) &&
    time >= 10 &&
    time <= 300 &&
    Number.isInteger(total) &&
    total >= days &&
    total <= cap
  const preview = valid
    ? schedule({ start: today, exam, minutes: time, total, marks: {} })[0]
    : null
  function create(e) {
    e.preventDefault()
    if (!valid) return
    if (
      plan &&
      !window.confirm(
        'Eski reja va belgilar almashtiriladi. Ballar tarixda qoladi. Davom etasizmi?',
      )
    )
      return
    if (update({ start: today, exam, minutes: time, total, marks: {} })) cancel()
  }
  return (
    <div className="planGrid setup">
      <section className="panel">
        <h2>Imtihongacha qancha vaqt bor?</h2>
        <p>Reja bugundan boshlanadi. Imtihon kuni mashg‘ulot qo‘yilmaydi.</p>
        <form onSubmit={create}>
          <div className="formPair">
            <label>
              Imtihon sanasi
              <input
                type="date"
                required
                min={offsetDate(today, 1)}
                max={offsetDate(today, 730)}
                value={exam}
                onChange={(e) =>
                  setLength(e.target.value ? String(daysBetween(today, e.target.value)) : '')
                }
              />
            </label>
            <label>
              Kunlar soni
              <input
                type="number"
                min="1"
                max="730"
                required
                value={length}
                onChange={(e) => setLength(e.target.value)}
              />
            </label>
          </div>
          <div className="choices">
            {[7, 14, 20, 30].map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={days === n}
                onClick={() => setLength(String(n))}
              >
                {n} kun
              </button>
            ))}
          </div>
          <div className="formPair">
            <label>
              Kuniga (daqiqa)
              <input
                type="number"
                min="10"
                max="300"
                required
                value={minutes}
                onChange={(e) => setMinutes(e.target.value)}
              />
            </label>
            <label>
              Jami vazifalar
              <input
                type="number"
                min={days}
                max={cap}
                placeholder={'Avtomatik · ' + auto}
                value={target}
                onChange={(e) => setTarget(e.target.value)}
              />
            </label>
          </div>
          <small>
            Jami vazifalarni bo‘sh qoldirsangiz, har 20 daqiqaga bittadan, kuniga 1–5 ta mashq
            tavsiya qilinadi.
          </small>
          {exam && time >= 10 && time <= 300 && (total < days || total > cap) && (
            <span role="alert" className="danger">
              {days} dan {cap} tagacha vazifa tanlang.
            </span>
          )}
          <div className="row">
            <button className="primary" disabled={!valid}>
              <ListChecks size={19} />
              Reja tuzish
            </button>
            {plan && (
              <button type="button" className="secondary" onClick={cancel}>
                Bekor qilish
              </button>
            )}
          </div>
        </form>
      </section>
      <section className="panel preview">
        <h2>
          <CalendarDays size={20} /> Reja namunasi
        </h2>
        {preview ? (
          <>
            <strong>
              {days} kun · {total} ta vazifa
            </strong>
            <p>
              Kuniga {Math.floor(total / days)}
              {total % days ? '–' + Math.ceil(total / days) : ''} ta mashq · {time} daqiqa
            </p>
            <h3>1-kun · {shortDate(today)}</h3>
            {preview.tasks.map((t) => (
              <div className="previewItem" key={t.key}>
                <SkillIcon skill={t.skill} />
                <span>
                  {skills[t.skill]}
                  <small>
                    {t.questions} ta {t.unit}
                  </small>
                </span>
                <b>{t.duration} daq.</b>
              </div>
            ))}
          </>
        ) : (
          <p>Kunlar va mashg‘ulot vaqtini tekshiring.</p>
        )}
      </section>
    </div>
  )
}

function Task({ task, entry, mark, score }) {
  const done = task.status === 'done'
  const missed = task.status === 'missed'
  return (
    <div className={'task ' + (task.status || '')}>
      <button
        className="checkTask"
        role="checkbox"
        aria-checked={done}
        aria-label={skills[task.skill] + ' bajarildi'}
        onClick={() => mark(done ? null : 'done')}
      >
        {done && <Check size={17} />}
      </button>
      <div className="taskBody">
        <div className="taskHeading">
          <b>{skills[task.skill]}</b>
          <span>
            <Clock size={13} />
            {task.duration} daq.
          </span>
        </div>
        <p>
          {task.questions} ta {task.unit} · {task.instruction}.
        </p>
        <div className="taskButtons">
          <button className="link" onClick={score}>
            {entry ? (
              <>
                <Pencil size={14} />
                {format(entry)}
              </>
            ) : (
              <>
                <Plus size={15} />
                Ball kiritish
              </>
            )}
          </button>
          <button aria-pressed={missed} onClick={() => mark(done || missed ? null : 'missed')}>
            <CircleX size={15} />
            {done ? 'Belgini olib tashlash' : missed ? 'Bajarilmadi · Qaytarish' : 'Bajarilmadi'}
          </button>
        </div>
      </div>
      <SkillIcon skill={task.skill} />
    </div>
  )
}

export default function Planner({ plan, rows, edit, update, showGraph }) {
  const today = useToday()
  const [creating, create] = useState(false)
  const [picked, pick] = useState(null)
  if (!plan || creating)
    return (
      <>
        <h1 className="title">Tayyorgarlik rejasi</h1>
        <Setup
          plan={plan}
          today={today}
          update={update}
          cancel={() => {
            create(false)
            pick(null)
          }}
        />
      </>
    )
  const calendar = schedule(plan)
  const tasks = calendar.flatMap((d) => d.tasks)
  const current = Math.min(calendar.length - 1, Math.max(0, daysBetween(plan.start, today)))
  const index = picked !== null && calendar[picked] ? picked : current
  const week = Math.floor(index / 7) * 7
  const selected = calendar[index]
  const { done, missed, percent, remaining } = summarize(tasks)
  const overdue = calendar
    .filter((d) => d.date < today)
    .flatMap((d) => d.tasks)
    .filter((t) => !t.status)
  const left = daysBetween(today, plan.exam)
  const byId = new Map(rows.map((r) => [r.id, r]))
  const scored = tasks.map((t) => byId.get(t.resultId)).filter(Boolean)
  function change(t, status) {
    if (
      t.resultId !== undefined &&
      !window.confirm('Ball vazifadan ajratiladi va tarixda qoladi. Davom etasizmi?')
    )
      return
    update(setMark(plan, t.key, status))
  }
  return (
    <>
      <div className="between title">
        <h1>Tayyorgarlik rejasi</h1>
        <button className="secondary" onClick={() => create(true)}>
          <RefreshCw size={16} />
          Yangi reja
        </button>
      </div>
      <section className="planSummary">
        <div>
          <span>
            <CalendarDays size={16} /> Imtihon · {shortDate(plan.exam, true)}
          </span>
          <h2>
            {left > 0 ? left + ' kun qoldi' : left === 0 ? 'Bugun imtihon' : 'Reja muddati tugadi'}
          </h2>
          <span>
            {calendar.length} kunlik reja · kuniga {plan.minutes} daqiqa
          </span>
        </div>
        <div>
          <div className="between">
            <b>
              {done} / {tasks.length} ta vazifa bajarildi
            </b>
            <strong>{percent}%</strong>
          </div>
          <progress value={done} max={tasks.length} aria-label="Reja bajarilishi" />
          <div className="between">
            <span>{remaining} ta belgilanmagan</span>
            <span>{missed} ta bajarilmadi</span>
          </div>
        </div>
      </section>
      <div className="planGrid">
        <section className="panel agenda">
          <div className="between">
            <h2>Kunlik vazifalar</h2>
            <div className="row">
              <button
                className="plain"
                disabled={!week}
                aria-label="Oldingi hafta"
                onClick={() => pick(week - 7)}
              >
                <ChevronLeft size={18} />
              </button>
              <button className="link" onClick={() => pick(null)}>
                {today === calendar[current].date ? 'Bugun' : 'Joriy kun'}
              </button>
              <button
                className="plain"
                disabled={week + 7 >= calendar.length}
                aria-label="Keyingi hafta"
                onClick={() => pick(week + 7)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
          <div className="week">
            {calendar.slice(week, week + 7).map((d, i) => {
              const stat = summarize(d.tasks)
              return (
                <button
                  key={d.date}
                  aria-pressed={week + i === index}
                  onClick={() => pick(week + i)}
                >
                  <small>{week + i + 1}-kun</small>
                  <b>{shortDate(d.date)}</b>
                  <span
                    className={
                      stat.percent === 100 ? 'up' : stat.missed || d.date < today ? 'down' : ''
                    }
                  >
                    {stat.done}/{d.tasks.length}
                  </span>
                </button>
              )
            })}
          </div>
          <div className="between dayTitle">
            <h3>
              {index + 1}-kun · {selected.phase}
            </h3>
            <span>{shortDate(selected.date, true)}</span>
          </div>
          {selected.tasks.map((t) => {
            const entry = byId.get(t.resultId)
            return (
              <Task
                key={t.key}
                task={t}
                entry={entry}
                mark={(status) => change(t, status)}
                score={() =>
                  edit(
                    entry || {
                      skill: t.skill,
                      taskKey: t.key,
                      date: selected.date > today ? today : selected.date,
                      type: official(t.skill) === '/20' ? '/20' : 'raw',
                      max: t.questions,
                    },
                  )
                }
              />
            )
          })}
          {overdue.length > 0 && (
            <button
              className="link late"
              onClick={() => pick(calendar.findIndex((d) => d.tasks.includes(overdue[0])))}
            >
              {overdue.length} ta oldingi vazifa belgilanmagan <ArrowRight size={15} />
            </button>
          )}
        </section>
        <div className="planAside">
          <section className="panel">
            <h2>
              <Target size={20} />
              Ko‘nikmalar
            </h2>
            {Object.entries(skills).map(([code, name]) => {
              const group = tasks.filter((t) => t.skill === code)
              const completed = summarize(group).done
              if (!group.length) return null
              return (
                <button
                  className={'skillProgress ' + code}
                  key={code}
                  title="Grafikni ko‘rish"
                  onClick={() => showGraph(code)}
                >
                  <SkillIcon skill={code} />
                  <span>
                    <span className="between">
                      {name}
                      <b>
                        {completed} / {group.length}
                      </b>
                    </span>
                    <progress value={completed} max={group.length} aria-label={name} />
                  </span>
                </button>
              )
            })}
          </section>
          <section className="panel planScores">
            <h2>
              <ChartColumn size={20} />
              Rejadagi ballar
            </h2>
            {!scored.length ? (
              <p>Vazifaga ball kiritsangiz, hisob shu yerda ko‘rinadi.</p>
            ) : (
              averages(scored).map((a) => (
                <div key={a.label} className="between">
                  <span>
                    {a.label} · {a.count} mashq
                  </span>
                  <strong>{a.value}</strong>
                </div>
              ))
            )}
            <small>
              Har bir baholash turi alohida hisoblanadi. Ko‘nikmani bosib grafikni oching.
            </small>
          </section>
          <button
            className="link removePlan"
            onClick={() => {
              if (
                window.confirm('Reja va vazifa belgilari o‘chirilsinmi? Ballar tarixda qoladi.')
              ) {
                update(null)
                pick(null)
              }
            }}
          >
            <Trash2 size={15} />
            Rejani o‘chirish
          </button>
        </div>
      </div>
    </>
  )
}
