'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import type { Card } from '@/lib/cards/types'
import { filterAndSort, ORDENES, parseOrden, type Orden } from '@/lib/search'
import { GLOBAL_WHATSAPP_URL } from '@/lib/whatsapp'
import { CardTile } from './CardTile'
import { WhatsAppIcon } from './WhatsAppIcon'

type Props = { cards: Card[]; initialQ: string; initialOrden: Orden }

export function Catalog({ cards, initialQ, initialOrden }: Props) {
  const [q, setQ] = useState(initialQ)
  const [orden, setOrden] = useState<Orden>(initialOrden)
  const searchId = useId()
  const sortId = useId()

  const visible = useMemo(() => filterAndSort(cards, q, orden), [cards, q, orden])
  const filtering = q.trim() !== '' || orden !== 'nuevas'

  // En el sitio estático (GitHub Pages) el servidor no ve ?q= ni ?orden=: se leen aquí al cargar.
  useEffect(() => {
    if (initialQ || initialOrden !== 'nuevas') return
    const sp = new URLSearchParams(window.location.search)
    const urlQ = (sp.get('q') ?? '').slice(0, 80)
    const urlOrden = parseOrden(sp.get('orden') ?? '')
    if (urlQ) setQ(urlQ)
    if (urlOrden !== 'nuevas') setOrden(urlOrden)
    // Solo al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Refleja búsqueda y orden en la URL sin navegar (se puede compartir el enlace).
  useEffect(() => {
    const url = new URL(window.location.href)
    if (q.trim()) url.searchParams.set('q', q.trim())
    else url.searchParams.delete('q')
    if (orden !== 'nuevas') url.searchParams.set('orden', orden)
    else url.searchParams.delete('orden')
    window.history.replaceState(window.history.state, '', url)
  }, [q, orden])

  const count = visible.length
  const countText = q.trim()
    ? `${count} ${count === 1 ? 'resultado' : 'resultados'}`
    : `${cards.length} ${cards.length === 1 ? 'carta disponible' : 'cartas disponibles'}`

  return (
    <section className="catalog" aria-labelledby="catalogo-titulo">
      <h2 id="catalogo-titulo" className="visually-hidden">
        Catálogo de cartas
      </h2>
      <div className="toolbar" role="search">
        <div className="wrap toolbar-inner">
          <div className="search">
            <label htmlFor={searchId} className="visually-hidden">
              Buscar carta por nombre
            </label>
            <svg className="search-icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2.2" />
              <path d="m20 20-4-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
            </svg>
            <input
              id={searchId}
              type="search"
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              placeholder="Buscar carta"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="sort">
            <label htmlFor={sortId} className="visually-hidden">
              Ordenar cartas
            </label>
            <select id={sortId} value={orden} onChange={(e) => setOrden(parseOrden(e.target.value))}>
              {ORDENES.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="wrap">
        <p className="catalog-count tnum" aria-live="polite">
          {countText}
        </p>

        {count === 0 ? (
          <div className="state">
            <p className="state-title">No encontramos «{q.trim()}».</p>
            <p className="state-text">
              Puede que la tenga y aún no esté publicada. Pregunta por WhatsApp o revisa el catálogo completo.
            </p>
            <div className="state-actions">
              <button type="button" className="btn btn-linea" onClick={() => setQ('')}>
                Ver todas las cartas
              </button>
              <a className="btn btn-tinta" href={GLOBAL_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon size={20} />
                Preguntar por WhatsApp
              </a>
            </div>
          </div>
        ) : (
          <div className={`grid${filtering ? '' : ' grid-rhythm'}`}>
            {visible.map((card, i) => (
              <CardTile key={card.id} card={card} featured={!filtering && i === 0} priority={i < 2} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
