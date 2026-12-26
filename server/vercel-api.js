import { get, put, del, BlobPreconditionFailedError } from '@vercel/blob'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { initialState, validate } from '../src/exams.js'

const derive = promisify(scrypt)
const random = () => randomBytes(32).toString('hex')
const privateAccess = { access: 'private' }
const loginAttempts = new Map()

async function read(path) {
  const blob = await get(path, { ...privateAccess, useCache: false })
  if (!blob) return null
  return { value: await new Response(blob.stream).json(), etag: blob.blob.etag }
}

function write(path, value, etag) {
  return put(path, JSON.stringify(value), {
    ...privateAccess, addRandomSuffix: false, contentType: 'application/json',
    ...(etag ? { ifMatch: etag } : {}),
  })
}

function token(req, name) {
  const pair = (req.headers.cookie || '').split(';').map(c => c.trim()).find(c => c.startsWith(name + '='))
  const value = pair?.slice(name.length + 1)
  return /^[a-f0-9]{64}$/.test(value || '') ? value : null
}

function cookie(name, value, age) {
  return name + '=' + value + '; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=' + age
}

export function endpoint(action) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store')
    const fail = (status, error) => res.status(status).json({ error })
    try {
      if (req.headers['sec-fetch-site'] === 'cross-site') return fail(403, 'origin')
      const id = token(req, 'exam_login')
      const session = id && (await read('sessions/' + id))?.value
      const user = session && session.until > Date.now() ? session.name : null
      let guest = token(req, 'exam_session')
      const path = user ? 'profiles/' + session.profile : guest ? 'guests/' + guest : null
      if (action === 'workspace') {
        const record = path && await read(path)
        if (req.method === 'GET') {
          if (record) return res.json({ ...record.value, user })
          if (user) return fail(503, 'database')
          guest = random()
          const empty = { state: initialState(), revision: 0 }
          await write('guests/' + guest, empty)
          res.setHeader('Set-Cookie', cookie('exam_session', guest, 31536000))
          return res.json({ ...empty, user: null })
        }
        if (req.method !== 'PUT') return fail(405, 'method')
        if (!record) return fail(401, 'session')
        const body = req.body
        try { validate(body.state) } catch { return fail(400, 'invalid') }
        if (body.revision !== record.value.revision || (body.user ?? null) !== user) return fail(409, 'conflict')
        const revision = body.revision + 1
        await write(path, { state: body.state, revision }, record.etag)
        return res.json({ revision })
      }
      if (req.method !== 'POST') return fail(405, 'method')
      if (action === 'logout') {
        if (id) await del('sessions/' + id, privateAccess)
        res.setHeader('Set-Cookie', cookie('exam_login', '', 0))
        return res.json({ ok: true })
      }
      if (user || !['register','login'].includes(action)) return fail(400, 'invalid')
      const name = String(req.body?.name || '').trim().toLowerCase()
      const password = req.body?.password
      if (!/^[a-z0-9_]{3,32}$/.test(name) || typeof password !== 'string' || password.length < 10 || password.length > 128) return fail(400, 'rules')
      const now = Date.now()
      const ip = req.headers['x-vercel-forwarded-for'] || req.socket.remoteAddress
      for (const [key, entry] of loginAttempts) if (entry.until <= now) loginAttempts.delete(key)
      const counter = loginAttempts.get(ip) || { count: 0, until: now + 60000 }
      loginAttempts.set(ip, counter)
      if (++counter.count > 20) return fail(429, 'slow')
      const authPath = 'accounts/' + name
      const account = (await read(authPath))?.value
      if (action === 'register' && account) return fail(409, 'taken')
      const salt = account?.salt || random()
      const hash = await derive(password, salt, 64, { N: 32768, maxmem: 64 * 1024 * 1024 })
      if (action === 'login' && (!account || !timingSafeEqual(hash, Buffer.from(account.hash, 'hex')))) return fail(401, 'credentials')
      if (action === 'register') {
        const snapshot = guest && await read('guests/' + guest)
        if (!snapshot) return fail(409, 'reload')
        // Each contender prepares its own profile before claiming the unique account name.
        const profile = random()
        await write('profiles/' + profile, snapshot.value)
        try { await write(authPath, { salt, hash: hash.toString('hex'), profile }) }
        catch (error) {
          await del('profiles/' + profile, privateAccess)
          if (await read(authPath)) return fail(409, 'taken')
          throw error
        }
      }
      const login = random()
      const profile = account?.profile || (await read(authPath)).value.profile
      await write('sessions/' + login, { name, profile, until: now + 30 * 86400000 })
      res.setHeader('Set-Cookie', [cookie('exam_login', login, 30 * 86400), cookie('exam_session', '', 0)])
      return res.json({ ok: true })
    } catch (error) {
      if (error instanceof BlobPreconditionFailedError) return fail(409, 'conflict')
      console.error('Pagewise storage request failed', error.name)
      return fail(503, 'database')
    }
  }
}
