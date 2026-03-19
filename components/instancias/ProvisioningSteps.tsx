'use client'

import React from 'react'
import { CheckCircle2, XCircle, Loader2, Circle, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ProvisionStepStatus } from '@/types'

export interface ProvisionStep {
  step: number
  label: string
  status: ProvisionStepStatus
  message?: string
  data?: unknown
}

interface ProvisioningStepsProps {
  steps: ProvisionStep[]
}

const STEP_LABELS: Record<number, string> = {
  1: 'Validar conexão',
  2: 'Importar workflows',
  3: 'Criar credenciais',
  4: 'Configurar variáveis',
  5: 'Ativar workflows',
  6: 'Teste de fumaça',
}

function StepIcon({ status }: { status: ProvisionStepStatus }) {
  switch (status) {
    case 'success':
      return <CheckCircle2 className="h-5 w-5 text-green-500" />
    case 'error':
      return <XCircle className="h-5 w-5 text-red-500" />
    case 'running':
      return <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
    case 'skipped':
      return <ChevronRight className="h-5 w-5 text-muted-foreground" />
    default:
      return <Circle className="h-5 w-5 text-muted-foreground/50" />
  }
}

export function ProvisioningSteps({ steps }: ProvisioningStepsProps) {
  return (
    <div className="space-y-3">
      {steps.map((step, idx) => (
        <div key={step.step} className="flex gap-3">
          {/* Icon + connector */}
          <div className="flex flex-col items-center">
            <StepIcon status={step.status} />
            {idx < steps.length - 1 && (
              <div
                className={cn(
                  'mt-1 w-0.5 flex-1 min-h-[16px]',
                  step.status === 'success' ? 'bg-green-200 dark:bg-green-900' : 'bg-border'
                )}
              />
            )}
          </div>

          {/* Content */}
          <div className="pb-3 flex-1 min-w-0">
            <p
              className={cn(
                'text-sm font-medium',
                step.status === 'pending' && 'text-muted-foreground',
                step.status === 'running' && 'text-blue-600 dark:text-blue-400',
                step.status === 'success' && 'text-foreground',
                step.status === 'error' && 'text-destructive',
                step.status === 'skipped' && 'text-muted-foreground line-through'
              )}
            >
              {STEP_LABELS[step.step] ?? step.label}
            </p>
            {step.message && (
              <p
                className={cn(
                  'text-xs mt-0.5 break-words',
                  step.status === 'error' ? 'text-destructive' : 'text-muted-foreground'
                )}
              >
                {step.message}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
