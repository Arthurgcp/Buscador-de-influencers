import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'
import { decrypt } from '@/lib/crypto'
import { createN8nClient } from '@/lib/n8n'

export const runtime = 'nodejs'

type Params = { params: Promise<{ id: string }> }

/**
 * POST /api/instances/[id]/provision/smoke-test
 * Body: { mainWorkflowId: string }
 *
 * Step 6: Executa um run manual no workflow principal com payload de teste.
 * Registra o resultado na tabela workflow_telemetry.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const role = user.user_metadata?.role ?? 'viewer'
  if (role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const { mainWorkflowId } = body

  if (!mainWorkflowId) {
    return NextResponse.json({ error: 'mainWorkflowId é obrigatório' }, { status: 400 })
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
  const startedAt = new Date().toISOString()

  let executionResult: Record<string, unknown> = {}
  let status: 'success' | 'error' = 'error'
  let errorMessage: string | null = null

  try {
    executionResult = await n8n.runWorkflow(mainWorkflowId, {
      // Payload de teste — simula mensagem WhatsApp recebida
      data: {
        remoteJid: '5511999990000@s.whatsapp.net',
        message: { conversation: 'smoke-test' },
        pushName: 'Smoke Test',
        messageType: 'conversation',
      },
    }) ?? {}
    status = 'success'
  } catch (err) {
    errorMessage = err instanceof Error ? err.message : 'Erro desconhecido'
    status = 'error'
  }

  const finishedAt = new Date().toISOString()

  // Registra na telemetria
  await admin.from('workflow_telemetry').insert({
    instance_id: id,
    workflow_id: mainWorkflowId,
    execution_id: (executionResult?.executionId as string) ?? null,
    status,
    started_at: startedAt,
    finished_at: finishedAt,
    error_message: errorMessage,
    phone: '5511999990000',
    email: null,
  })

  // Atualiza last_seen_at na instância
  if (status === 'success') {
    await admin
      .from('n8n_instances')
      .update({ last_seen_at: finishedAt })
      .eq('id', id)
  }

  return NextResponse.json({
    ok: status === 'success',
    status,
    executionId: (executionResult?.executionId as string) ?? null,
    errorMessage,
  })
}
