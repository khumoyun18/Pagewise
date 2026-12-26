import React, { useState, useRef, useEffect } from 'react'
const copy = {
  uz: [
    'Hisob',
    'Kirish',
    'Ro‘yxatdan o‘tish',
    'Hisobdan chiqish',
    'Login',
    'Parol',
    'Yopish',
    'Login uchun 3–32 ta lotin harfi, raqam yoki pastki chiziq ishlating. Parol 10–128 belgidan iborat bo‘lsin.',
    'Login yoki parol xato.',
    'Bu login band.',
    'Bir daqiqadan keyin qayta urining.',
    'Sahifani yangilab, qayta urining.',
    'Joriy mehmon rejasi va ballari yangi hisobingizga o‘tadi.',
  ],
  en: [
    'Account',
    'Sign in',
    'Register',
    'Sign out',
    'Username',
    'Password',
    'Close',
    'Use 3–32 letters, digits or underscores for the username and 10–128 characters for the password.',
    'Incorrect username or password.',
    'Username already taken.',
    'Try again in a minute.',
    'Refresh and try again.',
    'Your guest plan and scores will move to your new account.',
  ],
  fr: [
    'Compte',
    'Connexion',
    'Créer un compte',
    'Déconnexion',
    'Identifiant',
    'Mot de passe',
    'Fermer',
    'Utilisez 3 à 32 lettres latines, chiffres ou tirets bas et un mot de passe de 10 à 128 caractères.',
    'Identifiant ou mot de passe incorrect.',
    'Identifiant déjà utilisé.',
    'Réessayez dans une minute.',
    'Actualisez la page et réessayez.',
    'Votre planning et vos notes seront transférés dans votre nouveau compte.',
  ],
}
export function Account({ lang, user }) {
  const c = copy[lang],
    dialog = useRef(null)
  const [open, show] = useState(false),
    [register, mode] = useState(false),
    [busy, wait] = useState(false),
    [error, fail] = useState('')
  useEffect(() => {
    if (open) dialog.current.showModal()
  }, [open])
  async function submit(e) {
    e.preventDefault()
    if (busy) return
    const form = Object.fromEntries(new FormData(e.currentTarget))
    wait(true)
    fail('')
    try {
      const res = await fetch('/api/auth/' + (user ? 'logout' : register ? 'register' : 'login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) {
        const { error } = await res.json()
        fail(c[{ rules: 7, credentials: 8, taken: 9, slow: 10 }[error] ?? 11])
        return
      }
      try {
        localStorage.setItem('exam-migration-complete', '1')
      } catch {}
      location.reload()
    } catch {
      fail(c[11])
    } finally {
      wait(false)
    }
  }
  function close() {
    if (!busy) {
      show(false)
      fail('')
    }
  }
  return (
    <>
      <button className="secondary" onClick={() => show(true)}>
        {user || c[0]}
      </button>
      {open && (
        <dialog
          ref={dialog}
          aria-labelledby="accountTitle"
          onCancel={(e) => {
            e.preventDefault()
            close()
          }}
        >
          <div className="between">
            <h2 id="accountTitle">{user || c[register ? 2 : 1]}</h2>
            <button disabled={busy} aria-label={c[6]} onClick={close}>
              ✕
            </button>
          </div>
          <form onSubmit={submit}>
            {!user && (
              <>
                <label>
                  {c[4]}
                  <input
                    autoComplete="username"
                    name="name"
                    pattern="[A-Za-z0-9_]{3,32}"
                    required
                    maxLength={32}
                  />
                </label>
                <label>
                  {c[5]}
                  <input
                    type="password"
                    name="password"
                    autoComplete={register ? 'new-password' : 'current-password'}
                    minLength={10}
                    maxLength={128}
                    required
                  />
                </label>
                {register && (
                  <small>
                    {c[7]} {c[12]}
                  </small>
                )}
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <button className="primary" disabled={busy}>
              {c[user ? 3 : register ? 2 : 1]}
            </button>
            {!user && (
              <button
                type="button"
                className="link"
                disabled={busy}
                onClick={() => {
                  mode(!register)
                  fail('')
                }}
              >
                {c[register ? 1 : 2]}
              </button>
            )}
          </form>
        </dialog>
      )}
    </>
  )
}
