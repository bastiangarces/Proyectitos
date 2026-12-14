import { handleDelete, handleUpdate } from '@/lib/admin/handlers'
import { run } from '@/lib/admin/deps'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

type Ctx = { params: Promise<{ id: string }> }

export async function PUT(req: Request, { params }: Ctx) {
  const { id } = await params
  return run((deps) => handleUpdate(req, id, deps))
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params
  return run((deps) => handleDelete(req, id, deps))
}
