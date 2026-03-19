import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

// -------------------------------------------------------------
// Tailwind + clsx — helper do shadcn/ui
// -------------------------------------------------------------

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// -------------------------------------------------------------
// Formatação de datas (PT-BR)
// -------------------------------------------------------------

/** Formata data ISO para "dd/MM/yyyy HH:mm" */
export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return '—'
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    return format(d, "dd/MM/yyyy HH:mm", { locale: ptBR })
  } catch {
    return String(date)
  }
}

/** Formata data ISO para "dd/MM/yyyy" */
export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return '—'
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    return format(d, "dd/MM/yyyy", { locale: ptBR })
  } catch {
    return String(date)
  }
}

/** "há 2 minutos", "há 3 dias" etc. */
export function formatRelative(date: string | Date | null | undefined): string {
  if (!date) return '—'
  try {
    const d = typeof date === 'string' ? parseISO(date) : date
    return formatDistanceToNow(d, { locale: ptBR, addSuffix: true })
  } catch {
    return '—'
  }
}

// -------------------------------------------------------------
// Formatação de durações
// -------------------------------------------------------------

/** Converte milissegundos para "2m 30s" ou "850ms" */
export function formatDuration(ms: number | null | undefined): string {
  if (ms == null) return '—'
  if (ms < 1000) return `${ms}ms`
  const seconds = Math.floor(ms / 1000)
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  if (minutes === 0) return `${seconds}s`
  return `${minutes}m ${remainingSeconds}s`
}

// -------------------------------------------------------------
// Formatação de percentual
// -------------------------------------------------------------

/** "12.5%" */
export function formatPercent(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`
}

// -------------------------------------------------------------
// Status de execução
// -------------------------------------------------------------

export const EXECUTION_STATUS_COLOR: Record<string, string> = {
  success: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  error: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
  running: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
  waiting: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  unknown: 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400',
}

export const EXECUTION_STATUS_LABEL: Record<string, string> = {
  success: 'Sucesso',
  error: 'Erro',
  running: 'Executando',
  waiting: 'Aguardando',
  unknown: 'Desconhecido',
}

export const CONTACT_STATUS_COLOR: Record<string, string> = {
  novo: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
  aguardando_email: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
  aluno: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
  nao_aluno: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400',
}

export const CONTACT_STATUS_LABEL: Record<string, string> = {
  novo: 'Novo',
  aguardando_email: 'Aguardando E-mail',
  aluno: 'Aluno',
  nao_aluno: 'Não Aluno',
}

export const PLATFORM_LABEL: Record<string, string> = {
  eduzz: 'Eduzz',
  stripe: 'Stripe',
  indefinido: 'Indefinido',
}

// -------------------------------------------------------------
// Truncar texto
// -------------------------------------------------------------

export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text
  return `${text.slice(0, maxLength)}...`
}

// -------------------------------------------------------------
// Sanitizar payload de telemetria (remove API keys, tokens, etc.)
// -------------------------------------------------------------

const SENSITIVE_PATTERNS = [
  /sk[-_](live|test)_[a-zA-Z0-9]{24,}/gi,  // Stripe keys
  /Bearer\s+[a-zA-Z0-9\-._~+/]+=*/gi,       // Bearer tokens
  /apikey["':\s]+["']?[a-zA-Z0-9\-._+/]{20,}["']?/gi,
  /authorization["':\s]+["']?[a-zA-Z0-9\-._+/=:\s]{20,}["']?/gi,
  /eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/gi, // JWT
]

export function sanitizePayload<T>(payload: T): T {
  if (typeof payload === 'string') {
    let sanitized = payload
    for (const pattern of SENSITIVE_PATTERNS) {
      sanitized = sanitized.replace(pattern, '[REDACTED]')
    }
    return sanitized as T
  }

  if (typeof payload === 'object' && payload !== null) {
    if (Array.isArray(payload)) {
      return payload.map(sanitizePayload) as T
    }

    const sensitiveKeys = new Set([
      'apikey', 'api_key', 'apiKey',
      'authorization', 'Authorization',
      'token', 'secret', 'password',
      'headers', 'x-n8n-api-key',
    ])

    const sanitized: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(payload as Record<string, unknown>)) {
      if (sensitiveKeys.has(key.toLowerCase()) || sensitiveKeys.has(key)) {
        sanitized[key] = '[REDACTED]'
      } else {
        sanitized[key] = sanitizePayload(value)
      }
    }
    return sanitized as T
  }

  return payload
}

// -------------------------------------------------------------
// Cálculo de percentual de taxa de erro
// -------------------------------------------------------------

export function calcErrorRate(total: number, failed: number): number {
  if (total === 0) return 0
  return Math.round((failed / total) * 1000) / 10
}
