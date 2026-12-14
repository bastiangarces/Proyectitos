'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import type { Card } from '@/lib/cards/types'
import { formatCLP } from '@/lib/format'
import { variantUrl } from '@/lib/cards/variants'

const fecha = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short', year: 'numeric' })

export function CardList({ cards }: { cards: Card[] }) {
  const router = useRouter()
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [target, setTarget] = useState<Card | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    const d = dialogRef.current
    if (!d) return
    if (target && !d.open) d.showModal()
    if (!target && d.open) d.close()
  }, [target])

  async function confirmDelete() {
    if (!target) return
    setPending(true)
    setError('')
    try {
      const res = await fetch(`/api/admin/cards/${target.id}`, { method: 'DELETE' })
      if (res.status === 401) {
        router.replace('/gamaadmin/login')
        return
      }
      if (!res.ok && res.status !== 404) {
        const body = await res.json().catch(() => ({}))
        setError(body.error || 'No se pudo eliminar. Intenta de nuevo.')
        return
      }
      setStatus(`Eliminaste «${target.title}».`)
      setTarget(null)
      router.refresh()
    } catch {
      setError('Sin conexión. Revisa tu internet e intenta de nuevo.')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <p className="visually-hidden" role="status">
        {status}
      </p>
      {status && <p className="form-alert form-alert-ok">{status}</p>}
      <ul className="card-list">
        {cards.map((c) => (
          <li key={c.id} className="card-row">
            <img src={variantUrl(c.image_url, 480)} alt="" width={64} height={80} loading="lazy" />
            <div className="card-row-info">
              <p className="card-row-title">{c.title}</p>
              <p className="card-row-meta">
                <span className="card-row-price tnum">{formatCLP(c.price_clp)}</span>
                <span>Publicada el {fecha.format(new Date(c.created_at))}</span>
              </p>
            </div>
            <div className="card-row-actions">
              <Link className="btn btn-linea btn-sm" href={`/gamaadmin/${c.id}/editar`}>
                Editar<span className="visually-hidden"> {c.title}</span>
              </Link>
              <button
                type="button"
                className="btn btn-peligro-linea btn-sm"
                onClick={() => {
                  setError('')
                  setTarget(c)
                }}
              >
                Eliminar<span className="visually-hidden"> {c.title}</span>
              </button>
            </div>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        className="confirm"
        aria-labelledby="confirm-title"
        onClose={() => setTarget(null)}
        onCancel={(e) => {
          if (pending) e.preventDefault()
        }}
      >
        <h2 id="confirm-title" className="confirm-title">
          ¿Eliminar esta carta?
        </h2>
        <p className="confirm-text">
          «{target?.title}» desaparecerá de la tienda y se borrará su foto. No se puede deshacer.
        </p>
        {error && (
          <p className="form-alert form-alert-error" role="alert">
            {error}
          </p>
        )}
        <div className="confirm-actions">
          <button type="button" className="btn btn-linea" onClick={() => setTarget(null)} disabled={pending} autoFocus>
            Cancelar
          </button>
          <button type="button" className="btn btn-peligro" onClick={confirmDelete} disabled={pending}>
            {pending ? 'Eliminando…' : 'Eliminar carta'}
          </button>
        </div>
      </dialog>
    </>
  )
}
