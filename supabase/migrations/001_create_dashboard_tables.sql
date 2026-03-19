-- =============================================================
-- Migration: Tabelas do dashboard Insta30.AI
-- Execute no SQL Editor do Supabase ou via CLI
-- =============================================================

-- n8n_instances: instâncias n8n gerenciadas pelo dashboard
CREATE TABLE IF NOT EXISTS public.n8n_instances (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            TEXT NOT NULL UNIQUE,
  base_url        TEXT NOT NULL,
  api_key_encrypted TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at    TIMESTAMPTZ
);

ALTER TABLE public.n8n_instances ENABLE ROW LEVEL SECURITY;

-- Somente usuários autenticados leem; escrita via service_role (API routes)
CREATE POLICY "Authenticated can read n8n_instances"
  ON public.n8n_instances FOR SELECT
  TO authenticated
  USING (true);

-- workflow_telemetry: execuções recebidas via /api/telemetry
CREATE TABLE IF NOT EXISTS public.workflow_telemetry (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  instance_id           UUID REFERENCES public.n8n_instances(id) ON DELETE SET NULL,
  workflow_id           TEXT,
  execution_id          TEXT,
  status                TEXT NOT NULL DEFAULT 'unknown',
  started_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at           TIMESTAMPTZ,
  duration_ms           INTEGER,
  error_node            TEXT,
  error_message         TEXT,
  phone                 TEXT,
  email                 TEXT,
  verification_result   BOOLEAN,
  verification_platform TEXT,
  CONSTRAINT chk_status CHECK (status IN ('success', 'error', 'running', 'waiting', 'unknown'))
);

ALTER TABLE public.workflow_telemetry ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read workflow_telemetry"
  ON public.workflow_telemetry FOR SELECT
  TO authenticated
  USING (true);

-- Índices para performance
CREATE INDEX IF NOT EXISTS idx_telemetry_started_at
  ON public.workflow_telemetry (started_at DESC);

CREATE INDEX IF NOT EXISTS idx_telemetry_status
  ON public.workflow_telemetry (status);

CREATE INDEX IF NOT EXISTS idx_telemetry_phone
  ON public.workflow_telemetry (phone);

CREATE INDEX IF NOT EXISTS idx_telemetry_instance
  ON public.workflow_telemetry (instance_id);

-- Índice na tabela contatos (existente) para performance do dashboard
-- (só cria se a tabela existir)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'contatos'
  ) THEN
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_contatos_status ON public.contatos (status)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS idx_contatos_updated_at ON public.contatos (updated_at DESC)';
  END IF;
END $$;
