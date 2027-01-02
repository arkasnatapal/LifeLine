-- ============================================================
-- Migration 005: Hybrid Local-First Intelligence Extensions
-- Additive only — preserves all existing tables and RLS policies.
-- ============================================================

-- 1. Per-user versioned online ML model state (optional encrypted sync from IndexedDB)
CREATE TABLE IF NOT EXISTS intelligence.user_model_states (
  user_id         UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  model_name      TEXT NOT NULL CHECK (model_name IN ('energy', 'mood', 'habit_completion', 'sleep', 'bandit')),
  version         INTEGER NOT NULL DEFAULT 1,
  weights_json    JSONB NOT NULL DEFAULT '{}'::jsonb,
  epochs          INTEGER NOT NULL DEFAULT 0,
  sample_count    INTEGER NOT NULL DEFAULT 0,
  last_trained_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, model_name)
);

-- 2. Honest out-of-sample prediction log (predicted BEFORE outcome is recorded)
CREATE TABLE IF NOT EXISTS intelligence.prediction_history (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  model_name    TEXT NOT NULL CHECK (model_name IN ('energy', 'mood', 'habit_completion', 'sleep')),
  model_version INTEGER NOT NULL DEFAULT 1,
  target_date   DATE NOT NULL,
  predicted     NUMERIC(6,3) NOT NULL,
  actual        NUMERIC(6,3),
  abs_error     NUMERIC(6,3),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolved_at   TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_prediction_history_user_date
  ON intelligence.prediction_history (user_id, target_date DESC);

-- 3. Local-model 384-dim embeddings (all-MiniLM-L6-v2 / bge-small-en-v1.5)
-- Kept separate from legacy vector(1536) table to avoid breaking existing migrations.
CREATE TABLE IF NOT EXISTS intelligence.ai_memory_embeddings_local (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  memory_id         UUID NOT NULL REFERENCES intelligence.ai_memories(id) ON DELETE CASCADE,
  embedding_model   TEXT NOT NULL DEFAULT 'bge-small-en-v1.5',
  embedding_version TEXT NOT NULL DEFAULT 'v1',
  embedding         vector(384) NOT NULL,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_memory_embeddings_local_user
  ON intelligence.ai_memory_embeddings_local (user_id);

-- 4. Explicit per-domain sync controls (raw journals remain local by default)
CREATE TABLE IF NOT EXISTS intelligence.sync_settings (
  user_id               UUID PRIMARY KEY REFERENCES identity.users(id) ON DELETE CASCADE,
  sync_activities       BOOLEAN NOT NULL DEFAULT FALSE,
  sync_academics        BOOLEAN NOT NULL DEFAULT FALSE,
  sync_fitness          BOOLEAN NOT NULL DEFAULT FALSE,
  sync_nutrition        BOOLEAN NOT NULL DEFAULT FALSE,
  sync_health           BOOLEAN NOT NULL DEFAULT FALSE,
  sync_journal          BOOLEAN NOT NULL DEFAULT FALSE, -- MUST default FALSE
  sync_model_weights    BOOLEAN NOT NULL DEFAULT FALSE,
  sync_memories         BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable Row-Level Security (per-user isolation)
ALTER TABLE intelligence.user_model_states ENABLE ROW LEVEL SECURITY;
ALTER TABLE intelligence.prediction_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE intelligence.ai_memory_embeddings_local ENABLE ROW LEVEL SECURITY;
ALTER TABLE intelligence.sync_settings ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'user_model_states',
    'prediction_history',
    'ai_memory_embeddings_local',
    'sync_settings'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname = 'intelligence'
        AND tablename = tbl
        AND policyname = tbl || '_owner_isolation'
    ) THEN
      EXECUTE format(
        'CREATE POLICY %I ON intelligence.%I USING (user_id = current_setting(''app.current_user_id'', true)::uuid) WITH CHECK (user_id = current_setting(''app.current_user_id'', true)::uuid)',
        tbl || '_owner_isolation',
        tbl
      );
    END IF;
  END LOOP;
END $$;
