import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'
import { decrypt } from '@/lib/crypto'
import { createN8nClient } from '@/lib/n8n'

export const runtime = 'nodejs'

type Params = { params: Promise<{ id: string }> }

/**
 * POST /api/instances/[id]/provision/activate
 * Body: { mainWorkflowId: string, verifyWorkflowId: string }
 *
 * Step 5: Ativa os dois workflows no n8n.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const role = user.user_metadata?.role ?? 'viewer'
  if (role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const { mainWorkflowId, verifyWorkflowId } = body

  if (!mainWorkflowId || !verifyWorkflowId) {
    return NextResponse.json(
      { error: 'mainWorkflowId e verifyWorkflowId são obrigatórios' },
      { status: 400 }
    )
  }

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
  const results: Record<string, unknown> = {}

  try {
    results.verifyWorkflow = await n8n.activateWorkflow(verifyWorkflowId)
  } catch (err) {
    return NextResponse.json(
      { error: `Erro ao ativar sub-workflow: ${err instanceof Error ? err.message : err}` },
      { status: 500 }
    )
  }

  try {
    results.mainWorkflow = await n8n.activateWorkflow(mainWorkflowId)
  } catch (err) {
    return NextResponse.json(
      { error: `Erro ao ativar workflow principal: ${err instanceof Error ? err.message : err}` },
      { status: 500 }
    )
  }

  return NextResponse.json({ ok: true, results })
}
