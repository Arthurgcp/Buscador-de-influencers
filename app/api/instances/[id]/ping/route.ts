import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'
import { decrypt } from '@/lib/crypto'
import { createN8nClient } from '@/lib/n8n'

export const runtime = 'nodejs'

type Params = { params: Promise<{ id: string }> }

/** POST /api/instances/[id]/ping — testa conectividade com a instância n8n */
export async function POST(_req: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminSupabaseClient()
  const { data: instance, error } = await admin
    .from('n8n_instances')
    .select('id, base_url, api_key_encrypted')
    .eq('id', id)
    .single()

  if (error || !instance) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  let apiKey: string
  try {
    apiKey = decrypt(instance.api_key_encrypted)
  } catch {
    return NextResponse.json({ error: 'Falha ao decriptar API key' }, { status: 500 })
  }

  const n8n = createN8nClient(instance.base_url, apiKey)
  const start = Date.now()

  try {
    const ok = await n8n.testConnection()
    const latencyMs = Date.now() - start

    // Atualiza last_seen_at se ping ok
    if (ok) {
      await admin
        .from('n8n_instances')
        .update({ last_seen_at: new Date().toISOString() })
        .eq('id', id)
    }

    return NextResponse.json({ ok, latencyMs })
  } catch (err) {
    const latencyMs = Date.now() - start
    const message = err instanceof Error ? err.message : 'Timeout ou instância offline'
    return NextResponse.json({ ok: false, latencyMs, error: message })
  }
}
