-- ============================================================
-- Migration 003: Journal, Relationships & Planning Schemas
-- ============================================================

-- ---------------- JOURNAL ----------------
CREATE TABLE IF NOT EXISTS journal.journal_entries (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  entry_date     DATE NOT NULL DEFAULT CURRENT_DATE,
  title          TEXT,
  content        TEXT NOT NULL,
  mood_label     TEXT,
  is_private     BOOLEAN NOT NULL DEFAULT TRUE,
  allow_ai_read  BOOLEAN NOT NULL DEFAULT FALSE,
  word_count     INTEGER NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at     TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS journal.journal_attachments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  entry_id      UUID NOT NULL REFERENCES journal.journal_entries(id) ON DELETE CASCADE,
  object_key    TEXT NOT NULL, -- Stored in Cloudflare R2 / S3, never raw binary in PG
  file_name     TEXT NOT NULL,
  mime_type     TEXT NOT NULL,
  byte_size     BIGINT NOT NULL CHECK (byte_size > 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS journal.journal_tags (
  id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  name    TEXT NOT NULL,
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS journal.journal_entry_tags (
  entry_id UUID NOT NULL REFERENCES journal.journal_entries(id) ON DELETE CASCADE,
  tag_id   UUID NOT NULL REFERENCES journal.journal_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (entry_id, tag_id)
);

-- ---------------- RELATIONSHIPS ----------------
CREATE TABLE IF NOT EXISTS relationships.people (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  relation_type TEXT NOT NULL,
  birthday      DATE,
  important_note TEXT,
  is_private    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS relationships.relationships (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  person_id       UUID NOT NULL REFERENCES relationships.people(id) ON DELETE CASCADE,
  context_summary TEXT,
  preferred_cadence TEXT,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS relationships.interactions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  person_id      UUID NOT NULL REFERENCES relationships.people(id) ON DELETE CASCADE,
  interaction_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  medium         TEXT NOT NULL DEFAULT 'in_person' CHECK (medium IN ('in_person', 'call', 'message', 'video', 'other')),
  summary        TEXT NOT NULL,
  feeling_note   TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS relationships.personal_events (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  person_id  UUID REFERENCES relationships.people(id) ON DELETE SET NULL,
  title      TEXT NOT NULL,
  event_date DATE NOT NULL,
  recurs_yearly BOOLEAN NOT NULL DEFAULT TRUE,
  notes      TEXT
);

CREATE TABLE IF NOT EXISTS relationships.emotional_observations (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  person_id   UUID REFERENCES relationships.people(id) ON DELETE SET NULL,
  note        TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------- PLANNING ----------------
CREATE TABLE IF NOT EXISTS planning.goals (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  description    TEXT,
  domain         TEXT NOT NULL CHECK (domain IN ('academics', 'fitness', 'health', 'nutrition', 'personal', 'career', 'relationships')),
  horizon        TEXT NOT NULL CHECK (horizon IN ('long_term', 'monthly', 'weekly')),
  priority       TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'archived')),
  progress_pct   SMALLINT NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  target_date    DATE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS planning.milestones (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  goal_id     UUID NOT NULL REFERENCES planning.goals(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  due_date    DATE,
  completed   BOOLEAN NOT NULL DEFAULT FALSE,
  completed_at TIMESTAMPTZ,
  sort_order  SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS planning.tasks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  goal_id       UUID REFERENCES planning.goals(id) ON DELETE SET NULL,
  milestone_id  UUID REFERENCES planning.milestones(id) ON DELETE SET NULL,
  title         TEXT NOT NULL,
  category_slug TEXT NOT NULL DEFAULT 'personal',
  priority      TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high')),
  status        TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed', 'deferred')),
  estimated_min INTEGER CHECK (estimated_min IS NULL OR estimated_min > 0),
  due_at        TIMESTAMPTZ,
  completed_at  TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS planning.task_dependencies (
  task_id       UUID NOT NULL REFERENCES planning.tasks(id) ON DELETE CASCADE,
  depends_on_id UUID NOT NULL REFERENCES planning.tasks(id) ON DELETE CASCADE,
  CHECK (task_id <> depends_on_id),
  PRIMARY KEY (task_id, depends_on_id)
);

CREATE TABLE IF NOT EXISTS planning.goal_progress_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  goal_id      UUID NOT NULL REFERENCES planning.goals(id) ON DELETE CASCADE,
  progress_pct SMALLINT NOT NULL CHECK (progress_pct BETWEEN 0 AND 100),
  note         TEXT,
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS planning.weekly_reviews (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id           UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  week_start        DATE NOT NULL,
  wins              TEXT,
  challenges        TEXT,
  next_week_focus   TEXT,
  data_completeness NUMERIC(5,2),
  ai_summary        TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, week_start)
);
