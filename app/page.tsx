import { redirect } from 'next/navigation'

/**
 * Rota raiz — redireciona para /dashboard.
 * O middleware já cuida da proteção de rota,
 * mas mantemos o redirect explícito por clareza.
 */
export default function RootPage() {
  redirect('/dashboard')
}
