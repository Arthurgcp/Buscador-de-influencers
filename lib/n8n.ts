import type {
  N8nWorkflow,
  N8nExecution,
  N8nExecutionDetails,
  N8nConnectionTest,
  N8nCredential,
  ExecutionStatus,
} from '@/types'

// -------------------------------------------------------------
// Tipos internos do cliente
// -------------------------------------------------------------

interface N8nClientOptions {
  baseUrl: string
  apiKey: string
  timeout?: number
}

interface GetExecutionsParams {
  workflowId?: string
  status?: ExecutionStatus
  limit?: number
  cursor?: string
  includeData?: boolean
}

interface CreateCredentialPayload {
  name: string
  type: string
  data: Record<string, string>
  nodesAccess?: Array<{ nodeType: string; date?: string }>
}

// -------------------------------------------------------------
// Classe principal
// -------------------------------------------------------------

export class N8nClient {
  private baseUrl: string
  private apiKey: string
  private timeout: number

  constructor(options: N8nClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '')
    this.apiKey = options.apiKey
    this.timeout = options.timeout ?? 10_000
  }

  /** Requisição genérica para a n8n API */
  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseUrl}/api/v1${path}`
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), this.timeout)

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'X-N8N-API-KEY': this.apiKey,
          ...options.headers,
        },
      })

      if (!response.ok) {
        let errorMessage = `HTTP ${response.status}`
        try {
          const body = await response.json() as { message?: string }
          errorMessage = body.message ?? errorMessage
        } catch {
          errorMessage = await response.text() || errorMessage
        }
        throw new Error(`n8n API: ${errorMessage}`)
      }

      // 204 No Content
      if (response.status === 204) {
        return {} as T
      }

      return response.json() as Promise<T>
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new Error(`n8n API timeout após ${this.timeout}ms`)
      }
      throw err
    } finally {
      clearTimeout(timeoutId)
    }
  }

  // -----------------------------------------------------------
  // CONEXÃO
  // -----------------------------------------------------------

  /** Testa a conectividade com a instância n8n */
  async testConnection(): Promise<N8nConnectionTest> {
    try {
      const data = await this.request<{
        version?: string
        versionInfo?: { n8n?: string }
      }>('/settings')

      return {
        connected: true,
        version: data?.versionInfo?.n8n ?? data?.version ?? null,
      }
    } catch (err) {
      return {
        connected: false,
        version: null,
        error: err instanceof Error ? err.message : 'Erro desconhecido',
      }
    }
  }

  // -----------------------------------------------------------
  // WORKFLOWS
  // -----------------------------------------------------------

  async getWorkflows(): Promise<N8nWorkflow[]> {
    const data = await this.request<{ data: N8nWorkflow[] }>('/workflows')
    return data.data ?? []
  }

  async getWorkflow(id: string): Promise<N8nWorkflow> {
    return this.request<N8nWorkflow>(`/workflows/${id}`)
  }

  /** Importa um workflow a partir de um objeto JSON */
  async importWorkflow(workflowJson: object): Promise<N8nWorkflow> {
    return this.request<N8nWorkflow>('/workflows', {
      method: 'POST',
      body: JSON.stringify(workflowJson),
    })
  }

  /** Atualiza um workflow existente */
  async updateWorkflow(id: string, workflowJson: object): Promise<N8nWorkflow> {
    return this.request<N8nWorkflow>(`/workflows/${id}`, {
      method: 'PUT',
      body: JSON.stringify(workflowJson),
    })
  }

  async activateWorkflow(id: string): Promise<N8nWorkflow> {
    return this.request<N8nWorkflow>(`/workflows/${id}/activate`, {
      method: 'POST',
    })
  }

  async deactivateWorkflow(id: string): Promise<N8nWorkflow> {
    return this.request<N8nWorkflow>(`/workflows/${id}/deactivate`, {
      method: 'POST',
    })
  }

  /** Executa um workflow manualmente (smoke test) */
  async runWorkflow(id: string, inputData?: object): Promise<{ executionId: string }> {
    return this.request<{ executionId: string }>(`/workflows/${id}/run`, {
      method: 'POST',
      body: JSON.stringify({ runData: inputData ?? {} }),
    })
  }

  // -----------------------------------------------------------
  // EXECUÇÕES
  // -----------------------------------------------------------

  async getExecutions(params: GetExecutionsParams = {}): Promise<{
    data: N8nExecution[]
    nextCursor: string | null
  }> {
    const qs = new URLSearchParams()
    if (params.workflowId) qs.set('workflowId', params.workflowId)
    if (params.status) qs.set('status', params.status)
    if (params.limit) qs.set('limit', String(params.limit))
    if (params.cursor) qs.set('cursor', params.cursor)
    if (params.includeData) qs.set('includeData', 'true')

    const path = `/executions${qs.toString() ? `?${qs.toString()}` : ''}`
    const data = await this.request<{
      data: N8nExecution[]
      nextCursor: string | null
    }>(path)

    return {
      data: data.data ?? [],
      nextCursor: data.nextCursor ?? null,
    }
  }

  async getExecution(id: string): Promise<N8nExecutionDetails> {
    return this.request<N8nExecutionDetails>(`/executions/${id}?includeData=true`)
  }

  async deleteExecution(id: string): Promise<void> {
    await this.request<void>(`/executions/${id}`, { method: 'DELETE' })
  }

  // -----------------------------------------------------------
  // CREDENCIAIS
  // -----------------------------------------------------------

  async getCredentials(): Promise<N8nCredential[]> {
    const data = await this.request<{ data: N8nCredential[] }>('/credentials')
    return data.data ?? []
  }

  async createCredential(payload: CreateCredentialPayload): Promise<N8nCredential> {
    return this.request<N8nCredential>('/credentials', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async deleteCredential(id: string): Promise<void> {
    await this.request<void>(`/credentials/${id}`, { method: 'DELETE' })
  }
}

// -------------------------------------------------------------
// Factory — instancia o cliente com chave já descriptografada
// -------------------------------------------------------------

export function createN8nClient(baseUrl: string, decryptedApiKey: string): N8nClient {
  return new N8nClient({ baseUrl, apiKey: decryptedApiKey })
}

// -------------------------------------------------------------
// Helper — extrai nós com erros de um detalhe de execução
// -------------------------------------------------------------

export function extractFailedNodes(
  execution: N8nExecutionDetails
): Array<{ name: string; message: string; duration?: number }> {
  const runData = execution.data?.resultData?.runData ?? {}
  const failed: Array<{ name: string; message: string; duration?: number }> = []

  for (const [nodeName, runs] of Object.entries(runData)) {
    for (const run of runs) {
      if (run.executionStatus === 'error' || run.error) {
        failed.push({
          name: nodeName,
          message: run.error?.message ?? 'Erro desconhecido',
          duration: run.executionTime,
        })
      }
    }
  }

  // Também verifica o erro de nível superior
  const topError = execution.data?.resultData?.error
  if (topError && failed.length === 0) {
    failed.push({
      name: topError.node?.name ?? 'Desconhecido',
      message: topError.message,
    })
  }

  return failed
}

// -------------------------------------------------------------
// Helper — substitui placeholders em JSON de workflow
// Os placeholders nos JSONs do Insta30 seguem o padrão:
//   SEU_PROJETO, SUA_SERVICE_ROLE_KEY, etc.
// -------------------------------------------------------------

export function applyInstanceVariables(
  workflowJson: object,
  variables: Record<string, string>
): object {
  let jsonString = JSON.stringify(workflowJson)

  const replacements: Record<string, string> = {
    'SEU_PROJETO': variables.SUPABASE_PROJECT_ID ?? '',
    'SUA_SERVICE_ROLE_KEY': variables.SUPABASE_SERVICE_ROLE_KEY ?? '',
    'SEU_EVOLUTION:PORTA': variables.EVOLUTION_HOST
      ? variables.EVOLUTION_HOST.replace(/^https?:\/\//, '')
      : '',
    'SUA_INSTANCIA': variables.EVOLUTION_INSTANCE_NAME ?? '',
    'SUA_APIKEY_EVOLUTION': variables.EVOLUTION_API_KEY ?? '',
    'SUA_API_KEY_EDUZZ': variables.EDUZZ_API_KEY ?? '',
    'SEU_PRODUCT_ID_EDUZZ': variables.EDUZZ_PRODUCT_ID ?? '',
    'sk_live_SUA_CHAVE_STRIPE': variables.STRIPE_SECRET_KEY ?? '',
    'SEU_PRODUCT_ID_STRIPE': variables.STRIPE_PRODUCT_ID ?? '',
    'SEU_PRICE_ID_STRIPE': variables.STRIPE_PRICE_ID ?? '',
    'SEU_LINK_CHECKOUT_STRIPE': variables.CHECKOUT_URL_STRIPE ?? '',
    'SEU_LINK_CHECKOUT_EDUZZ': variables.CHECKOUT_URL_EDUZZ ?? '',
  }

  for (const [placeholder, value] of Object.entries(replacements)) {
    // Substituição segura de strings na representação JSON
    jsonString = jsonString.split(placeholder).join(value)
  }

  // Substitui o tableName do Vector Search se configurado
  if (variables.VECTOR_SEARCH_TABLE && variables.VECTOR_SEARCH_TABLE !== 'documents') {
    jsonString = jsonString.split('"value": "documents"').join(
      `"value": "${variables.VECTOR_SEARCH_TABLE}"`
    )
  }

  return JSON.parse(jsonString) as object
}
