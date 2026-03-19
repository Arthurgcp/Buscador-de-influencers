# Insta30.AI Dashboard — Guia de Setup

Dashboard de monitoramento e provisionamento do Clube Insta30.AI.
Stack: **Next.js 14 · TypeScript · Tailwind CSS · shadcn/ui · Supabase · n8n**

---

## Pré-requisitos

| Ferramenta | Versão mínima |
|------------|---------------|
| Node.js | 20.x LTS |
| npm | 10.x |
| Docker + Docker Compose | 24.x |
| Conta Supabase | — |
| Instância n8n | ≥ 1.0 com API pública habilitada |

---

## 1. Clone e instalação

```bash
# No diretório do projeto
npm install
```

---

## 2. Variáveis de ambiente

Copie o exemplo e preencha:

```bash
cp .env.example .env.local
```

| Variável | Descrição | Obrigatório |
|----------|-----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL do projeto Supabase | ✅ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Anon/public key do Supabase | ✅ |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (nunca expor no frontend) | ✅ |
| `ENCRYPTION_SECRET` | Chave AES-256 em base64 (32 bytes) | ✅ |
| `NEXT_PUBLIC_APP_URL` | URL pública do dashboard | ✅ |
| `NEXT_PUBLIC_POLLING_INTERVAL_MS` | Intervalo de polling do dashboard (padrão: 30000) | ❌ |
| `CONTACTS_PAGE_SIZE` | Itens por página na tela Contatos (padrão: 100) | ❌ |
| `TELEMETRY_SECRET` | Secret para autenticar chamadas do n8n ao /api/telemetry | ❌ |

### Gerando a ENCRYPTION_SECRET

```bash
# Gera 32 bytes em base64 — cole em ENCRYPTION_SECRET
openssl rand -base64 32
```

---

## 3. Banco de Dados Supabase

### 3.1 Tabelas existentes (não modificar)

O sistema lê as tabelas já existentes no seu projeto:
- **`contatos`** — leads/alunos (phone, email, status, plataforma, verified_at, updated_at)
- **`chat_memory`** — histórico de conversas (session_id, role, content, created_at)

### 3.2 Criar novas tabelas

Execute o SQL abaixo no **SQL Editor** do Supabase (ou via CLI):

```sql
-- Arquivo: supabase/migrations/001_create_dashboard_tables.sql
```

> O arquivo completo está em `supabase/migrations/001_create_dashboard_tables.sql`

### 3.3 Verificar schema existente

```sql
-- Verificar colunas da tabela contatos
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'contatos'
ORDER BY ordinal_position;

-- Verificar colunas da tabela chat_memory
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'chat_memory'
ORDER BY ordinal_position;
```

---

## 4. Configurar usuário administrador

No Supabase, o controle de acesso usa **user_metadata.role**.

Para promover um usuário a admin:

```sql
-- No SQL Editor do Supabase
UPDATE auth.users
SET raw_user_meta_data = raw_user_meta_data || '{"role": "admin"}'::jsonb
WHERE email = 'seu@email.com';
```

Roles disponíveis:
- **`admin`** — acesso completo (criar instâncias, provisionar, configurar)
- **`viewer`** — somente leitura (padrão para novos usuários)

---

## 5. Desenvolvimento local

```bash
npm run dev
```

Acesse: `http://localhost:3000`
O middleware redireciona automaticamente `/` → `/dashboard`.

---

## 6. Build de produção

```bash
npm run build
npm run start
```

---

## 7. Deploy com Docker (VPS Hostinger)

### 7.1 Preparar o servidor

```bash
# Instalar Docker + Docker Compose no servidor
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER
```

### 7.2 Enviar arquivos

```bash
# Do seu computador — copiar o projeto para o servidor
rsync -avz --exclude node_modules --exclude .next \
  ./ user@seu-servidor:/opt/insta30-dashboard/
```

### 7.3 Configurar variáveis no servidor

```bash
cd /opt/insta30-dashboard
cp .env.example .env
nano .env   # preencher todas as variáveis obrigatórias
```

### 7.4 Subir o container

```bash
docker-compose up -d --build
```

### 7.5 Verificar health

```bash
curl http://localhost:3000/api/health
# Esperado: {"status":"ok","timestamp":"..."}
```

### 7.6 Nginx (proxy reverso — opcional)

```nginx
server {
    listen 80;
    server_name dashboard.seudominio.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 8. Configurar telemetria no n8n

Adicione um nó **HTTP Request** no final de cada branch do `workflow_main` para enviar dados ao dashboard:

| Campo | Valor |
|-------|-------|
| Method | POST |
| URL | `https://seu-dashboard.com/api/telemetry` |
| Header | `x-telemetry-secret: SEU_TELEMETRY_SECRET` |
| Body (JSON) | Ver abaixo |

```json
{
  "execution_id": "={{ $execution.id }}",
  "instance_id": "UUID_DA_INSTANCIA_NO_DASHBOARD",
  "workflow_id": "Y7PecOcRUT4TteO9",
  "status": "success",
  "phone": "={{ $json.phone }}",
  "email": "={{ $json.email }}",
  "resultado_verificacao": "={{ $json.verificado }}",
  "verification_platform": "={{ $json.plataforma }}"
}
```

---

## 9. Provisionamento de instâncias n8n

O dashboard inclui um sistema de provisionamento automático em **6 etapas**:

1. **Validar conexão** — testa a API Key e URL do n8n
2. **Importar workflows** — faz upload de `workflow_main.json` e `workflow_verificar_aluno.json`
3. **Criar credenciais** — cria Supabase REST, Evolution API, Eduzz API, Stripe API
4. **Configurar variáveis** — substitui os placeholders nos JSONs pelos valores reais
5. **Ativar workflows** — ativa os dois workflows no n8n
6. **Teste de fumaça** — executa um run de teste e registra o resultado

