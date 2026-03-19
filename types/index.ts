// =============================================================
// TIPOS TYPESCRIPT — Insta30 Dashboard
// =============================================================

// -------------------------------------------------------------
// ENUMS E CONSTANTES
// -------------------------------------------------------------

export type ContactStatus = 'novo' | 'aguardando_email' | 'aluno' | 'nao_aluno'

export const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  novo: 'Novo',
  aguardando_email: 'Aguardando E-mail',
  aluno: 'Aluno',
  nao_aluno: 'Não Aluno',
}

export const CONTACT_STATUS_COLORS: Record<ContactStatus, string> = {
  novo: 'bg-gray-100 text-gray-800',
  aguardando_email: 'bg-yellow-100 text-yellow-800',
  aluno: 'bg-green-100 text-green-800',
  nao_aluno: 'bg-red-100 text-red-800',
}

export type VerificationPlatform = 'eduzz' | 'stripe' | 'indefinido'

export type ExecutionStatus = 'success' | 'error' | 'running' | 'waiting' | 'unknown'

export const EXECUTION_STATUS_LABELS: Record<ExecutionStatus, string> = {
  success: 'Sucesso',
  error: 'Erro',
  running: 'Executando',
  waiting: 'Aguardando',
  unknown: 'Desconhecido',
}

export type UserRole = 'admin' | 'viewer'

export type ProvisionStepStatus = 'pending' | 'running' | 'success' | 'error' | 'skipped'

// -------------------------------------------------------------
// TABELAS DO BANCO DE DADOS — NOVAS
// -------------------------------------------------------------

/** Instância n8n cadastrada no dashboard */
export interface N8nInstance {
  id: string
  name: string
  base_url: string
  api_key_encrypted: string
  created_at: string
  last_seen_at: string | null
}

/** Telemetria de execução de workflow */
export interface WorkflowTelemetry {
  id: string
  instance_id: string | null
  workflow_id: string | null
  execution_id: string | null
  status: string | null
  started_at: string | null
  finished_at: string | null
  duration_ms: number | null
  error_node: string | null
  error_message: string | null
  phone: string | null
  email: string | null
  verification_result: string | null
  verification_platform: string | null
}

// -------------------------------------------------------------
// TABELAS EXISTENTES NO SUPABASE — SOMENTE LEITURA
// Colunas conhecidas + [key: string]: unknown para colunas extras
// Para consultar o schema real: SELECT column_name, data_type
//   FROM information_schema.columns WHERE table_name = 'contatos'
// -------------------------------------------------------------

/** Tabela `contatos` — somente leitura */
export interface Contato {
  id?: string
  phone: string
  email: string | null
  status: ContactStatus
  plataforma: VerificationPlatform | null
  verified_at: string | null
  created_at?: string
  updated_at: string | null
  [key: string]: unknown
}

/** Tabela `chat_memory` — somente leitura */
export interface ChatMemory {
  id?: string
  session_id: string
  message?: unknown        // jsonb
  role?: string            // text (alguns setups usam role/content)
  content?: string         // text
  created_at?: string
  [key: string]: unknown
}

// -------------------------------------------------------------
// n8n API — TIPOS
// -------------------------------------------------------------

export interface N8nWorkflow {
  id: string
  name: string
  active: boolean
  createdAt: string
  updatedAt: string
  nodes: N8nNode[]
  connections?: Record<string, unknown>
  tags?: Array<{ id: string; name: string }>
  settings?: Record<string, unknown>
}

export interface N8nNode {
  id: string
  name: string
  type: string
  position: [number, number]
  typeVersion?: number
  disabled?: boolean
  parameters?: Record<string, unknown>
}

export interface N8nExecution {
  id: string
  workflowId: string
  status: ExecutionStatus
  startedAt: string
  stoppedAt: string | null
  finished: boolean
  mode: string
  workflowData?: {
    name: string
    id: string
  }
}

export interface N8nNodeRunData {
  startTime: number
  executionTime: number
  executionStatus: string
  error?: {
    message: string
    name: string
    stack?: string
  }
  data?: unknown
}

export interface N8nExecutionDetails extends N8nExecution {
  data?: {
    executionData?: {
      nodeExecutionStack?: unknown[]
      metadata?: Record<string, unknown>
    }
    resultData?: {
      runData?: Record<string, N8nNodeRunData[]>
      lastNodeExecuted?: string
      error?: {
        node?: { name: string; type: string }
        message: string
        stack?: string
      }
    }
  }
}

export interface N8nConnectionTest {
  connected: boolean
  version: string | null
  error?: string
}

export interface N8nCredential {
  id: string
  name: string
  type: string
  createdAt?: string
  updatedAt?: string
}

// -------------------------------------------------------------
// DASHBOARD — MÉTRICAS
// -------------------------------------------------------------

