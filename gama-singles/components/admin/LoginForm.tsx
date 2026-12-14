'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'

export function LoginForm() {
  const router = useRouter()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [show, setShow] = useState(false)
  const userRef = useRef<HTMLInputElement>(null)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending) return
    const fd = new FormData(e.currentTarget)
    const user = String(fd.get('user') ?? '').trim()
    const password = String(fd.get('password') ?? '')
    if (!user || !password) {
      setError('Escribe tu usuario y tu contraseña.')
      return
    }
    setPending(true)
    setError('')
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ user, password }),
      })
      if (res.ok) {
        router.replace('/gamaadmin')
        router.refresh()
        return
      }
      const body = await res.json().catch(() => ({}))
      setError(body.error || 'No pudimos iniciar sesión. Intenta de nuevo.')
      userRef.current?.focus()
    } catch {
      setError('Sin conexión. Revisa tu internet e intenta de nuevo.')
    } finally {
      setPending(false)
    }
  }

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {error && (
        <p className="form-alert form-alert-error" role="alert">
          {error}
        </p>
      )}
      <div className="field">
        <label htmlFor="user">Usuario</label>
        <input
          ref={userRef}
          id="user"
          name="user"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="password">Contraseña</label>
        <div className="input-with-action">
          <input id="password" name="password" type={show ? 'text' : 'password'} autoComplete="current-password" required />
          <button
            type="button"
            className="input-action"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            aria-controls="password"
          >
            {show ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>
      </div>
      <button type="submit" className="btn btn-tinta btn-block" disabled={pending}>
        {pending ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  )
}
