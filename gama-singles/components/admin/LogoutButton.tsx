'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

export function LogoutButton() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  async function logout() {
    setPending(true)
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
    } finally {
      router.replace('/gamaadmin/login')
      router.refresh()
    }
  }
  return (
    <button type="button" className="link-button" onClick={logout} disabled={pending}>
      {pending ? 'Cerrando…' : 'Cerrar sesión'}
    </button>
  )
}
