import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'
import { encrypt } from '@/lib/crypto'

export const runtime = 'nodejs'

type Params = { params: Promise<{ id: string }> }

/** GET /api/instances/[id] — detalhe sem api_key */
export async function GET(_req: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminSupabaseClient()
  const { data, error } = await admin
    .from('n8n_instances')
    .select('id, name, base_url, created_at, last_seen_at')
    .eq('id', id)
    .single()

  if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ data })
}

/** PATCH /api/instances/[id] — atualiza campos (admin) */
export async function PATCH(request: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const role = user.user_metadata?.role ?? 'viewer'
  if (role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const updates: Record<string, unknown> = {}

  if (body.name) updates.name = body.name
  if (body.base_url) {
    try { new URL(body.base_url) } catch {
      return NextResponse.json({ error: 'base_url inválida' }, { status: 400 })
    }
    updates.base_url = body.base_url.replace(/\/$/, '')
  }
  if (body.api_key) {
    updates.api_key_encrypted = encrypt(body.api_key)
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: 'Nenhum campo para atualizar' }, { status: 400 })
  }

  const admin = createAdminSupabaseClient()
  const { data, error } = await admin
    .from('n8n_instances')
    .update(updates)
    .eq('id', id)
    .select('id, name, base_url, created_at, last_seen_at')
    .single()

  if (error || !data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ data })
}

/** DELETE /api/instances/[id] — remove instância (admin) */
export async function DELETE(_req: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const role = user.user_metadata?.role ?? 'viewer'
  if (role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const admin = createAdminSupabaseClient()
  const { error } = await admin.from('n8n_instances').delete().eq('id', id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
