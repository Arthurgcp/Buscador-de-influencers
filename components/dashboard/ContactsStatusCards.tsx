'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { CONTACT_STATUS_COLOR, CONTACT_STATUS_LABEL } from '@/lib/utils'

interface ContactsStatusCardsProps {
  data?: Record<string, number>
  loading?: boolean
}

const STATUS_ORDER = ['novo', 'aguardando_email', 'aluno', 'nao_aluno'] as const

export function ContactsStatusCards({ data, loading = false }: ContactsStatusCardsProps) {
  if (loading || !data) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {STATUS_ORDER.map((s) => (
          <Card key={s}>
            <CardHeader className="pb-2">
              <Skeleton className="h-4 w-24" />
            </CardHeader>
            <CardContent>
              <Skeleton className="h-8 w-12" />
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  const total = Object.values(data).reduce((a, b) => a + b, 0)

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {STATUS_ORDER.map((status) => {
        const count = data[status] ?? 0
        const pct = total > 0 ? ((count / total) * 100).toFixed(0) : '0'

        return (
          <Card key={status}>
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-medium text-muted-foreground">
                {CONTACT_STATUS_LABEL[status] ?? status}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{count.toLocaleString('pt-BR')}</div>
              <div className="mt-1">
                <Badge
                  className={`text-xs ${CONTACT_STATUS_COLOR[status] ?? ''}`}
                  variant="outline"
                >
                  {pct}%
                </Badge>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
