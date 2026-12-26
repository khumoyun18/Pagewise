import { useEffect, useRef, useState } from 'react'
import { decode } from './plan'
import { initialState, validate } from './exams'

export function importBackup(text) {
  const json = JSON.parse(text)
  if (json.version === 3) return validate(json.state)
  const legacy = decode(text)
  if (legacy.plan) {
    const plan = legacy.plan
    Object.assign(plan, {
      examTime: '09:00',
      studyTime: '18:00',
      zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      examAt: new Date(plan.exam + 'T09:00').toISOString(),
    })
  }
  return legacy
}
export function useWorkspace() {
  const [record, setRecord] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false)
  const lock = useRef(false)
  async function get() {
    const res = await fetch('/api/workspace', { cache: 'no-store' })
    if (!res.ok) throw Error()
    return res.json()
  }
  async function put(state, revision, user = null) {
    const res = await fetch('/api/workspace', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state, revision, user }),
    })
    if (res.status === 409) {
      setRecord(await get())
      throw Error('conflict')
    }
    if (!res.ok) throw Error()
    return { state, user, ...(await res.json()) }
  }
  async function load() {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      let data = await get()
      if (!data.user && data.revision === 0) {
        let old
        try {
          if (!localStorage.getItem('exam-migration-complete')) old = localStorage.getItem('tcf-v1')
        } catch {}
        if (old)
          try {
            const book = importBackup(old)
            const state = initialState()
            state.books.TCF = book
            data = await put(state, 0)
          } catch (err) {
            if (err.message === 'conflict') data = await get()
            else setError('invalidLegacy')
          }
      }
      setRecord(data)
    } catch {
      setError('error')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  async function save(state) {
    if (lock.current || !record) return false
    lock.current = true
    setBusy(true)
    setError('')
    try {
      validate(state)
      setRecord(await put(state, record.revision, record.user))
      return true
    } catch (err) {
      setError(
        err.message === 'conflict' ? 'conflict' : err.message === 'invalid' ? 'invalid' : 'error',
      )
      return false
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  useEffect(() => {
    load()
  }, [])
  return { user: record?.user, state: record?.state, error, busy, save, load, setError }
}
