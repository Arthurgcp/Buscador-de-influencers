import { NextRequest, NextResponse } from 'next/server'
import { createAdminSupabaseClient } from '@/lib/supabase'
import { sanitizePayload } from '@/lib/utils'
import type { TelemetryPayload } from '@/types'

export const runtime = 'nodejs'

// Endpoint público — n8n chama diretamente, sem autenticação de usuário.
// Autenticação via header X-Telemetry-Secret (opcional, configurável via env).
export async function POST(request: NextRequest) {
  try {
    // Verificação opcional de secret
    const secret = process.env.TELEMETRY_SECRET
    if (secret) {
      const incomingSecret = request.headers.get('x-telemetry-secret')
      if (incomingSecret !== secret) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
      }
    }

    const raw: TelemetryPayload = await request.json()

    // Sanitiza payload — remove tokens, api keys, JWTs
    const payload = sanitizePayload(raw)

    const {
      execution_id,
      instance_id,
      workflow_id,
      status,
      node_errors,
      phone,
      email,
      resultado_verificacao,
      verification_platform,
    } = payload

    // Determina nó de erro se houver
    let errorNode: string | null = null
    let errorMessage: string | null = null

    if (node_errors && typeof node_errors === 'object') {
      const errors = node_errors as Record<string, unknown>
      const firstKey = Object.keys(errors)[0]
      if (firstKey) {
        errorNode = firstKey
        const errVal = errors[firstKey]
        errorMessage =
          typeof errVal === 'string'
            ? errVal
            : JSON.stringify(errVal).slice(0, 500)
      }
    }

    const supabase = createAdminSupabaseClient()

    const { error: dbError } = await supabase.from('workflow_telemetry').insert({
      instance_id: instance_id ?? null,
      workflow_id: workflow_id ?? null,
      execution_id: execution_id ?? null,
      status: status ?? 'unknown',
      started_at: new Date().toISOString(),
      finished_at: new Date().toISOString(),
      error_node: errorNode,
      error_message: errorMessage,
      phone: phone ?? null,
      email: email ?? null,
      verification_result: resultado_verificacao ?? null,
      verification_platform: verification_platform ?? null,
    })

    if (dbError) {
      console.error('[telemetry] DB insert error:', dbError.message)
      return NextResponse.json({ error: 'Failed to save telemetry' }, { status: 500 })
    }

    return NextResponse.json({ ok: true }, { status: 201 })
  } catch (err) {
    console.error('[telemetry] Unexpected error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
