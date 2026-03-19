import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'
import type { DashboardMetrics } from '@/types'

export const runtime = 'nodejs'

// Nós reais do workflow_main — 41 nós
const WORKFLOW_NODES = [
  { nodeId: 'webhook_evolution', nodeName: 'Webhook Evolution', nodeType: 'n8n-nodes-base.webhook' },
  { nodeId: 'set_phone', nodeName: 'Set Phone', nodeType: 'n8n-nodes-base.set' },
  { nodeId: 'buscar_contato', nodeName: 'Buscar Contato Supabase', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'contato_existe', nodeName: 'Contato Existe?', nodeType: 'n8n-nodes-base.if' },
  { nodeId: 'criar_contato', nodeName: 'Criar Contato', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'status_check', nodeName: 'Status?', nodeType: 'n8n-nodes-base.switch' },
  { nodeId: 'agente_suporte', nodeName: 'Agente Suporte', nodeType: '@n8n/n8n-nodes-langchain.agent' },
  { nodeId: 'agente_vendas', nodeName: 'Agente Vendas', nodeType: '@n8n/n8n-nodes-langchain.agent' },
  { nodeId: 'openai_suporte', nodeName: 'OpenAI Suporte', nodeType: '@n8n/n8n-nodes-langchain.lmOpenAi' },
  { nodeId: 'openai_vendas', nodeName: 'OpenAI Vendas', nodeType: '@n8n/n8n-nodes-langchain.lmOpenAi' },
  { nodeId: 'memory_suporte', nodeName: 'Memory Suporte', nodeType: '@n8n/n8n-nodes-langchain.memoryPostgresChat' },
  { nodeId: 'memory_vendas', nodeName: 'Memory Vendas', nodeType: '@n8n/n8n-nodes-langchain.memoryPostgresChat' },
  { nodeId: 'embeddings_suporte', nodeName: 'Embeddings Suporte', nodeType: '@n8n/n8n-nodes-langchain.embeddingsOpenAi' },
  { nodeId: 'vector_store', nodeName: 'Vector Store', nodeType: '@n8n/n8n-nodes-langchain.vectorStoreSupabase' },
  { nodeId: 'tool_verificar_aluno', nodeName: 'Tool Verificar Aluno', nodeType: '@n8n/n8n-nodes-langchain.toolWorkflow' },
  { nodeId: 'enviar_resposta_suporte', nodeName: 'Enviar Resposta Suporte', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'enviar_resposta_vendas', nodeName: 'Enviar Resposta Vendas', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'verificar_email', nodeName: 'Verificar Email', nodeType: 'n8n-nodes-base.if' },
  { nodeId: 'salvar_email', nodeName: 'Salvar Email no Contato', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'pedir_email', nodeName: 'Pedir Email De Novo', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'verificar_aluno_sub', nodeName: 'Verificar Aluno (Sub)', nodeType: 'n8n-nodes-base.executeWorkflow' },
  { nodeId: 'resultado_verificacao', nodeName: 'Resultado Verificação?', nodeType: 'n8n-nodes-base.if' },
  { nodeId: 'atualizar_aluno', nodeName: 'Atualizar Para Aluno', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'atualizar_nao_aluno', nodeName: 'Atualizar Para Não-Aluno', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'enviar_boas_vindas', nodeName: 'Enviar Boas-Vindas', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'msg_nao_encontrou', nodeName: 'Msg Não Encontrou', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 're_verificar_status', nodeName: 'Re-verificar Status?', nodeType: 'n8n-nodes-base.if' },
  { nodeId: 'buscar_contato_re', nodeName: 'Buscar Contato (Re-verif)', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'promover_aluno', nodeName: 'Promover Para Aluno', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'set_output', nodeName: 'Set Output', nodeType: 'n8n-nodes-base.set' },
  { nodeId: 'merge_branches', nodeName: 'Merge Branches', nodeType: 'n8n-nodes-base.merge' },
  { nodeId: 'filter_message', nodeName: 'Filter Message Type', nodeType: 'n8n-nodes-base.if' },
  { nodeId: 'extract_text', nodeName: 'Extract Text', nodeType: 'n8n-nodes-base.set' },
  { nodeId: 'no_op_ignore', nodeName: 'NoOp Ignore', nodeType: 'n8n-nodes-base.noOp' },
  { nodeId: 'rate_limit', nodeName: 'Rate Limit Check', nodeType: 'n8n-nodes-base.if' },
  { nodeId: 'set_session', nodeName: 'Set Session ID', nodeType: 'n8n-nodes-base.set' },
  { nodeId: 'log_execution', nodeName: 'Log Execution', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'consultar_eduzz', nodeName: 'Consultar Eduzz', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'verificar_eduzz', nodeName: 'Verificar Eduzz', nodeType: 'n8n-nodes-base.if' },
  { nodeId: 'consultar_stripe', nodeName: 'Consultar Stripe Customer', nodeType: 'n8n-nodes-base.httpRequest' },
  { nodeId: 'verificar_stripe', nodeName: 'Verificar Stripe Customer', nodeType: 'n8n-nodes-base.if' },
]

