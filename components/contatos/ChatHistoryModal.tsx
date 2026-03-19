'use client'

import React, { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { formatDateTime } from '@/lib/utils'
import type { ChatMemory } from '@/types'

interface ChatHistoryModalProps {
  phone: string | null
  open: boolean
  onClose: () => void
}

export function ChatHistoryModal({ phone, open, onClose }: ChatHistoryModalProps) {
  const [messages, setMessages] = useState<ChatMemory[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !phone) return

    async function load() {
      setLoading(true)
      setError(null)
      try {
        const encoded = encodeURIComponent(phone!)
        const res = await fetch(`/api/contacts/${encoded}/chat-history`)
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = await res.json()
        setMessages(json.data ?? [])
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar histórico')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [open, phone])

  function handleClose() {
    setMessages([])
    setError(null)
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base">
            Histórico de Chat
            {phone && (
              <span className="ml-2 text-sm font-normal text-muted-foreground font-mono">
                {phone}
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[420px] pr-3">
          {loading && (
            <div className="space-y-3 py-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className={`flex ${i % 2 === 0 ? 'justify-start' : 'justify-end'}`}>
                  <Skeleton className="h-10 w-48 rounded-xl" />
                </div>
              ))}
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive text-center py-8">{error}</p>
          )}

          {!loading && !error && messages.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-8">
              Nenhuma mensagem encontrada
            </p>
          )}

          {!loading && messages.length > 0 && (
            <div className="space-y-3 py-2">
              {messages.map((msg, idx) => {
                const role = (msg.role as string) ?? 'unknown'
                const isHuman = role === 'human' || role === 'user'
                const content = (msg.content as string) ?? ''
                const createdAt = msg.created_at as string | undefined

                return (
                  <div
                    key={(msg.session_id as string) + idx}
                    className={`flex flex-col gap-1 ${isHuman ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="text-[10px] px-1.5 py-0"
                      >
                        {isHuman ? 'Usuário' : 'IA'}
                      </Badge>
                      {createdAt && (
                        <span className="text-[10px] text-muted-foreground">
                          {formatDateTime(createdAt)}
                        </span>
                      )}
                    </div>
                    <div
                      className={`max-w-[85%] rounded-xl px-3 py-2 text-sm whitespace-pre-wrap ${
                        isHuman
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground'
                      }`}
                    >
                      {content || <em className="opacity-50">mensagem vazia</em>}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </ScrollArea>
      </DialogContent>
    </Dialog>
  )
}
