import { accounts } from './accounts.js'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { initialState, validate } from '../src/exams.js'

export function openApi(file = process.env.DATABASE_PATH || 'data/progress.sqlite') {
  mkdirSync(dirname(resolve(file)), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec(
    'PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS profiles (token TEXT PRIMARY KEY, revision INTEGER NOT NULL, body TEXT NOT NULL)',
  )
  const auth = accounts(db)
  return async function api(req, res, next) {
    const route = req.url?.split('?')[0]
    if (route !== '/api/workspace' && !route?.startsWith('/api/auth/')) return next()
    const reply = (status, value) => {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
      res.end(JSON.stringify(value))
    }
    try {
      if (req.headers['sec-fetch-site'] === 'cross-site') return reply(403, { error: 'origin' })
      const guest = /\bexam_session=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1]
      const user = auth.current(req)
      if (route !== '/api/workspace')
        return await auth.handle(route.slice(10), req, res, reply, guest, user)
      const token = user?.profile || guest
      let profile =
        token && db.prepare('SELECT revision,body FROM profiles WHERE token=?').get(token)
      if (req.method === 'GET') {
        if (!profile) {
          const id = randomBytes(32).toString('hex')
          profile = { revision: 0, body: JSON.stringify(initialState()) }
          db.prepare('INSERT INTO profiles VALUES (?,0,?)').run(id, profile.body)
          res.setHeader(
            'Set-Cookie',
            'exam_session=' +
              id +
              '; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000' +
              (req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https'
                ? '; Secure'
                : ''),
          )
        }
        return reply(200, {
          user: user?.name || null,
          revision: profile.revision,
          state: JSON.parse(profile.body),
        })
      }
      if (req.method !== 'PUT') return reply(405, { error: 'method' })
      if (!profile) return reply(401, { error: 'session' })
      if (!req.headers['content-type']?.startsWith('application/json'))
        return reply(415, { error: 'format' })
      const chunks = []
      let bytes = 0
      for await (const chunk of req) {
        bytes += chunk.length
        if (bytes > 4000000) return reply(413, { error: 'size' })
        chunks.push(chunk)
      }
      let request
      try {
        request = JSON.parse(Buffer.concat(chunks).toString())
        validate(request.state)
        if (!Number.isSafeInteger(request.revision)) throw Error()
      } catch {
        return reply(400, { error: 'invalid' })
      }
      if ((request.user ?? null) !== (user?.name ?? null)) return reply(409, { error: 'conflict' })
      const update = db
        .prepare('UPDATE profiles SET body=?,revision=revision+1 WHERE token=? AND revision=?')
        .run(JSON.stringify(request.state), token, request.revision)
      return update.changes
        ? reply(200, { revision: request.revision + 1 })
        : reply(409, { error: 'conflict' })
    } catch (err) {
      console.error(err.message)
      if (!res.headersSent) reply(500, { error: 'database' })
    }
  }
}
