'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { InstanceCard } from '@/components/instancias/InstanceCard'
import { AddInstanceDialog } from '@/components/instancias/AddInstanceDialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, RefreshCw, Server } from 'lucide-react'
import type { N8nInstance } from '@/types'
import { createBrowserSupabaseClient } from '@/lib/supabase'

export default function InstanciasPage() {
  const [instances, setInstances] = useState<N8nInstance[]>([])
  const [loading, setLoading] = useState(true)
  const [addOpen, setAddOpen] = useState(false)
  const [userRole, setUserRole] = useState<string>('viewer')

  // Get user role
  useEffect(() => {
    const supabase = createBrowserSupabaseClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserRole(user.user_metadata?.role ?? 'viewer')
    })
  }, [])

  const fetchInstances = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/instances')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      setInstances(json.data ?? [])
    } catch {
      setInstances([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchInstances()
  }, [fetchInstances])

  const isAdmin = userRole === 'admin'

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Instâncias n8n</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Gerencie e provisione instâncias do Clube Insta30.AI
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchInstances}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
          {isAdmin && (
            <Button size="sm" onClick={() => setAddOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Nova Instância
            </Button>
          )}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-lg" />
          ))}
        </div>
      ) : instances.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground">
          <Server className="h-12 w-12 opacity-30" />
          <p className="text-sm">Nenhuma instância cadastrada</p>
          {isAdmin && (
            <Button size="sm" onClick={() => setAddOpen(true)} className="gap-2">
              <Plus className="h-4 w-4" />
              Adicionar primeira instância
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {instances.map((instance) => (
            <InstanceCard
              key={instance.id}
              instance={instance}
              userRole={userRole}
            />
          ))}
        </div>
      )}

      <AddInstanceDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={fetchInstances}
      />
    </div>
  )
}
