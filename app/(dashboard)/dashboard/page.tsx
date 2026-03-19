'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  Activity,
  Users,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Clock,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { StatsCard } from '@/components/dashboard/StatsCard'
import { ExecutionStats } from '@/components/dashboard/ExecutionStats'
import { ContactsStatusCards } from '@/components/dashboard/ContactsStatusCards'
import { PlatformChart } from '@/components/dashboard/PlatformChart'
import { WorkflowNodeMap } from '@/components/dashboard/WorkflowNodeMap'
import { ExecutionLineChart } from '@/components/dashboard/ExecutionLineChart'
import { formatRelative, calcErrorRate, formatPercent } from '@/lib/utils'
import type { DashboardMetrics } from '@/types'

const POLLING_INTERVAL = Number(process.env.NEXT_PUBLIC_POLLING_INTERVAL_MS ?? 30_000)

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await fetch('/api/dashboard/metrics')
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      setMetrics(json.data)
      setLastRefresh(new Date())
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar métricas')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchMetrics()
    intervalRef.current = setInterval(fetchMetrics, POLLING_INTERVAL)
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [fetchMetrics])

  function handleRefresh() {
    setLoading(true)
    fetchMetrics()
  }

  const exec24h = metrics?.executions24h
  const exec7d = metrics?.executions7d
  const totalContacts = metrics?.contactsByStatus
    ? Object.values(metrics.contactsByStatus).reduce((a, b) => a + b, 0)
    : 0

  const errorRate24h = exec24h
    ? calcErrorRate(exec24h.total, exec24h.error)
    : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Monitoramento em tempo real do Clube Insta30.AI
          </p>
        </div>
        <div className="flex items-center gap-3">
          {lastRefresh && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Atualizado {formatRelative(lastRefresh)}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Atualizar
          </Button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Erro ao carregar métricas: {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard
          title="Execuções (24h)"
          value={loading ? '—' : (exec24h?.total ?? 0).toLocaleString('pt-BR')}
          subtitle={`${exec24h?.success ?? 0} sucesso · ${exec24h?.error ?? 0} erro`}
          icon={<Activity className="h-4 w-4 text-blue-500" />}
          loading={loading}
          variant={errorRate24h > 10 ? 'error' : errorRate24h > 5 ? 'warning' : 'default'}
        />
        <StatsCard
          title="Taxa de Erro (24h)"
          value={loading ? '—' : formatPercent(errorRate24h)}
          subtitle="Meta: abaixo de 5%"
          icon={<XCircle className="h-4 w-4 text-red-500" />}
          loading={loading}
          variant={errorRate24h > 10 ? 'error' : errorRate24h > 5 ? 'warning' : 'success'}
        />
        <StatsCard
          title="Total Contatos"
          value={loading ? '—' : totalContacts.toLocaleString('pt-BR')}
          subtitle={`${metrics?.contactsByStatus?.aluno ?? 0} alunos verificados`}
          icon={<Users className="h-4 w-4 text-purple-500" />}
          loading={loading}
        />
        <StatsCard
          title="Re-verificações (24h)"
          value={loading ? '—' : (metrics?.reverifications ?? 0).toLocaleString('pt-BR')}
          subtitle="Contatos promovidos a aluno"
          icon={<CheckCircle2 className="h-4 w-4 text-green-500" />}
          loading={loading}
          variant="success"
        />
      </div>

      {/* Execution stats + Platform chart */}
      <div className="grid gap-4 lg:grid-cols-3">
        <ExecutionStats data={exec24h} period="24h" loading={loading} />
        <ExecutionStats data={exec7d} period="7d" loading={loading} />
        <PlatformChart data={metrics?.platformDistribution} loading={loading} />
      </div>

      {/* Contacts by status */}
      <div>
        <h2 className="text-sm font-semibold mb-3">Contatos por Status</h2>
        <ContactsStatusCards data={metrics?.contactsByStatus} loading={loading} />
      </div>

      {/* Executions line chart (placeholder data — dados reais viriam de endpoint dedicado) */}
      <ExecutionLineChart
        loading={loading}
        title="Execuções — últimas 24h"
        data={
          !loading && exec24h
            ? [
                { label: 'Total', success: exec24h.success, error: exec24h.error },
              ]
            : undefined
        }
      />

      {/* Workflow node map */}
      <WorkflowNodeMap
        nodes={metrics?.workflowNodes}
        loading={loading}
      />
    </div>
  )
}
