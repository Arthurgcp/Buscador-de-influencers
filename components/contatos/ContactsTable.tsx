'use client'

import React, { useState } from 'react'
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
import { Badge } from '@/components/ui/badge'
import { ChatHistoryModal } from './ChatHistoryModal'
import {
  formatDateTime,
  CONTACT_STATUS_COLOR,
  CONTACT_STATUS_LABEL,
  PLATFORM_LABEL,
} from '@/lib/utils'
import { MessageSquare, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Contato } from '@/types'

interface ContactsTableProps {
  rows: Contato[]
  total: number
  page: number
  pageSize: number
  loading?: boolean
  onPageChange: (page: number) => void
}

export function ContactsTable({
  rows,
  total,
  page,
  pageSize,
  loading = false,
  onPageChange,
}: ContactsTableProps) {
  const [chatPhone, setChatPhone] = useState<string | null>(null)
  const totalPages = Math.ceil(total / pageSize) || 1

  return (
    <>
      <div className="space-y-3">
        <div className="rounded-lg border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Telefone</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead className="w-[130px]">Status</TableHead>
                <TableHead className="w-[100px]">Plataforma</TableHead>
                <TableHead className="w-[150px]">Verificado em</TableHead>
                <TableHead className="w-[150px]">Atualizado em</TableHead>
                <TableHead className="w-[60px]">Chat</TableHead>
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
                        Nenhum contato encontrado
                      </TableCell>
                    </TableRow>
                  )
                : rows.map((row) => (
                    <TableRow key={row.phone} className="group">
                      <TableCell className="font-mono text-xs">{row.phone}</TableCell>
                      <TableCell className="text-xs max-w-[200px] truncate">
                        {row.email ?? '—'}
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                            CONTACT_STATUS_COLOR[row.status] ?? ''
                          }`}
                        >
                          {CONTACT_STATUS_LABEL[row.status] ?? row.status}
                        </span>
                      </TableCell>
                      <TableCell>
                        {row.plataforma ? (
                          <Badge variant="outline" className="text-xs">
                            {PLATFORM_LABEL[row.plataforma as string] ?? row.plataforma}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTime(row.verified_at as string)}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {formatDateTime(row.updated_at as string)}
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => setChatPhone(row.phone)}
                          title="Ver histórico de chat"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {total > 0
              ? `${((page - 1) * pageSize + 1).toLocaleString('pt-BR')}–${Math.min(
                  page * pageSize,
                  total
                ).toLocaleString('pt-BR')} de ${total.toLocaleString('pt-BR')}`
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

      <ChatHistoryModal
        phone={chatPhone}
        open={chatPhone !== null}
        onClose={() => setChatPhone(null)}
      />
    </>
  )
}
