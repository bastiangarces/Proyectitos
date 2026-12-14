import { requireAdmin } from '@/lib/auth/server-session'
import Link from 'next/link'
import { getCardRepository } from '@/lib/cards'
import { CardList } from '@/components/admin/CardList'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Cartas' }

export default async function AdminHome() {
  await requireAdmin() // además del layout: en navegación cliente el layout no se vuelve a ejecutar
  let cards
  try {
    cards = await getCardRepository().list()
  } catch (e) {
    console.error('[gamaadmin]', e)
    return (
      <div className="admin-empty" role="alert">
        <h1 className="admin-title">No pudimos cargar tus cartas</h1>
        <p>Falló la conexión con la base de datos. Recarga la página en unos segundos.</p>
      </div>
    )
  }

  return (
    <>
      <div className="admin-head">
        <h1 className="admin-title">
          Cartas publicadas <span className="admin-count tnum">{cards.length}</span>
        </h1>
        <Link href="/gamaadmin/nueva" className="btn btn-foil-sm">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
          Nueva carta
        </Link>
      </div>
      {cards.length === 0 ? (
        <div className="admin-empty">
          <p className="admin-empty-title">Todavía no publicas ninguna carta.</p>
          <p>Toca «Nueva carta», sube la foto y aparecerá de inmediato en la tienda.</p>
        </div>
      ) : (
        <CardList cards={cards} />
      )}
    </>
  )
}