/**
 * GET /api/dashboard/metrics
 * Retorna métricas consolidadas das últimas 24h e 7 dias via Supabase.
 */
export async function GET(_request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const admin = createAdminSupabaseClient()

  const now = new Date()
  const since24h = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString()
  const since7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString()

  // Execuções 24h
  const [exec24hRes, exec7dRes, contactsRes, platformRes, reverifRes, errorNodesRes] =
    await Promise.all([
      admin
        .from('workflow_telemetry')
        .select('id, status', { count: 'exact' })
        .gte('started_at', since24h),
      admin
        .from('workflow_telemetry')
        .select('id, status', { count: 'exact' })
        .gte('started_at', since7d),
      admin
        .from('contatos')
        .select('status'),
      admin
        .from('contatos')
        .select('plataforma'),
      admin
        .from('workflow_telemetry')
        .select('id', { count: 'exact' })
        .eq('verification_result', true)
        .gte('started_at', since24h),
      admin
        .from('workflow_telemetry')
        .select('error_node')
        .gte('started_at', since24h)
        .not('error_node', 'is', null),
    ])

  // Contagem por status
  const contactsByStatus: Record<string, number> = {}
  for (const row of (contactsRes.data ?? [])) {
    const s = (row as { status: string }).status ?? 'desconhecido'
    contactsByStatus[s] = (contactsByStatus[s] ?? 0) + 1
  }

  // Distribuição de plataforma
  const platformDistribution: Record<string, number> = {}
  for (const row of (platformRes.data ?? [])) {
    const p = (row as { plataforma: string | null }).plataforma ?? 'indefinido'
    platformDistribution[p] = (platformDistribution[p] ?? 0) + 1
  }

  // Nós com erros nas últimas 24h
  const errorNodeCounts: Record<string, number> = {}
  for (const row of (errorNodesRes.data ?? [])) {
    const n = (row as { error_node: string | null }).error_node
    if (n) errorNodeCounts[n] = (errorNodeCounts[n] ?? 0) + 1
  }

  // Build workflowNodes
  const workflowNodes = WORKFLOW_NODES.map((node, idx) => ({
    ...node,
    position: idx,
    failures24h: errorNodeCounts[node.nodeName] ?? 0,
    isDisabled: false,
    hasErrors: (errorNodeCounts[node.nodeName] ?? 0) > 0,
    n8nUrl: null, // Preenchido no frontend quando instanceId disponível
  }))

  const exec24h = exec24hRes.data ?? []
  const exec7d = exec7dRes.data ?? []

  const metrics: DashboardMetrics = {
    executions24h: {
      total: exec24h.length,
      success: exec24h.filter((e) => (e as { status: string }).status === 'success').length,
      error: exec24h.filter((e) => (e as { status: string }).status === 'error').length,
    },
    executions7d: {
      total: exec7d.length,
      success: exec7d.filter((e) => (e as { status: string }).status === 'success').length,
      error: exec7d.filter((e) => (e as { status: string }).status === 'error').length,
    },
    contactsByStatus,
    platformDistribution,
    reverifications: reverifRes.count ?? 0,
    workflowNodes,
    lastUpdatedAt: now.toISOString(),
  }

  return NextResponse.json({ data: metrics })
}
