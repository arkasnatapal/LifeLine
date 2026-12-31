-- ============================================================
-- Migration 004: AI Intelligence, Voice, Integrations, Notifications & Audit
-- ============================================================

-- ---------------- INTELLIGENCE ----------------
CREATE TABLE IF NOT EXISTS intelligence.ai_conversations (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL DEFAULT 'New Conversation',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS intelligence.ai_messages (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  conversation_id UUID NOT NULL REFERENCES intelligence.ai_conversations(id) ON DELETE CASCADE,
  role            TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system')),
  content         TEXT NOT NULL,
  context_used    TEXT[] NOT NULL DEFAULT '{}',
  model_name      TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS intelligence.ai_memories (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  memory_type         TEXT NOT NULL CHECK (memory_type IN (
    'profile', 'preference', 'goal', 'episodic', 'pattern', 'relationship', 'temporary'
  )),
  content             TEXT NOT NULL,
  source_type         TEXT NOT NULL CHECK (source_type IN (
    'explicit_user', 'user_confirmed', 'ai_observation', 'system_derived'
  )),
  source_reference    TEXT,
  confidence          NUMERIC(3,2) NOT NULL DEFAULT 0.70 CHECK (confidence BETWEEN 0 AND 1),
  confirmation_status TEXT NOT NULL DEFAULT 'unconfirmed' CHECK (confirmation_status IN ('confirmed', 'unconfirmed', 'rejected')),
  valid_from          TIMESTAMPTZ NOT NULL DEFAULT now(),
  valid_until         TIMESTAMPTZ,
  last_accessed_at    TIMESTAMPTZ,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- pgvector semantic memory table (configurable dimension via model/version)
CREATE TABLE IF NOT EXISTS intelligence.ai_memory_embeddings (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  memory_id         UUID NOT NULL REFERENCES intelligence.ai_memories(id) ON DELETE CASCADE,
  embedding_model   TEXT NOT NULL DEFAULT 'text-embedding-3-small',
  embedding_version TEXT NOT NULL DEFAULT 'v1',
  embedding         vector(1536) NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS intelligence.ai_memory_links (
  from_memory_id UUID NOT NULL REFERENCES intelligence.ai_memories(id) ON DELETE CASCADE,
  to_memory_id   UUID NOT NULL REFERENCES intelligence.ai_memories(id) ON DELETE CASCADE,
  relation_type  TEXT NOT NULL,
  CHECK (from_memory_id <> to_memory_id),
  PRIMARY KEY (from_memory_id, to_memory_id, relation_type)
);

CREATE TABLE IF NOT EXISTS intelligence.ai_observations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  domain          TEXT NOT NULL,
  headline        TEXT NOT NULL,
  body            TEXT NOT NULL,
  evidence_refs   JSONB NOT NULL DEFAULT '[]'::jsonb,
  confidence      NUMERIC(3,2) NOT NULL DEFAULT 0.75 CHECK (confidence BETWEEN 0 AND 1),
  dismissed       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS intelligence.ai_recommendations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  rationale   TEXT NOT NULL,
  action_type TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS intelligence.ai_feedback (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  message_id  UUID REFERENCES intelligence.ai_messages(id) ON DELETE SET NULL,
  rating      SMALLINT NOT NULL CHECK (rating IN (-1, 1)),
  comment     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS intelligence.ai_interventions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  trigger_key TEXT NOT NULL,
  delivered_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  accepted    BOOLEAN
);

CREATE TABLE IF NOT EXISTS intelligence.ai_context_snapshots (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  conversation_id UUID REFERENCES intelligence.ai_conversations(id) ON DELETE CASCADE,
  scopes_used    TEXT[] NOT NULL,
  snapshot_hash  TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------- VOICE (OPTIONAL BY DESIGN) ----------------
CREATE TABLE IF NOT EXISTS intelligence.voice_preferences (
  user_id              UUID PRIMARY KEY REFERENCES identity.users(id) ON DELETE CASCADE,
  voice_output_enabled BOOLEAN NOT NULL DEFAULT FALSE, -- MUST default OFF
  auto_speak_responses BOOLEAN NOT NULL DEFAULT FALSE, -- MUST default OFF
  speak_notifications  BOOLEAN NOT NULL DEFAULT FALSE,
  voice_input_enabled  BOOLEAN NOT NULL DEFAULT FALSE,
  retain_raw_audio     BOOLEAN NOT NULL DEFAULT FALSE, -- Never retain raw audio unless opted in
  speaking_rate        NUMERIC(3,2) NOT NULL DEFAULT 1.00 CHECK (speaking_rate BETWEEN 0.50 AND 2.00),
  preferred_language   TEXT NOT NULL DEFAULT 'en-US',
  selected_voice       TEXT,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS intelligence.voice_sessions (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  started_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  ended_at    TIMESTAMPTZ,
  provider    TEXT NOT NULL DEFAULT 'browser_web_speech'
);

CREATE TABLE IF NOT EXISTS intelligence.voice_messages (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  session_id       UUID NOT NULL REFERENCES intelligence.voice_sessions(id) ON DELETE CASCADE,
  transcript       TEXT NOT NULL,
  audio_object_key TEXT, -- NULL unless user explicitly opted in
  duration_ms      INTEGER,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS intelligence.voice_notifications (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  title        TEXT NOT NULL,
  spoken_text  TEXT NOT NULL,
  delivered_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS intelligence.voice_permissions (
  user_id         UUID PRIMARY KEY REFERENCES identity.users(id) ON DELETE CASCADE,
  mic_granted     BOOLEAN NOT NULL DEFAULT FALSE,
  last_checked_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------- INTEGRATIONS & OUTBOX ----------------
CREATE TABLE IF NOT EXISTS integrations.integration_connections (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  provider     TEXT NOT NULL CHECK (provider IN ('health_connect', 'google_calendar', 'wearable', 'notifications')),
  status       TEXT NOT NULL DEFAULT 'disconnected' CHECK (status IN ('connected', 'disconnected', 'error', 'pending')),
  scopes       TEXT[] NOT NULL DEFAULT '{}',
  last_sync_at TIMESTAMPTZ,
  metadata     JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider)
);

CREATE TABLE IF NOT EXISTS integrations.external_records (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  connection_id UUID NOT NULL REFERENCES integrations.integration_connections(id) ON DELETE CASCADE,
  external_id   TEXT NOT NULL,
  record_type   TEXT NOT NULL,
  payload       JSONB NOT NULL,
  synced_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (connection_id, external_id)
);

CREATE TABLE IF NOT EXISTS integrations.integration_sync_jobs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  connection_id UUID NOT NULL REFERENCES integrations.integration_connections(id) ON DELETE CASCADE,
  status        TEXT NOT NULL CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  started_at    TIMESTAMPTZ,
  finished_at   TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS integrations.integration_sync_logs (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id     UUID NOT NULL REFERENCES integrations.integration_sync_jobs(id) ON DELETE CASCADE,
  level      TEXT NOT NULL CHECK (level IN ('info', 'warn', 'error')),
  message    TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Transactional Outbox Pattern (guarantees atomic PG write + async event delivery)
CREATE TABLE IF NOT EXISTS integrations.event_outbox (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  event_type     TEXT NOT NULL,
  aggregate_type TEXT NOT NULL,
  aggregate_id   UUID NOT NULL,
  idempotency_key TEXT NOT NULL UNIQUE,
  payload        JSONB NOT NULL DEFAULT '{}'::jsonb,
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'published', 'failed')),
  attempts       SMALLINT NOT NULL DEFAULT 0,
  last_error     TEXT,
  available_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  published_at   TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------- NOTIFICATIONS ----------------
CREATE TABLE IF NOT EXISTS notifications.notifications (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  kind         TEXT NOT NULL CHECK (kind IN ('reminder', 'insight', 'system', 'academic', 'wellness')),
  title        TEXT NOT NULL,
  body         TEXT NOT NULL,
  is_read      BOOLEAN NOT NULL DEFAULT FALSE,
  scheduled_at TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------- AUDIT ----------------
CREATE TABLE IF NOT EXISTS audit.audit_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES identity.users(id) ON DELETE SET NULL,
  action        TEXT NOT NULL,
  entity_schema TEXT NOT NULL,
  entity_table  TEXT NOT NULL,
  entity_id     UUID,
  metadata      JSONB NOT NULL DEFAULT '{}'::jsonb, -- Never store raw secrets, journal text, or passwords here
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
