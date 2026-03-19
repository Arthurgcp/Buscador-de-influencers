'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Input } from '@/components/ui/input'
import { ExternalLink, AlertCircle, CheckCircle2, Search } from 'lucide-react'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import type { WorkflowNodeStatus } from '@/types'

interface WorkflowNodeMapProps {
  nodes?: WorkflowNodeStatus[]
  instanceBaseUrl?: string
  mainWorkflowId?: string
  loading?: boolean
}

function nodeTypeLabel(type: string): string {
  if (type.includes('webhook')) return 'Webhook'
  if (type.includes('httpRequest')) return 'HTTP'
  if (type.includes('if')) return 'If'
  if (type.includes('switch')) return 'Switch'
  if (type.includes('set')) return 'Set'
  if (type.includes('agent')) return 'Agente'
  if (type.includes('lmOpenAi')) return 'OpenAI'
  if (type.includes('memory')) return 'Memory'
  if (type.includes('embeddings')) return 'Embeddings'
  if (type.includes('vectorStore')) return 'Vector'
  if (type.includes('toolWorkflow')) return 'Tool'
  if (type.includes('executeWorkflow')) return 'Sub-WF'
  if (type.includes('merge')) return 'Merge'
  if (type.includes('noOp')) return 'NoOp'
  return 'Node'
}

export function WorkflowNodeMap({
  nodes,
  instanceBaseUrl,
  mainWorkflowId,
  loading = false,
}: WorkflowNodeMapProps) {
  const [search, setSearch] = useState('')

  if (loading || !nodes) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 20 }).map((_, i) => (
              <Skeleton key={i} className="h-16 w-full rounded-lg" />
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  const filtered = nodes.filter((n) =>
    search === '' ||
    n.nodeName.toLowerCase().includes(search.toLowerCase()) ||
    n.nodeType.toLowerCase().includes(search.toLowerCase())
  )

  const errorCount = nodes.filter((n) => n.hasErrors).length

  function buildN8nUrl(nodeId: string) {
    if (!instanceBaseUrl || !mainWorkflowId) return null
    return `${instanceBaseUrl}/workflow/${mainWorkflowId}?nodeId=${nodeId}`
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <CardTitle className="text-sm font-medium">
              Mapa de Nós do Workflow Principal
            </CardTitle>
            <p className="text-xs text-muted-foreground mt-0.5">
              {nodes.length} nós · {errorCount > 0 ? (
                <span className="text-red-600 dark:text-red-400">{errorCount} com erros (24h)</span>
              ) : (
                <span className="text-green-600 dark:text-green-400">todos saudáveis</span>
              )}
            </p>
          </div>
          <div className="relative w-48">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Buscar nó…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 h-8 text-xs"
            />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <TooltipProvider delayDuration={200}>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filtered.map((node) => {
              const n8nUrl = buildN8nUrl(node.nodeId)
              return (
                <Tooltip key={node.nodeId}>
                  <TooltipTrigger asChild>
                    <div
                      className={`relative flex flex-col gap-1 rounded-lg border p-2.5 text-xs transition-colors ${
                        node.hasErrors
                          ? 'border-red-300 bg-red-50 dark:border-red-800 dark:bg-red-950/30'
                          : node.isDisabled
                          ? 'border-dashed border-muted-foreground/30 bg-muted/30 opacity-60'
                          : 'border-border bg-card hover:bg-muted/40'
                      }`}
                    >
                      {/* Status icon */}
                      <div className="absolute right-1.5 top-1.5">
                        {node.hasErrors ? (
                          <AlertCircle className="h-3 w-3 text-red-500" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3 text-green-500" />
                        )}
                      </div>

                      {/* Type badge */}
                      <Badge variant="outline" className="w-fit text-[10px] px-1 py-0">
                        {nodeTypeLabel(node.nodeType)}
                      </Badge>

                      {/* Node name */}
                      <span className="font-medium leading-tight pr-4 line-clamp-2">
                        {node.nodeName}
                      </span>

                      {/* Error count + link */}
                      <div className="flex items-center justify-between mt-auto">
                        {node.failures24h > 0 && (
                          <span className="text-red-600 dark:text-red-400">
                            {node.failures24h}× erro
                          </span>
                        )}
                        {n8nUrl && (
                          <a
                            href={n8nUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto text-muted-foreground hover:text-foreground"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="text-xs">
                    <p className="font-semibold">{node.nodeName}</p>
                    <p className="text-muted-foreground">{node.nodeType}</p>
                    {node.failures24h > 0 && (
                      <p className="text-red-400">{node.failures24h} falha(s) nas últimas 24h</p>
                    )}
                  </TooltipContent>
                </Tooltip>
              )
            })}
          </div>
        </TooltipProvider>

        {filtered.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-6">
            Nenhum nó encontrado para &quot;{search}&quot;
          </p>
        )}
      </CardContent>
    </Card>
  )
}
