import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
const derive = promisify(scrypt)
const random = () => randomBytes(32).toString('hex')
function cookie(req, res, value, age) {
  res.setHeader(
    'Set-Cookie',
    'exam_login=' +
      value +
      '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
      age +
      (req.socket.encrypted || req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''),
  )
}
export function accounts(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS accounts(name TEXT PRIMARY KEY,salt TEXT NOT NULL,hash TEXT NOT NULL,profile TEXT UNIQUE NOT NULL);
 CREATE TABLE IF NOT EXISTS logins(id TEXT PRIMARY KEY,name TEXT NOT NULL,expires INTEGER NOT NULL)`)
  const attempts = new Map()
  function current(req) {
    const id = /(?:^|;\s*)exam_login=([a-f0-9]{64})(?:;|$)/.exec(req.headers.cookie || '')?.[1]
    return (
      id &&
      db
        .prepare(
          'SELECT accounts.name,profile,logins.id FROM logins JOIN accounts USING(name) WHERE id=? AND expires>?',
        )
        .get(id, Date.now())
    )
  }
  async function handle(action, req, res, reply, guest, user) {
    if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json'))
      return reply(400, { error: 'invalid' })
    if (action === 'logout') {
      if (user) db.prepare('DELETE FROM logins WHERE id=?').run(user.id)
      cookie(req, res, '', 0)
      return reply(200, { ok: true })
    }
    if (user || !['register', 'login'].includes(action)) return reply(400, { error: 'invalid' })
    let size = 0,
      chunks = []
    for await (const part of req) {
      size += part.length
      if (size > 4096) return reply(413, { error: 'invalid' })
      chunks.push(part)
    }
    let form
    try {
      form = JSON.parse(Buffer.concat(chunks))
    } catch {
      return reply(400, { error: 'invalid' })
    }
    const name = typeof form?.name === 'string' ? form.name.trim().toLowerCase() : '',
      password = form?.password
    if (
      !/^[a-z0-9_]{3,32}$/.test(name) ||
      typeof password !== 'string' ||
      password.length < 10 ||
      password.length > 128
    )
      return reply(400, { error: 'rules' })
    const client = req.socket.remoteAddress,
      now = Date.now()
    for (const [key, item] of attempts) if (item.until <= now) attempts.delete(key)
    const count = attempts.get(client) || { n: 0, until: now + 60000 }
    attempts.set(client, count)
    if (++count.n > 20) return reply(429, { error: 'slow' })
    const account = db.prepare('SELECT * FROM accounts WHERE name=?').get(name)
    const salt = action === 'login' && account ? account.salt : random()
    const hash = await derive(password, salt, 64, { N: 32768, maxmem: 64 * 1024 * 1024 })
    if (
      action === 'login' &&
      (!account || !timingSafeEqual(hash, Buffer.from(account.hash, 'hex')))
    )
      return reply(401, { error: 'credentials' })
    const id = random(),
      age = 30 * 86400
    db.exec('BEGIN IMMEDIATE')
    try {
      if (action === 'register') {
        if (db.prepare('SELECT 1 FROM accounts WHERE name=?').get(name)) {
          db.exec('ROLLBACK')
          return reply(409, { error: 'taken' })
        }
        const snapshot = guest && db.prepare('SELECT * FROM profiles WHERE token=?').get(guest)
        if (!snapshot) {
          db.exec('ROLLBACK')
          return reply(409, { error: 'reload' })
        }
        const profile = random()
        db.prepare('INSERT INTO profiles VALUES (?,?,?)').run(
          profile,
          snapshot.revision + 1,
          snapshot.body,
        )
        db.prepare('INSERT INTO accounts VALUES (?,?,?,?)').run(
          name,
          salt,
          hash.toString('hex'),
          profile,
        )
        db.prepare('DELETE FROM profiles WHERE token=?').run(guest)
      }
      db.prepare('DELETE FROM logins WHERE expires<=?').run(now)
      db.prepare('INSERT INTO logins VALUES (?,?,?)').run(id, name, now + age * 1000)
      db.exec('COMMIT')
    } catch (err) {
      db.exec('ROLLBACK')
      throw err
    }
    cookie(req, res, id, age)
    reply(200, { ok: true })
  }
  return { current, handle }
}
