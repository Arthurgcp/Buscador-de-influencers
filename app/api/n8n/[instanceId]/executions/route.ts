import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'
import { decrypt } from '@/lib/crypto'
import { createN8nClient } from '@/lib/n8n'

export const runtime = 'nodejs'

type Params = { params: Promise<{ instanceId: string }> }

/**
 * GET /api/n8n/[instanceId]/executions
 * Proxy para o n8n — lista execuções da instância.
 * Query params: limit, cursor, workflowId, status
 */
export async function GET(request: NextRequest, { params }: Params) {
  const { instanceId } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminSupabaseClient()
  const { data: instance, error } = await admin
    .from('n8n_instances')
    .select('id, base_url, api_key_encrypted')
    .eq('id', instanceId)
    .single()

  if (error || !instance) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  let apiKey: string
  try {
    apiKey = decrypt(instance.api_key_encrypted)
  } catch {
    return NextResponse.json({ error: 'Falha ao decriptar API key' }, { status: 500 })
  }

  const { searchParams } = new URL(request.url)
  const limit = Number(searchParams.get('limit') ?? 20)
  const cursor = searchParams.get('cursor') ?? undefined
  const workflowId = searchParams.get('workflowId') ?? undefined
  const status = searchParams.get('status') ?? undefined

  const n8n = createN8nClient(instance.base_url, apiKey)

  try {
    const data = await n8n.getExecutions({ limit, cursor, workflowId, status })
    return NextResponse.json(data)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro ao buscar execuções'
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
