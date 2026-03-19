import { createBrowserClient as createBrowserClientSSR } from '@supabase/ssr'
import { createServerClient as createServerClientSSR } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

// -------------------------------------------------------------
// Cliente BROWSER — usar em Client Components ('use client')
// -------------------------------------------------------------
let browserClient: ReturnType<typeof createBrowserClientSSR> | null = null

export function createBrowserSupabaseClient() {
  if (!browserClient) {
    browserClient = createBrowserClientSSR(supabaseUrl, supabaseAnonKey)
  }
  return browserClient
}

// -------------------------------------------------------------
// Cliente SERVER — usar em Server Components e API Routes
// -------------------------------------------------------------
export async function createServerSupabaseClient() {
  const cookieStore = await cookies()

  return createServerClientSSR(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // Server Components não podem definir cookies — ignorar
        }
      },
    },
  })
}

// -------------------------------------------------------------
// Cliente ADMIN — usar apenas em API Routes (server-side)
// Usa service_role key, ignora RLS
// -------------------------------------------------------------
export function createAdminSupabaseClient() {
  if (!supabaseServiceKey) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY não está definida nas variáveis de ambiente'
    )
  }
  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// -------------------------------------------------------------
// Helpers de autenticação
// -------------------------------------------------------------

/** Obtém o usuário atual e seu role (metadata) — server-side */
export async function getCurrentUser() {
  try {
    const supabase = await createServerSupabaseClient()
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser()

    if (error || !user) return null

    const role =
      (user.user_metadata?.role as 'admin' | 'viewer') ?? 'viewer'

    return {
      id: user.id,
      email: user.email ?? '',
      role,
    }
  } catch {
    return null
  }
}

/** Verifica se o usuário atual tem role admin — server-side */
export async function requireAdmin(): Promise<boolean> {
  const user = await getCurrentUser()
  return user?.role === 'admin'
}
