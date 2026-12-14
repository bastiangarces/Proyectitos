import { requireAdmin } from '@/lib/auth/server-session'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { loadCard } from '@/lib/catalog'
import { CardForm } from '@/components/admin/CardForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Editar carta' }

export default async function EditCardPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin()
  const card = await loadCard((await params).id)
  if (!card) notFound()
  return (
    <>
      <nav className="admin-back" aria-label="Volver">
        <Link href="/gamaadmin">Volver a mis cartas</Link>
      </nav>
      <h1 className="admin-title">Editar carta</h1>
      <CardForm card={card} />
    </>
  )
}
