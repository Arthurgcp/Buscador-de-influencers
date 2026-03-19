import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'
import { encrypt } from '@/lib/crypto'
import type { N8nInstance } from '@/types'

export const runtime = 'nodejs'

/** GET /api/instances — lista todas as instâncias (api_key mascarada) */
export async function GET() {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminSupabaseClient()
  const { data, error } = await admin
    .from('n8n_instances')
    .select('id, name, base_url, created_at, last_seen_at')
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}

/** POST /api/instances — cria nova instância (somente admin) */
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const role = user.user_metadata?.role ?? 'viewer'
  if (role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const { name, base_url, api_key } = body

  if (!name || !base_url || !api_key) {
    return NextResponse.json(
      { error: 'Campos obrigatórios: name, base_url, api_key' },
      { status: 400 }
    )
  }

  // Valida URL
  try {
    new URL(base_url)
  } catch {
    return NextResponse.json({ error: 'base_url inválida' }, { status: 400 })
  }

  const api_key_encrypted = encrypt(api_key)

  const admin = createAdminSupabaseClient()
  const { data, error } = await admin
    .from('n8n_instances')
    .insert({ name, base_url: base_url.replace(/\/$/, ''), api_key_encrypted })
    .select('id, name, base_url, created_at, last_seen_at')
    .single()

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'Já existe uma instância com esse nome' },
        { status: 409 }
      )
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data }, { status: 201 })
}