Para usar:
1. Vá para `/instancias`
2. Clique em **Nova Instância** e preencha nome, URL e API Key do n8n
3. Clique em **Provisionar** no card da instância
4. Preencha as 13 variáveis da instância
5. Clique em **Iniciar Provisionamento** e acompanhe o progresso em tempo real

### Variáveis de provisionamento

| Variável | Descrição |
|----------|-----------|
| `SUPABASE_PROJECT_ID` | ID do projeto (ex: `abcdefghijklmnop`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key do Supabase |
| `EVOLUTION_HOST` | URL do Evolution API (ex: `http://192.168.1.100:8080`) |
| `EVOLUTION_INSTANCE_NAME` | Nome da instância WhatsApp |
| `EVOLUTION_API_KEY` | API Key do Evolution |
| `EDUZZ_API_KEY` | Token da API Eduzz |
| `EDUZZ_PRODUCT_ID` | ID do produto na Eduzz (plano anual) |
| `STRIPE_SECRET_KEY` | Chave secreta Stripe (`sk_live_...`) |
| `STRIPE_PRODUCT_ID` | ID do produto no Stripe (`prod_xxx`) |
| `STRIPE_PRICE_ID` | ID do preço no Stripe (`price_xxx`) |
| `CHECKOUT_URL_STRIPE` | Link de checkout Stripe (mensal) |
| `CHECKOUT_URL_EDUZZ` | Link de checkout Eduzz (anual) |
| `VECTOR_SEARCH_TABLE` | Tabela do Supabase Vector Search (padrão: `documents`) |
| `DASHBOARD_URL` | URL pública do dashboard (sem barra final). Deve ser definida também como variável de ambiente no n8n (`$env.DASHBOARD_URL`). |

---

## 10. Estrutura do projeto

```
.
├── app/
│   ├── (dashboard)/          # Rotas protegidas
│   │   ├── layout.tsx        # Layout com Sidebar + Header
│   │   ├── dashboard/        # /dashboard — métricas em tempo real
│   │   ├── execucoes/        # /execucoes — histórico de execuções
│   │   ├── contatos/         # /contatos — leads e alunos (read-only)
│   │   └── instancias/       # /instancias — gerenciamento de instâncias n8n
│   ├── api/                  # API Routes (Next.js)
│   │   ├── health/           # GET /api/health
│   │   ├── telemetry/        # POST /api/telemetry (público, chamado pelo n8n)
│   │   ├── dashboard/        # GET /api/dashboard/metrics
│   │   ├── execucoes/        # GET /api/execucoes, GET /api/execucoes/[id]
│   │   ├── contacts/         # GET /api/contacts, GET /api/contacts/[phone]/chat-history
│   │   ├── instances/        # CRUD de instâncias + provision endpoints
│   │   └── n8n/              # Proxy para a API do n8n
│   ├── auth/                 # Páginas de autenticação
│   │   ├── login/page.tsx
│   │   └── callback/route.ts
│   ├── layout.tsx            # Root layout (Inter font, Toaster)
│   └── globals.css           # Variáveis CSS do shadcn/ui
├── components/
│   ├── ui/                   # shadcn/ui (button, card, badge, etc.)
│   ├── layout/               # Sidebar, Header
│   ├── dashboard/            # StatsCard, WorkflowNodeMap, charts…
│   ├── execucoes/            # ExecutionTable, ExecutionDetail…
│   ├── contatos/             # ContactsTable, ChatHistoryModal
│   └── instancias/           # InstanceCard, ProvisionDialog…
├── lib/
│   ├── supabase.ts           # 3 clientes: browser, server, admin
│   ├── n8n.ts                # N8nClient + applyInstanceVariables()
│   ├── crypto.ts             # AES-256-GCM encrypt/decrypt
│   ├── manifest.ts           # Leitura de arquivos da pasta manifests/
│   └── utils.ts              # cn(), formatDate(), sanitizePayload()…
├── manifests/
│   ├── manifest.json         # Spec de provisionamento
│   ├── workflow_main.json    # Workflow principal (41 nós)
│   └── workflow_verificar_aluno.json
├── supabase/
│   └── migrations/           # SQL para criar as novas tabelas
├── types/index.ts            # Todos os tipos TypeScript
├── middleware.ts             # Proteção de rotas + Supabase SSR
├── Dockerfile                # Build multi-stage para produção
├── docker-compose.yml        # Orquestração Docker
└── .env.example              # Template de variáveis de ambiente
```

---

## 11. Scripts npm

| Comando | Descrição |
|---------|-----------|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Servidor de produção |
| `npm run lint` | Verificar erros de linting |

---

## 12. Segurança

- **API Keys n8n** são criptografadas com AES-256-GCM antes de salvar no Supabase
- **Service Role Key** do Supabase nunca é exposta ao frontend
- **Payloads de telemetria** são sanitizados (remove tokens, JWTs, chaves Stripe)
- **Middleware** protege todas as rotas exceto `/auth/*` e `/api/telemetry`
- **RLS** ativado nas tabelas `n8n_instances` e `workflow_telemetry`
- **Headers de segurança** configurados no `next.config.ts`

---

## Suporte

Dúvidas? Verifique:
1. Variáveis de ambiente preenchidas corretamente
2. Migration SQL executada no Supabase
3. `npm run build` sem erros antes do deploy Docker
4. Health check em `GET /api/health` respondendo 200
