import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'

export const runtime = 'nodejs'

type Params = { params: Promise<{ phone: string }> }

/**
 * GET /api/contacts/[phone]/chat-history
 * Retorna o histórico de chat de um contato (tabela chat_memory).
 * O session_id no chat_memory é o phone do contato.
 */
export async function GET(_req: NextRequest, { params }: Params) {
  const { phone } = await params
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const decodedPhone = decodeURIComponent(phone)

  const admin = createAdminSupabaseClient()
  const { data, error } = await admin
    .from('chat_memory')
    .select('*')
    .eq('session_id', decodedPhone)
    .order('created_at', { ascending: true })
    .limit(200)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ data })
}
