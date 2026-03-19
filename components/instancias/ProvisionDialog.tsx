'use client'

import React, { useRef, useState } from 'react'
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
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { ProvisioningSteps, type ProvisionStep } from './ProvisioningSteps'
import { Loader2, Play, CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import type { InstanceVariables } from '@/types'

interface ProvisionDialogProps {
  instanceId: string
  instanceName: string
  open: boolean
  onClose: () => void
}

const STEP_DEFAULTS: ProvisionStep[] = [
  { step: 1, label: 'Validar conexão', status: 'pending' },
  { step: 2, label: 'Importar workflows', status: 'pending' },
  { step: 3, label: 'Criar credenciais', status: 'pending' },
  { step: 4, label: 'Configurar variáveis', status: 'pending' },
  { step: 5, label: 'Ativar workflows', status: 'pending' },
  { step: 6, label: 'Teste de fumaça', status: 'pending' },
]

type FormVars = Omit<InstanceVariables, 'SUPABASE_SERVICE_ROLE_KEY'> & {
  SUPABASE_SERVICE_ROLE_KEY: string
}

const FORM_FIELDS: { key: keyof InstanceVariables; label: string; placeholder: string; type?: string }[] = [
  { key: 'SUPABASE_PROJECT_ID', label: 'ID do Projeto Supabase', placeholder: 'abcdefghijklmnop' },
  { key: 'SUPABASE_SERVICE_ROLE_KEY', label: 'Service Role Key Supabase', placeholder: 'eyJ...', type: 'password' },
  { key: 'EVOLUTION_HOST', label: 'URL Evolution API', placeholder: 'http://192.168.1.100:8080' },
  { key: 'EVOLUTION_INSTANCE_NAME', label: 'Nome da Instância Evolution', placeholder: 'minha-instancia' },
  { key: 'EVOLUTION_API_KEY', label: 'API Key Evolution', placeholder: 'sua-api-key', type: 'password' },
  { key: 'EDUZZ_API_KEY', label: 'Token Eduzz', placeholder: 'sua-api-key-eduzz', type: 'password' },
  { key: 'EDUZZ_PRODUCT_ID', label: 'ID do Produto Eduzz', placeholder: '123456' },
  { key: 'STRIPE_SECRET_KEY', label: 'Chave Secreta Stripe', placeholder: 'sk_live_...', type: 'password' },
  { key: 'STRIPE_PRODUCT_ID', label: 'ID do Produto Stripe', placeholder: 'prod_xxx' },
  { key: 'STRIPE_PRICE_ID', label: 'ID do Preço Stripe', placeholder: 'price_xxx' },
  { key: 'CHECKOUT_URL_STRIPE', label: 'Link Checkout Stripe (mensal)', placeholder: 'https://buy.stripe.com/...' },
  { key: 'CHECKOUT_URL_EDUZZ', label: 'Link Checkout Eduzz (anual)', placeholder: 'https://eduzz.com/...' },
  { key: 'VECTOR_SEARCH_TABLE', label: 'Tabela Vector Search', placeholder: 'documents' },
  { key: 'DASHBOARD_URL', label: 'URL do Dashboard', placeholder: 'https://dashboard.seudominio.com' },
]

export function ProvisionDialog({
  instanceId,
  instanceName,
  open,
  onClose,
}: ProvisionDialogProps) {
  const [variables, setVariables] = useState<Partial<InstanceVariables>>({
    VECTOR_SEARCH_TABLE: 'documents',
  })
  const [steps, setSteps] = useState<ProvisionStep[]>(STEP_DEFAULTS)
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(false)
  const [stage, setStage] = useState<'form' | 'provisioning'>('form')
  const workflowIdsRef = useRef<{ mainWorkflowId?: string; verifyWorkflowId?: string }>({})

  function updateStep(update: Partial<ProvisionStep> & { step: number }) {
    setSteps((prev) =>
      prev.map((s) => (s.step === update.step ? { ...s, ...update } : s))
    )
  }

  async function runProvision() {
    setRunning(true)
    setDone(false)
    setStage('provisioning')
    setSteps(STEP_DEFAULTS.map((s) => ({ ...s, status: 'pending' })))

    // ── Steps 1–4: SSE install ──────────────────────────────────────────────
    try {
      const res = await fetch(`/api/instances/${instanceId}/provision/install`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variables }),
      })

      if (!res.body) throw new Error('Sem corpo de resposta')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done: streamDone, value } = await reader.read()
        if (streamDone) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const event = JSON.parse(line.slice(6))
            const { step, status, message, data } = event

            if (step === 0 && status === 'complete') {
              // Install complete
              workflowIdsRef.current = data ?? {}
              updateStep({ step: 1, status: 'success' })
              updateStep({ step: 2, status: 'success' })
              updateStep({ step: 3, status: 'success' })
              updateStep({ step: 4, status: 'success' })
            } else if (step === 0 && status === 'fatal') {
              throw new Error(message)
            } else if (step > 0) {
              updateStep({ step, status, message })
            }
          } catch {
            // ignore parse errors on individual lines
          }
        }
      }
    } catch (err) {
      toast.error(`Erro na instalação: ${err instanceof Error ? err.message : err}`)
      setRunning(false)
      return
    }

    // ── Step 5: Activate ────────────────────────────────────────────────────
    updateStep({ step: 5, status: 'running', message: 'Ativando workflows…' })
    try {
      const res = await fetch(`/api/instances/${instanceId}/provision/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflowIdsRef.current),
      })
      if (!res.ok) {
        const json = await res.json()
        throw new Error(json.error ?? 'Falha ao ativar')
      }
      updateStep({ step: 5, status: 'success', message: 'Workflows ativados.' })
    } catch (err) {
      updateStep({ step: 5, status: 'error', message: err instanceof Error ? err.message : String(err) })
      setRunning(false)
      return
    }

    // ── Step 6: Smoke test ──────────────────────────────────────────────────
    updateStep({ step: 6, status: 'running', message: 'Executando teste de fumaça…' })
    try {
      const res = await fetch(`/api/instances/${instanceId}/provision/smoke-test`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mainWorkflowId: workflowIdsRef.current.mainWorkflowId }),
      })
      const json = await res.json()
      if (json.ok) {
        updateStep({ step: 6, status: 'success', message: `Executado com sucesso (ID: ${json.executionId ?? 'n/a'})` })
      } else {
        updateStep({ step: 6, status: 'error', message: json.errorMessage ?? 'Smoke test falhou' })
      }
    } catch (err) {
      updateStep({ step: 6, status: 'error', message: err instanceof Error ? err.message : String(err) })
    }

    setRunning(false)
    setDone(true)
    toast.success('Provisionamento concluído!')
  }

  function handleClose() {
    if (running) return
    setSteps(STEP_DEFAULTS)
    setDone(false)
    setStage('form')
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>
            Provisionar: {instanceName}
          </DialogTitle>
        </DialogHeader>

        {stage === 'form' ? (
          <>
            <ScrollArea className="h-[400px] pr-3">
              <div className="space-y-4 py-1">
                {FORM_FIELDS.map(({ key, label, placeholder, type }) => (
                  <div key={key} className="space-y-1.5">
                    <Label htmlFor={key} className="text-xs">{label}</Label>
                    <Input
                      id={key}
                      type={type ?? 'text'}
                      placeholder={placeholder}
                      value={(variables[key] as string) ?? ''}
                      onChange={(e) =>
                        setVariables((v) => ({ ...v, [key]: e.target.value }))
                      }
                      className="h-8 text-xs"
                    />
                  </div>
                ))}
              </div>
            </ScrollArea>
            <DialogFooter>
              <Button variant="outline" onClick={handleClose}>Cancelar</Button>
              <Button
                onClick={runProvision}
                className="gap-2"
                disabled={running}
              >
                <Play className="h-4 w-4" />
                Iniciar Provisionamento
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <div className="py-2">
              <ProvisioningSteps steps={steps} />
            </div>
            <Separator />
            <DialogFooter>
              {done ? (
                <Button onClick={handleClose} className="gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  Concluído
                </Button>
              ) : (
                <Button disabled className="gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Provisionando…
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
