import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  LayoutDashboard,
  ListChecks,
  History,
  Database,
  Plus,
  Sun,
  Moon,
  Headphones,
  BookOpen,
  Layers,
  PenLine,
  Mic,
  Calculator,
  ArrowRight,
  Bell,
} from 'lucide-react'
import { sections, estimate } from './exams'
import { useWorkspace, importBackup } from './workspace'
import { day, order, sampleResults, level } from './results'
import { isTcf20, tcfTasks, withTcfScore } from './tcf20'
import { linkedTask, setMark } from './plan'
import { Account } from './Account'
import { ExamPlan } from './ExamPlan'
import { ScoreDialog } from './ScoreDialog'
import { translator, locale } from './messages'
import logo from './pagewise-light.png'
import darkLogo from './pagewise-dark.png'
import '@fontsource-variable/manrope'
import './style.css'
import './planner.css'
import './exams.css'

const icons = {
  CO: Headphones,
  CE: BookOpen,
  EE: PenLine,
  EO: Mic,
  Grammaire: Layers,
  RW: BookOpen,
  Math: Calculator,
}
function Icon({ skill }) {
  const I = icons[skill]
  return (
    <span className={'icon ' + skill}>
      <I size={20} />
    </span>
  )
}
function App() {
  const api = useWorkspace(),
    [demo, setDemo] = useState(null),
    state = demo || api.state
  const [page, pageTo] = useState('home'),
    [chosen, choose] = useState(''),
    [filter, filterBy] = useState(''),
    [editing, edit] = useState(null),
    [status, say] = useState(''),
    [period, setPeriod] = useState(0),
    [chartType, setChartType] = useState(''),
    [now, tick] = useState(Date.now)
  const [dark, setDark] = useState(() => document.cookie.includes('exam_dark=1')),
    [alerts, setAlerts] = useState(() => document.cookie.includes('exam_alerts=1'))
  const lang = state?.lang || 'uz',
    t = translator(lang)
  useEffect(() => {
    document.documentElement.lang = lang
    document.title = 'Pagewise'
  }, [lang])
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 15000)
    return () => clearInterval(timer)
  }, [])
  useEffect(() => {
    if (status) {
      const timer = setTimeout(() => say(''), 3500)
      return () => clearTimeout(timer)
    }
  }, [status])
  useEffect(() => {
    if (api.error === 'conflict') edit(null)
  }, [api.error])
  if (!state)
    return (
      <main className="wrap">
        <h1 className="title">Pagewise</h1>
        <p>{t(api.error || 'load')}</p>
        {api.error && (
          <button className="primary" onClick={api.load}>
            {t('again')}
          </button>
        )}
      </main>
    )
  const { exam } = state,
    book = state.books[exam],
    skills = sections[exam],
    selected = skills.includes(chosen) ? chosen : skills[0]
  const rows = [...book.results].sort(order).reverse(),
    summary = estimate(exam, rows)
  const nf = new Intl.NumberFormat(locale[lang], { maximumFractionDigits: 2 })
  const fmt = (r) =>
    r.type === 'raw' ? nf.format((100 * r.score) / r.max) + '%' : nf.format(r.score) + ' / ' + r.max
  const dateFmt = (d) =>
    new Intl.DateTimeFormat(locale[lang], {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    }).format(new Date(d))
  async function store(next) {
    if (demo) {
      setDemo(next)
      return true
    }
    return api.save(next)
  }
  const change = (next) => store({ ...state, books: { ...state.books, [exam]: next } })
  async function save(r) {
    const task = editing.taskKey
    if (editing.id === undefined) while (rows.some((x) => x.id === r.id)) r.id++
    const results = [...book.results.filter((x) => x.id !== r.id), r]
    if (
      await change({
        results,
        plan:
          task === undefined
            ? book.plan
            : isTcf20(book.plan)
              ? withTcfScore(book.plan, task, r.id)
              : setMark(book.plan, task, 'done', r.id),
      })
    ) {
      edit(null)
      choose(r.skill)
      say(demo ? 'demo' : 'saved')
      if (!demo && alerts && window.Notification?.permission === 'granted')
        try {
          new Notification(exam, { body: t(r.skill) + ' · ' + fmt(r) })
        } catch {}
    }
  }
  function editRow(r) {
    const taskKey = linkedTask(book.plan, r.id)
    edit({ ...r, taskKey, fixedMax: isTcf20(book.plan) ? tcfTasks[taskKey]?.max : undefined })
  }
  async function remove() {
    if (!confirm(t('confirm'))) return
    const task = editing.taskKey
    if (
      await change({
        results: book.results.filter((r) => r.id !== editing.id),
        plan:
          task === undefined
            ? book.plan
            : isTcf20(book.plan)
              ? withTcfScore(book.plan, task)
              : setMark(book.plan, task, 'done'),
      })
    )
      edit(null)
  }
  async function restore(e) {
    const file = e.target.files[0]
    e.target.value = ''
    if (!file) return
    try {
      const imported = importBackup(await file.text())
      if (!confirm(t('replaceData'))) return
      if (
        await store(
          imported.books ? imported : { ...state, books: { ...state.books, TCF: imported } },
        )
      )
        say('saved')
    } catch {
      api.setError('invalid')
    }
  }
  function backup() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 3, state }, null, 2)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = 'exam-progress.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const add = (
    <button className="primary" onClick={() => edit({ skill: selected })}>
      <Plus size={17} />
      {t('add')}
    </button>
  )
  const forSkill = rows.filter((r) => r.skill === selected)
  const modes = [...new Set(forSkill.map((r) => (r.type === 'raw' ? 'raw' : 'scaled')))]
  const mode = modes.includes(chartType) ? chartType : modes[0]
  const series = forSkill
    .filter(
      (r) =>
        (r.type === 'raw' ? 'raw' : 'scaled') === mode && (!period || r.date >= day(1 - period)),
    )
    .reverse()
  function list(items) {
    return items.length ? (
      items.map((r) => (
        <button key={r.id} className="result" onClick={() => editRow(r)}>
          <Icon skill={r.skill} />
          <span>
            {t(r.skill)}
            <small>{dateFmt(r.date)}</small>
          </span>
          <span>{fmt(r)}</span>
        </button>
      ))
    ) : (
      <p>{t('empty')}</p>
    )
  }
  const disabled = api.busy && !demo
  return (
    <div className={'app ' + (dark ? 'dark' : '')} aria-busy={disabled}>
      <fieldset className="workspace" disabled={disabled}>
        <header>
          <div className="wrap bar">
            <button className="brand" onClick={() => pageTo('home')}>
              <img className="pagewiseLogo" src={dark ? darkLogo : logo} alt="Pagewise" />
            </button>
            <nav>
              {Object.entries({
                home: LayoutDashboard,
                plan: ListChecks,
                history: History,
                data: Database,
              }).map(([k, I]) => (
                <button
                  key={k}
                  aria-current={page === k ? 'page' : undefined}
                  onClick={() => pageTo(k)}
                >
                  <I size={16} />
                  {t(k)}
                </button>
              ))}
            </nav>
            <div className="actions">
              <select
                aria-label={t('lang')}
                value={lang}
                onChange={(e) => store({ ...state, lang: e.target.value })}
              >
                <option value="uz">UZ</option>
                <option value="en">EN</option>
                <option value="fr">FR</option>
              </select>
              <button
                aria-label={t('dark')}
                onClick={() => {
                  document.cookie = 'exam_dark=' + Number(!dark) + '; Path=/; Max-Age=31536000'
                  setDark(!dark)
                }}
              >
                {dark ? <Sun /> : <Moon />}
              </button>
            </div>
          </div>
        </header>
        <main className="wrap">
          {api.error && (
            <div role="alert" className="warning">
              {t(api.error)}{' '}
              <button
                onClick={() => {
                  edit(null)
                  api.load()
                }}
              >
                {t('again')}
              </button>
            </div>
          )}
          <div className="examPicker">
            <label>
              {t('exam')}{' '}
              <select
                value={exam}
                onChange={async (e) => {
                  if (await store({ ...state, exam: e.target.value })) {
                    choose('')
                    filterBy('')
                    setChartType('')
                    edit(null)
                  }
                }}
              >
                {Object.keys(sections).map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </label>
            {!demo && <Account lang={lang} user={api.user} />}
            {demo && (
              <button
                onClick={() => {
                  setDemo(null)
                  edit(null)
                }}
              >
                {t('exit')}
              </button>
            )}
          </div>
          {page === 'home' && (
            <>
              <section className={'hero hero' + exam}>
                <h1>
                  {exam} · {t('lead')}
                </h1>
                <p>
                  {summary !== null
                    ? t('overall') +
                      ' · ' +
                      nf.format(summary) +
                      ' / ' +
                      { DELF: 100, IELTS: 9, SAT: 1600 }[exam]
                    : skills.map(t).join(' · ')}
                </p>
                <div className="row">{add}</div>
              </section>
              <button className="planLink" onClick={() => pageTo('plan')}>
                <ListChecks size={20} />
                <strong>{t(book.plan ? 'daily' : 'setup')}</strong>
                {book.plan && <span>{book.plan.studyTime}</span>}
                <ArrowRight size={18} />
              </button>
              <section className="cards examCards" style={{ '--count': skills.length }}>
                {skills.map((s) => {
                  const a = rows.find((r) => r.skill === s)
                  const prev =
                    a &&
                    rows.find(
                      (r) =>
                        r.id !== a.id && r.skill === s && (r.type === 'raw') === (a.type === 'raw'),
                    )
                  const score = (r) => (r.type === 'raw' ? (100 * r.score) / r.max : r.score)
                  const delta = prev ? score(a) - score(prev) : null
                  return (
                    <button
                      className={'card ' + s}
                      key={s}
                      aria-pressed={s === selected}
                      onClick={() => {
                        choose(s)
                        setChartType('')
                      }}
                    >
                      <span className="row">
                        <Icon skill={s} />
                        {t(s)}
                      </span>
                      <strong>{a ? fmt(a) : '—'}</strong>
                      <small>
                        {delta !== null
                          ? (delta > 0 ? '+' : '') +
                            nf.format(delta) +
                            ' ' +
                            (a.type === 'raw' ? 'pp' : t('point'))
                          : a
                            ? dateFmt(a.date)
                            : t('empty')}
                        {a && exam === 'TCF' && a.type !== 'raw'
                          ? ' · ' + t(level({ score: a.score, type: a.max === 20 ? '/20' : 'TCF' }))
                          : ''}
                      </small>
                    </button>
                  )
                })}
              </section>
              <div className="columns">
                <section className="panel">
                  <div className="between">
                    <h2>{t('graph')}</h2>
                    <select
                      aria-label={t('range')}
                      value={period}
                      onChange={(e) => setPeriod(+e.target.value)}
                    >
                      {[0, 7, 30, 90].map((n) => (
                        <option value={n} key={n}>
                          {n ? n + ' ' + t('day') : t('any')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="legend">
                    {t(selected)}{' '}
                    {modes.length > 0 && (
                      <select
                        aria-label={t('mode')}
                        value={mode}
                        onChange={(e) => setChartType(e.target.value)}
                      >
                        {modes.map((k) => (
                          <option value={k} key={k}>
                            {t(k)}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  {series.length ? (
                    <div className="scoreChart">
                      <svg
                        viewBox="0 0 600 175"
                        role="img"
                        aria-label={series.map((r) => r.date + ' ' + fmt(r)).join(', ')}
                      >
                        {[15, 80, 145].map((y) => (
                          <path
                            key={y}
                            d={'M10 ' + y + 'H590'}
                            stroke="var(--line)"
                            strokeDasharray="5 5"
                          />
                        ))}
                        <polyline
                          points={series
                            .map((r, i) => [
                              series.length === 1 ? 300 : 12 + (576 * i) / (series.length - 1),
                              145 - (130 * r.score) / r.max,
                            ])
                            .join(' ')}
                          fill="none"
                          stroke="var(--blue)"
                          strokeWidth="3"
                        />
                        {series.map((r, i) => (
                          <circle
                            key={r.id}
                            cx={series.length === 1 ? 300 : 12 + (576 * i) / (series.length - 1)}
                            cy={145 - (130 * r.score) / r.max}
                            r="4"
                            fill="var(--blue)"
                          >
                            <title>
                              {dateFmt(r.date)} · {fmt(r)}
                            </title>
                          </circle>
                        ))}
                      </svg>
                      <div className="between">
                        <small>{dateFmt(series[0].date)}</small>
                        <small>{dateFmt(series.at(-1).date)}</small>
                      </div>
                    </div>
                  ) : (
                    <div className="blank graphBlank">{t('empty')}</div>
                  )}
                </section>
                <section className="panel">
                  <div className="between">
                    <h2>{t('recent')}</h2>
                    <button className="link" onClick={() => pageTo('history')}>
                      {t('all')}
                    </button>
                  </div>
                  {list(rows.slice(0, 4))}
                </section>
              </div>
            </>
          )}
          {page === 'plan' && (
            <ExamPlan key={exam + Boolean(demo)} {...{ exam, book, t, change, edit, now, fmt }} />
          )}
          {page === 'history' && (
            <>
              <div className="between title">
                <h1>
                  {t('history')} · {exam}
                </h1>
                {add}
              </div>
              <section className="panel">
                <select
                  aria-label={t('section')}
                  value={filter}
                  onChange={(e) => filterBy(e.target.value)}
                >
                  <option value="">{t('all')}</option>
                  {skills.map((s) => (
                    <option value={s} key={s}>
                      {t(s)}
                    </option>
                  ))}
                </select>
                {list(rows.filter((r) => !filter || r.skill === filter))}
              </section>
            </>
          )}
          {page === 'data' && (
            <>
              <h1 className="title">{t('data')}</h1>
              <section className="panel info">
                <h2>Pagewise</h2>
                <p>{t('db')}</p>
                <div className="row">
                  <button className="primary" onClick={backup}>
                    {t('export')}
                  </button>
                  <button
                    className="secondary"
                    onClick={() => document.getElementById('backupFile').click()}
                  >
                    {t('restore')}
                  </button>
                  <input hidden id="backupFile" type="file" accept=".json" onChange={restore} />
                </div>
                <div className="row">
                  <button
                    className="link"
                    onClick={() => {
                      if (demo) setDemo(null)
                      else {
                        const next = structuredClone(state)
                        next.exam = 'TCF'
                        next.books.TCF = { plan: null, results: sampleResults() }
                        setDemo(next)
                        pageTo('home')
                      }
                    }}
                  >
                    {t(demo ? 'exit' : 'demo')}
                  </button>
                  <button
                    className="link"
                    aria-pressed={alerts}
                    onClick={async () => {
                      try {
                        if (!alerts && (await Notification.requestPermission()) !== 'granted')
                          return say('denied')
                        document.cookie =
                          'exam_alerts=' + Number(!alerts) + '; Max-Age=31536000; Path=/'
                        setAlerts(!alerts)
                      } catch {
                        say('denied')
                      }
                    }}
                  >
                    <Bell size={15} />
                    {t('alerts')}
                    {alerts ? ' ✓' : ''}
                  </button>
                </div>
              </section>
            </>
          )}
          <footer>{demo ? t('demo') : 'Pagewise · ' + exam}</footer>
        </main>
      </fieldset>
      {editing && (
        <ScoreDialog
          {...{ exam, t, save, remove }}
          entry={editing}
          close={() => edit(null)}
          busy={disabled}
          error={api.error}
        />
      )}
      {status && (
        <div className="toast" role="status">
          {t(status)}
        </div>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')).render(<App />)
