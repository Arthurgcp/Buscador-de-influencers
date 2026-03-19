import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'

export const runtime = 'nodejs'

const DEFAULT_PAGE_SIZE = 20

/**
 * GET /api/execucoes
 * Lista execuções paginadas da tabela workflow_telemetry com filtros.
 * Query params: page, pageSize, status, phone
 */
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const pageSize = Math.min(100, Number(searchParams.get('pageSize') ?? DEFAULT_PAGE_SIZE))
  const status = searchParams.get('status') ?? undefined
  const phone = searchParams.get('phone') ?? undefined

  const admin = createAdminSupabaseClient()
  let query = admin
    .from('workflow_telemetry')
    .select('*', { count: 'exact' })

  if (status) query = query.eq('status', status)
  if (phone) query = query.ilike('phone', `%${phone}%`)

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  const { data, error, count } = await query
    .order('started_at', { ascending: false })
    .range(from, to)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({
    data,
    total: count ?? 0,
    page,
    pageSize,
    hasMore: (count ?? 0) > to + 1,
  })
}
