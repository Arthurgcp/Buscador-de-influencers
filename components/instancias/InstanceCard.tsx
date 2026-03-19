'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ProvisionDialog } from './ProvisionDialog'
import { formatRelative } from '@/lib/utils'
import {
  Server,
  Wifi,
  WifiOff,
  Loader2,
  Wrench,
  ExternalLink,
  Clock,
} from 'lucide-react'
import { toast } from 'sonner'
import type { N8nInstance } from '@/types'

interface InstanceCardProps {
  instance: N8nInstance
  userRole: string
}

export function InstanceCard({ instance, userRole }: InstanceCardProps) {
  const [pinging, setPinging] = useState(false)
  const [pingResult, setPingResult] = useState<{ ok: boolean; latencyMs: number } | null>(null)
  const [provisionOpen, setProvisionOpen] = useState(false)
  const isAdmin = userRole === 'admin'

  async function handlePing() {
    setPinging(true)
    setPingResult(null)
    try {
      const res = await fetch(`/api/instances/${instance.id}/ping`, { method: 'POST' })
      const json = await res.json()
      setPingResult({ ok: json.ok, latencyMs: json.latencyMs ?? 0 })
      if (json.ok) {
        toast.success(`Ping OK — ${json.latencyMs}ms`)
      } else {
        toast.error(`Instância offline: ${json.error ?? 'sem resposta'}`)
      }
    } catch (err) {
      toast.error('Erro ao pingar instância')
      setPingResult({ ok: false, latencyMs: 0 })
    } finally {
      setPinging(false)
    }
  }

  const pingStatus =
    pingResult === null
      ? 'unknown'
      : pingResult.ok
      ? 'online'
      : 'offline'

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted">
                <Server className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="min-w-0">
                <CardTitle className="text-sm truncate">{instance.name}</CardTitle>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {instance.base_url}
                </p>
              </div>
            </div>

            {/* Ping status badge */}
            <div className="shrink-0">
              {pingStatus === 'online' && (
                <Badge variant="success" className="gap-1 text-xs">
                  <Wifi className="h-3 w-3" />
                  {pingResult!.latencyMs}ms
                </Badge>
              )}
              {pingStatus === 'offline' && (
                <Badge variant="destructive" className="gap-1 text-xs">
                  <WifiOff className="h-3 w-3" />
                  Offline
                </Badge>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-3">
          {/* Last seen */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Clock className="h-3.5 w-3.5" />
            {instance.last_seen_at
              ? `Visto ${formatRelative(instance.last_seen_at)}`
              : 'Nunca conectado'}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handlePing}
              disabled={pinging}
              className="gap-1.5 h-8 text-xs"
            >
              {pinging ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wifi className="h-3.5 w-3.5" />
              )}
              Ping
            </Button>

            <a
              href={instance.base_url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button variant="ghost" size="sm" className="gap-1.5 h-8 text-xs">
                <ExternalLink className="h-3.5 w-3.5" />
                Abrir
              </Button>
            </a>

            {isAdmin && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setProvisionOpen(true)}
                className="gap-1.5 h-8 text-xs ml-auto"
              >
                <Wrench className="h-3.5 w-3.5" />
                Provisionar
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {isAdmin && (
        <ProvisionDialog
          instanceId={instance.id}
          instanceName={instance.name}
          open={provisionOpen}
          onClose={() => setProvisionOpen(false)}
        />
      )}
    </>
  )
}
