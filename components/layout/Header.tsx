'use client'

import React from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { LogOut, User, ChevronRight, Moon, Sun, Monitor } from 'lucide-react'
import { createBrowserSupabaseClient } from '@/lib/supabase'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { toast } from 'sonner'

interface HeaderProps {
  userEmail?: string | null
  userRole?: string | null
}

/** Mapa de rota → label do breadcrumb */
const ROUTE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  execucoes: 'Execuções',
  contatos: 'Contatos',
  instancias: 'Instâncias',
}

function Breadcrumb() {
  const pathname = usePathname()
  // Extrai segmentos ignorando string vazia inicial
  const segments = pathname.split('/').filter(Boolean)

  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm">
      {segments.map((seg, idx) => {
        const label = ROUTE_LABELS[seg] ?? seg
        const isLast = idx === segments.length - 1
        return (
          <React.Fragment key={seg}>
            {idx > 0 && <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />}
            <span
              className={
                isLast
                  ? 'font-medium text-foreground'
                  : 'text-muted-foreground'
              }
            >
              {label}
            </span>
          </React.Fragment>
        )
      })}
    </nav>
  )
}

export function Header({ userEmail, userRole }: HeaderProps) {
  const router = useRouter()
  const supabase = createBrowserSupabaseClient()

  async function handleSignOut() {
    const { error } = await supabase.auth.signOut()
    if (error) {
      toast.error('Erro ao sair. Tente novamente.')
      return
    }
    router.push('/auth/login')
    router.refresh()
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b bg-background px-6">
      {/* Breadcrumb */}
      <Breadcrumb />

      {/* User menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10">
              <User className="h-4 w-4 text-primary" />
            </div>
            <span className="hidden max-w-[160px] truncate text-sm sm:inline-block">
              {userEmail ?? 'Usuário'}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none truncate">
                {userEmail ?? 'Usuário'}
              </p>
              <p className="text-xs leading-none text-muted-foreground capitalize">
                {userRole === 'admin' ? '🛡 Admin' : '👁 Viewer'}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="cursor-pointer text-destructive focus:text-destructive"
            onClick={handleSignOut}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sair
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
