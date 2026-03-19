'use client'

import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Loader2 } from 'lucide-react'

interface AddInstanceDialogProps {
  open: boolean
  onClose: () => void
  onCreated: () => void
}

export function AddInstanceDialog({ open, onClose, onCreated }: AddInstanceDialogProps) {
  const [form, setForm] = useState({ name: '', base_url: '', api_key: '' })
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  function validate() {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Nome é obrigatório'
    if (!form.base_url.trim()) {
      e.base_url = 'URL é obrigatória'
    } else {
      try { new URL(form.base_url) } catch {
        e.base_url = 'URL inválida (inclua http:// ou https://)'
      }
    }
    if (!form.api_key.trim()) e.api_key = 'API Key é obrigatória'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      const res = await fetch('/api/instances', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const json = await res.json()
      if (!res.ok) throw new Error(json.error ?? 'Erro ao criar instância')

      toast.success(`Instância "${form.name}" criada com sucesso!`)
      setForm({ name: '', base_url: '', api_key: '' })
      setErrors({})
      onCreated()
      onClose()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erro inesperado')
    } finally {
      setLoading(false)
    }
  }

  function handleClose() {
    if (loading) return
    setForm({ name: '', base_url: '', api_key: '' })
    setErrors({})
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nova Instância n8n</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label htmlFor="name">Nome</Label>
            <Input
              id="name"
              placeholder="ex: cliente-principal"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              disabled={loading}
            />
            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="base_url">URL da instância n8n</Label>
            <Input
              id="base_url"
              placeholder="https://n8n.seudominio.com"
              value={form.base_url}
              onChange={(e) => setForm((f) => ({ ...f, base_url: e.target.value }))}
              disabled={loading}
            />
            {errors.base_url && <p className="text-xs text-destructive">{errors.base_url}</p>}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="api_key">API Key do n8n</Label>
            <Input
              id="api_key"
              type="password"
              placeholder="n8n_api_..."
              value={form.api_key}
              onChange={(e) => setForm((f) => ({ ...f, api_key: e.target.value }))}
              disabled={loading}
              autoComplete="new-password"
            />
            {errors.api_key && <p className="text-xs text-destructive">{errors.api_key}</p>}
            <p className="text-xs text-muted-foreground">
              A chave é criptografada com AES-256-GCM antes de ser salva.
            </p>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleClose} disabled={loading}>
              Cancelar
            </Button>
            <Button type="submit" disabled={loading} className="gap-2">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              {loading ? 'Criando…' : 'Criar Instância'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
