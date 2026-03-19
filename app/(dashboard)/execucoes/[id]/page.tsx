'use client'

import React, { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ExecutionDetail } from '@/components/execucoes/ExecutionDetail'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ArrowLeft } from 'lucide-react'
import type { WorkflowTelemetry } from '@/types'

export default function ExecucaoDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [execution, setExecution] = useState<WorkflowTelemetry | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/execucoes/${id}`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()
        setExecution(json.data)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar execução')
      } finally {
        setLoading(false)
      }
    }
    if (id) load()
  }, [id])

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-2">
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>
        <h1 className="text-xl font-bold">Detalhe da Execução</h1>
      </div>

      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-40 w-full rounded-lg" />
          <Skeleton className="h-32 w-full rounded-lg" />
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {execution && !loading && (
        <ExecutionDetail execution={execution} />
      )}
    </div>
  )
}
