'use client'

import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ExecutionStatusBadge } from './ExecutionStatusBadge'
import { formatDateTime, formatDuration, PLATFORM_LABEL } from '@/lib/utils'
import type { WorkflowTelemetry } from '@/types'
import { AlertCircle, Clock, Phone, Mail, CheckCircle2, ExternalLink } from 'lucide-react'

interface ExecutionDetailProps {
  execution: WorkflowTelemetry
  instanceBaseUrl?: string
}

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 py-2 border-b last:border-0">
      <span className="text-sm text-muted-foreground w-36 shrink-0">{label}</span>
      <span className="text-sm font-medium break-all">{value}</span>
    </div>
  )
}

export function ExecutionDetail({ execution, instanceBaseUrl }: ExecutionDetailProps) {
  const n8nUrl =
    instanceBaseUrl && execution.execution_id
      ? `${instanceBaseUrl}/execution/${execution.execution_id}`
      : null

  return (
    <div className="space-y-4">
      {/* Header card */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <CardTitle className="text-base">Detalhes da Execução</CardTitle>
            <div className="flex items-center gap-2">
              <ExecutionStatusBadge status={execution.status} />
              {n8nUrl && (
                <a
                  href={n8nUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Abrir no n8n
                </a>
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <DetailRow
            label="ID"
            value={
              <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                {execution.id}
              </code>
            }
          />
          {execution.execution_id && (
            <DetailRow
              label="ID Execução n8n"
              value={
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                  {execution.execution_id}
                </code>
              }
            />
          )}
          <DetailRow
            label="Início"
            value={
              <span className="flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                {formatDateTime(execution.started_at)}
              </span>
            }
          />
          <DetailRow
            label="Fim"
            value={execution.finished_at ? formatDateTime(execution.finished_at) : '—'}
          />
          <DetailRow
            label="Duração"
            value={formatDuration(execution.duration_ms)}
          />
        </CardContent>
      </Card>

      {/* Contact info */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm">Contato</CardTitle>
        </CardHeader>
        <CardContent>
          <DetailRow
            label="Telefone"
            value={
              execution.phone ? (
                <span className="flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  {execution.phone}
                </span>
              ) : '—'
            }
          />
          <DetailRow
            label="E-mail"
            value={
              execution.email ? (
                <span className="flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  {execution.email}
                </span>
              ) : '—'
            }
          />
          <DetailRow
            label="Verificação"
            value={
              execution.verification_result != null ? (
                <span className="flex items-center gap-1.5">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${execution.verification_result ? 'text-green-500' : 'text-red-500'}`}
                  />
                  {execution.verification_result ? 'Verificado' : 'Não verificado'}
                </span>
              ) : '—'
            }
          />
          <DetailRow
            label="Plataforma"
            value={
              execution.verification_platform
                ? PLATFORM_LABEL[execution.verification_platform] ?? execution.verification_platform
                : '—'
            }
          />
        </CardContent>
      </Card>

      {/* Error info */}
      {(execution.error_node || execution.error_message) && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm flex items-center gap-2 text-destructive">
              <AlertCircle className="h-4 w-4" />
              Erro
            </CardTitle>
          </CardHeader>
          <CardContent>
            {execution.error_node && (
              <DetailRow
                label="Nó"
                value={
                  <Badge variant="destructive" className="text-xs">
                    {execution.error_node}
                  </Badge>
                }
              />
            )}
            {execution.error_message && (
              <DetailRow
                label="Mensagem"
                value={
                  <pre className="text-xs bg-muted p-2 rounded overflow-x-auto whitespace-pre-wrap">
                    {execution.error_message}
                  </pre>
                }
              />
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
