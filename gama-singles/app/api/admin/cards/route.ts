import { handleCreate } from '@/lib/admin/handlers'
import { run } from '@/lib/admin/deps'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export function POST(req: Request) {
  return run((deps) => handleCreate(req, deps))
}
