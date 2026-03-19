'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { ExecutionTable } from '@/components/execucoes/ExecutionTable'
import { ExecutionStatusBadge } from '@/components/execucoes/ExecutionStatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { RefreshCw, Search, X } from 'lucide-react'
import type { WorkflowTelemetry } from '@/types'

const PAGE_SIZE = 20
const STATUS_OPTIONS = ['success', 'error', 'running', 'waiting', 'unknown'] as const

export default function ExecucoesPage() {
  const [rows, setRows] = useState<WorkflowTelemetry[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [phoneSearch, setPhoneSearch] = useState('')
  const [debouncedPhone, setDebouncedPhone] = useState('')

  // Debounce phone search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedPhone(phoneSearch), 400)
    return () => clearTimeout(t)
  }, [phoneSearch])

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: String(PAGE_SIZE),
      })
      if (statusFilter && statusFilter !== 'all') params.set('status', statusFilter)
      if (debouncedPhone) params.set('phone', debouncedPhone)

      const res = await fetch(`/api/execucoes?${params}`)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      setRows(json.data ?? [])
      setTotal(json.total ?? 0)
    } catch {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, debouncedPhone])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Reset page when filters change
  useEffect(() => {
    setPage(1)
  }, [statusFilter, debouncedPhone])

  function clearFilters() {
    setStatusFilter('all')
    setPhoneSearch('')
    setPage(1)
  }

  const hasFilters = statusFilter !== 'all' || debouncedPhone !== ''

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Execuções</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Histórico de execuções dos workflows n8n
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={fetchData}
          disabled={loading}
          className="gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Atualizar
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por telefone…"
            value={phoneSearch}
            onChange={(e) => setPhoneSearch(e.target.value)}
            className="pl-9 h-9 w-52"
          />
        </div>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-9 w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            {STATUS_OPTIONS.map((s) => (
              <SelectItem key={s} value={s}>
                <div className="flex items-center gap-2">
                  <ExecutionStatusBadge status={s} />
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="h-9 gap-1.5">
            <X className="h-3.5 w-3.5" />
            Limpar filtros
          </Button>
        )}

        <span className="ml-auto text-xs text-muted-foreground">
          {total.toLocaleString('pt-BR')} registros
        </span>
      </div>

      {/* Table */}
      <ExecutionTable
        rows={rows}
        total={total}
        page={page}
        pageSize={PAGE_SIZE}
        loading={loading}
        onPageChange={setPage}
      />
    </div>
  )
}
