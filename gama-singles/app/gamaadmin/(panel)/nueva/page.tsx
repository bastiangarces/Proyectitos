import Link from 'next/link'
import { CardForm } from '@/components/admin/CardForm'

export const metadata = { title: 'Nueva carta' }

export default function NewCardPage() {
  return (
    <>
      <nav className="admin-back" aria-label="Volver">
        <Link href="/gamaadmin">Volver a mis cartas</Link>
      </nav>
      <h1 className="admin-title">Nueva carta</h1>
      <CardForm />
    </>
  )
}
