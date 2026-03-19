import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'
import { decrypt } from '@/lib/crypto'
import { createN8nClient, applyInstanceVariables } from '@/lib/n8n'
import { readManifestWorkflow } from '@/lib/manifest'
import type { InstanceVariables } from '@/types'

export const runtime = 'nodejs'

type Params = { params: Promise<{ id: string }> }

/**
 * POST /api/instances/[id]/provision/install
 * Body: { variables: InstanceVariables }
 *
 * Executa steps 1-4 do provisionamento:
 * 1. Valida conexão
 * 2. Importa workflows (workflow_main + workflow_verificar_aluno)
 * 3. Cria credenciais no n8n
 * 4. Configura variáveis (substitui placeholders)
 *
 * Retorna Server-Sent Events com progresso.
 */
export async function POST(request: NextRequest, { params }: Params) {
  const { id } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const role = user.user_metadata?.role ?? 'viewer'
  if (role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const variables: InstanceVariables = body.variables

  if (!variables) {
    return NextResponse.json({ error: 'variables é obrigatório' }, { status: 400 })
  }

  const admin = createAdminSupabaseClient()
  const { data: instance, error } = await admin
    .from('n8n_instances')
    .select('id, name, base_url, api_key_encrypted')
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

  // Streaming via SSE
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      function send(step: number, status: string, message: string, data?: unknown) {
        const event = JSON.stringify({ step, status, message, data, ts: Date.now() })
        controller.enqueue(encoder.encode(`data: ${event}\n\n`))
      }

      try {
        // Step 1 — Validar conexão
        send(1, 'running', 'Validando conexão com n8n…')
        const connected = await n8n.testConnection()
        if (!connected) {
          send(1, 'error', 'Não foi possível conectar ao n8n. Verifique URL e API Key.')
          controller.close()
          return
        }
        send(1, 'success', 'Conexão validada.')

        // Step 2 — Importar workflows
        send(2, 'running', 'Importando workflow principal…')
        let mainJson = await readManifestWorkflow('workflow_main.json')
        mainJson = applyInstanceVariables(mainJson, variables)
        const mainResult = await n8n.importWorkflow(mainJson)
        send(2, 'running', `Workflow principal importado (ID: ${mainResult?.id}). Importando sub-workflow…`)

        let verifyJson = await readManifestWorkflow('workflow_verificar_aluno.json')
        verifyJson = applyInstanceVariables(verifyJson, variables)
        const verifyResult = await n8n.importWorkflow(verifyJson)
        send(2, 'success', `Sub-workflow importado (ID: ${verifyResult?.id}).`, {
          mainWorkflowId: mainResult?.id,
          verifyWorkflowId: verifyResult?.id,
        })

        // Step 3 — Criar credenciais
        send(3, 'running', 'Criando credenciais…')
        const credentials = buildCredentials(variables)
        const credResults: string[] = []

        for (const cred of credentials) {
          try {
            const result = await n8n.createCredential(cred)
            credResults.push(`${cred.name} (ID: ${result?.id})`)
          } catch (credErr) {
            const msg = credErr instanceof Error ? credErr.message : String(credErr)
            // Credencial duplicada é tolerável
            if (msg.includes('already exists') || msg.includes('duplicate')) {
              credResults.push(`${cred.name} (já existia)`)
            } else {
              send(3, 'error', `Erro ao criar credencial "${cred.name}": ${msg}`)
              controller.close()
              return
            }
          }
        }
        send(3, 'success', `${credResults.length} credenciais configuradas.`, { credResults })

        // Step 4 — Variáveis substituídas (já feito no step 2 via applyInstanceVariables)
        send(4, 'success', 'Variáveis aplicadas aos workflows.')

        send(0, 'complete', 'Instalação concluída. Prossiga para ativar os workflows.', {
          mainWorkflowId: mainResult?.id,
          verifyWorkflowId: verifyResult?.id,
        })
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Erro inesperado'
        send(0, 'fatal', `Erro durante instalação: ${msg}`)
      } finally {
        controller.close()
      }
    },
  })

  return new NextResponse(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  })
}

/** Monta array de credenciais baseado nas variáveis da instância */
function buildCredentials(v: InstanceVariables) {
  return [
    {
      name: 'Supabase REST',
      type: 'httpHeaderAuth',
      data: {
        name: 'apikey',
        value: v.SUPABASE_SERVICE_ROLE_KEY,
      },
    },
    {
      name: 'Evolution API',
      type: 'httpHeaderAuth',
      data: {
        name: 'apikey',
        value: v.EVOLUTION_API_KEY,
      },
    },
    {
      name: 'Eduzz API',
      type: 'httpHeaderAuth',
      data: {
        name: 'Token',
        value: v.EDUZZ_API_KEY,
      },
    },
    {
      name: 'Stripe API',
      type: 'httpHeaderAuth',
      data: {
        name: 'Authorization',
        value: `Bearer ${v.STRIPE_SECRET_KEY}`,
      },
    },
  ]
}
