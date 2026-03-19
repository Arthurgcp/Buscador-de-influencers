import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient, createAdminSupabaseClient } from '@/lib/supabase'

export const runtime = 'nodejs'

const PAGE_SIZE = Number(process.env.CONTACTS_PAGE_SIZE ?? 100)

/**
 * GET /api/contacts
 * Lista contatos paginados com filtros opcionais.
 * Query params: page, status, search (phone/email)
 */
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(request.url)
  const page = Math.max(1, Number(searchParams.get('page') ?? 1))
  const status = searchParams.get('status') ?? undefined
  const search = searchParams.get('search') ?? undefined

  const admin = createAdminSupabaseClient()
  let query = admin.from('contatos').select('*', { count: 'exact' })

  if (status) query = query.eq('status', status)
  if (search) {
    // ilike em phone OU email
    query = query.or(`phone.ilike.%${search}%,email.ilike.%${search}%`)
  }

  const from = (page - 1) * PAGE_SIZE
  const to = from + PAGE_SIZE - 1

  const { data, error, count } = await query
    .order('updated_at', { ascending: false })
    .range(from, to)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({
    data,
    total: count ?? 0,
    page,
    pageSize: PAGE_SIZE,
    hasMore: (count ?? 0) > to + 1,
  })
}
