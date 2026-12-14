'use client'

import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { INSTAGRAM_URL } from './links'

export function CatalogEmpty() {
  return (
    <div className="wrap">
      <div className="state">
        <p className="state-title">Todavía no hay cartas publicadas.</p>
        <p className="state-text">Las novedades salen primero en Instagram.</p>
        <div className="state-actions">
          <a className="btn btn-tinta" href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            Ver @gamasingles en Instagram
          </a>
        </div>
      </div>
    </div>
  )
}

export function CatalogError({ onRetry }: { onRetry?: () => void }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const retry = onRetry ?? (() => start(() => router.refresh()))
  return (
    <div className="wrap">
      <div className="state state-error" role="alert">
        <p className="state-title">No pudimos cargar el catálogo.</p>
        <p className="state-text">
          Falló la conexión con el servidor; las cartas siguen ahí. Intenta de nuevo en unos segundos.
        </p>
        <div className="state-actions">
          <button type="button" className="btn btn-tinta" onClick={retry} disabled={pending}>
            {pending ? 'Reintentando…' : 'Reintentar'}
          </button>
        </div>
      </div>
    </div>
  )
}
