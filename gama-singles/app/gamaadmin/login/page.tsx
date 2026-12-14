import { redirect } from 'next/navigation'
import { isAdmin } from '@/lib/auth/server-session'
import { LoginForm } from '@/components/admin/LoginForm'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Entrar' }

export default async function LoginPage() {
  if (await isAdmin()) redirect('/gamaadmin')
  return (
    <main className="login">
      <div className="login-box">
        <img className="login-logo" src="/brand/gama-avatar.png" alt="Gama Singles" width={88} height={88} />
        <h1 className="login-title">Panel de cartas</h1>
        <LoginForm />
      </div>
    </main>
  )
}
