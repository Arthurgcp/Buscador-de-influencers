'use client'

import React from 'react'
import Link from 'next/link'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { ExecutionStatusBadge } from './ExecutionStatusBadge'
import { formatDateTime, formatDuration } from '@/lib/utils'
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import type { WorkflowTelemetry } from '@/types'

interface ExecutionTableProps {
  rows: WorkflowTelemetry[]
  total: number
  page: number
  pageSize: number
  loading?: boolean
  onPageChange: (page: number) => void
  instanceBaseUrl?: string
}

export function ExecutionTable({
  rows,
  total,
  page,
  pageSize,
  loading = false,
  onPageChange,
  instanceBaseUrl,
}: ExecutionTableProps) {
  const totalPages = Math.ceil(total / pageSize) || 1

  return (
    <div className="space-y-3">
      <div className="rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[140px]">Início</TableHead>
              <TableHead className="w-[100px]">Status</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>E-mail</TableHead>
              <TableHead className="w-[90px]">Duração</TableHead>
              <TableHead>Nó com Erro</TableHead>
              <TableHead className="w-[60px]">n8n</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading
              ? Array.from({ length: 8 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 7 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-4 w-full" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              : rows.length === 0
              ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-10">
                      Nenhuma execução encontrada
                    </TableCell>
                  </TableRow>
                )
              : rows.map((row) => {
                  const n8nUrl =
                    instanceBaseUrl && row.execution_id
                      ? `${instanceBaseUrl}/execution/${row.execution_id}`
                      : null

                  return (
                    <TableRow key={row.id} className="group">
                      <TableCell className="font-mono text-xs">
                        {formatDateTime(row.started_at)}
                      </TableCell>
                      <TableCell>
                        <ExecutionStatusBadge status={row.status} />
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {row.phone ?? '—'}
                      </TableCell>
                      <TableCell className="text-xs max-w-[200px] truncate">
                        {row.email ?? '—'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDuration(row.duration_ms)}
                      </TableCell>
                      <TableCell>
                        {row.error_node ? (
                          <Link
                            href={`/execucoes/${row.id}`}
                            className="text-xs text-red-600 dark:text-red-400 hover:underline"
                          >
                            {row.error_node}
                          </Link>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {n8nUrl ? (
                          <a
                            href={n8nUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <ExternalLink className="h-3.5 w-3.5 text-muted-foreground hover:text-foreground" />
                          </a>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  )
                })}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {total > 0
            ? `${((page - 1) * pageSize + 1).toLocaleString('pt-BR')}–${Math.min(page * pageSize, total).toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')}`
            : '0 registros'}
        </span>
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1 || loading}
            className="h-8 w-8 p-0"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="px-2 text-xs">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages || loading}
            className="h-8 w-8 p-0"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
