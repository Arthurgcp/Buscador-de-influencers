'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { formatPercent, calcErrorRate } from '@/lib/utils'

interface ExecutionStatsProps {
  data?: {
    total: number
    success: number
    error: number
  }
  period: '24h' | '7d'
  loading?: boolean
}

export function ExecutionStats({ data, period, loading = false }: ExecutionStatsProps) {
  if (loading || !data) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <Skeleton className="h-4 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-6 w-16 rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>
    )
  }

  const errorRate = calcErrorRate(data.total, data.error)
  const successRate = data.total > 0 ? ((data.success / data.total) * 100).toFixed(1) : '0.0'

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium">
          Execuções — últimas {period === '24h' ? '24 horas' : '7 dias'}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Total</span>
            <span className="font-semibold">{data.total.toLocaleString('pt-BR')}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Sucesso</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-green-600 dark:text-green-400">
                {data.success.toLocaleString('pt-BR')}
              </span>
              <Badge variant="success" className="text-xs">
                {successRate}%
              </Badge>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Erro</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-red-600 dark:text-red-400">
                {data.error.toLocaleString('pt-BR')}
              </span>
              <Badge
                variant={errorRate > 5 ? 'destructive' : errorRate > 0 ? 'warning' : 'secondary'}
                className="text-xs"
              >
                {formatPercent(errorRate)}
              </Badge>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        {data.total > 0 && (
          <div className="mt-4">
            <div className="flex h-2 overflow-hidden rounded-full bg-muted">
              <div
                className="bg-green-500 transition-all"
                style={{ width: `${successRate}%` }}
              />
              <div
                className="bg-red-500 transition-all"
                style={{ width: `${errorRate}%` }}
              />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