export interface ExecutionMetrics {
  total: number
  success: number
  failed: number
  running: number
  errorRate: number
  p95DurationMs: number | null
  avgDurationMs: number | null
}

export interface PlatformDistribution {
  eduzz: number
  stripe: number
  indefinido: number
  total: number
}

export interface ReverificationStats {
  /** Total histórico de nao_aluno → aluno */
  total: number
  /** Nas últimas 24h */
  period24h: number
  /** Nos últimos 7 dias */
  period7d: number
}

/** Métricas simples de execução usadas no dashboard */
export interface ExecutionPeriodMetrics {
  total: number
  success: number
  error: number
}

/** Status de um nó individual do workflow_main para o mapa visual */
export interface WorkflowNodeStatus {
  nodeId: string
  nodeName: string
  nodeType: string
  /** Índice de posição (0-based) ou coordenada [x,y] do n8n */
  position: number | [number, number]
  failures24h: number
  isDisabled: boolean
  hasErrors: boolean
  /** URL direta para o nó no painel n8n */
  n8nUrl: string | null
}

export interface DashboardMetrics {
  executions24h: ExecutionPeriodMetrics
  executions7d: ExecutionPeriodMetrics
  contactsByStatus: Record<string, number>
  platformDistribution: Record<string, number>
  reverifications: number
  workflowNodes: WorkflowNodeStatus[]
  lastUpdatedAt: string
}

// -------------------------------------------------------------
// GERENCIAMENTO DE INSTÂNCIAS
// -------------------------------------------------------------

/** Instância com status de conexão em tempo real */
export interface InstanceWithStatus extends N8nInstance {
  isOnline: boolean
  n8nVersion: string | null
  workflowsInstalled: number
  workflowIds: string[]
  lastPingAt: string | null
  pingError: string | null
}

/** Payload para criar nova instância */
export interface CreateInstancePayload {
  name: string
  base_url: string
  /** API key em texto claro — será criptografada antes de salvar */
  api_key: string
}

// -------------------------------------------------------------
// PROVISIONAMENTO
// -------------------------------------------------------------

export interface ProvisionStepResult {
  step: number
  key: string
  label: string
  status: ProvisionStepStatus
  message: string
  details?: string | null
  startedAt: string | null
  finishedAt: string | null
  durationMs: number | null
}

export interface ProvisioningResult {
  instanceId: string
  overallStatus: 'success' | 'partial' | 'failed'
  steps: ProvisionStepResult[]
  startedAt: string
  finishedAt: string | null
}

/** Variáveis preenchidas pelo usuário para configurar a instância */
export interface InstanceVariables {
  SUPABASE_PROJECT_ID: string
  SUPABASE_SERVICE_ROLE_KEY: string
  EVOLUTION_HOST: string
  EVOLUTION_INSTANCE_NAME: string
  EVOLUTION_API_KEY: string
  EDUZZ_API_KEY: string
  EDUZZ_PRODUCT_ID: string
  STRIPE_SECRET_KEY: string
  STRIPE_PRODUCT_ID: string
  STRIPE_PRICE_ID: string
  CHECKOUT_URL_STRIPE: string
  CHECKOUT_URL_EDUZZ: string
  VECTOR_SEARCH_TABLE: string
  DASHBOARD_URL: string
}

// -------------------------------------------------------------
// TELEMETRIA — PAYLOAD RECEBIDO DO n8n
// -------------------------------------------------------------

export interface TelemetryPayload {
  execution_id?: string
  instance_id?: string
  workflow_id?: string
  status?: string
  started_at?: string
  finished_at?: string
  duration_ms?: number
  node_errors?: Array<{ node: string; message: string }>
  error_node?: string
  error_message?: string
  phone?: string
  email?: string
  resultado_verificacao?: string
  verification_result?: string
  verification_platform?: string
  [key: string]: unknown
}

// -------------------------------------------------------------
// FILTROS E PAGINAÇÃO
// -------------------------------------------------------------

export interface ExecutionFilters {
  status?: ExecutionStatus | 'all'
  instanceId?: string
  period?: '1h' | '24h' | '7d' | '30d'
  hasVerification?: boolean
  page?: number
  pageSize?: number
}

export interface ContactFilters {
  status?: ContactStatus | 'all'
  platform?: VerificationPlatform | 'all'
  search?: string
  page?: number
  pageSize?: number
}

// -------------------------------------------------------------
// API RESPONSES
// -------------------------------------------------------------

export interface ApiResponse<T = unknown> {
  data: T | null
  error: string | null
  success: boolean
}

export interface PaginatedResponse<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
  hasMore: boolean
}

// -------------------------------------------------------------
// AUTENTICAÇÃO
// -------------------------------------------------------------

export interface UserProfile {
  id: string
  email: string
  role: UserRole
}
