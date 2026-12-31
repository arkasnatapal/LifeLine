-- ============================================================
-- Migration 001: Identity & Daily Life Schemas
-- ============================================================

-- ---------------- IDENTITY ----------------
CREATE TABLE IF NOT EXISTS identity.users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email          CITEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'pending_deletion', 'deleted')),
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  last_login_at  TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at     TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS identity.user_profiles (
  user_id      UUID PRIMARY KEY REFERENCES identity.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  avatar_url   TEXT,
  bio          TEXT,
  timezone     TEXT NOT NULL DEFAULT 'UTC',
  locale       TEXT NOT NULL DEFAULT 'en-US',
  birth_date   DATE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS identity.user_preferences (
  user_id                UUID PRIMARY KEY REFERENCES identity.users(id) ON DELETE CASCADE,
  theme                  TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('dark', 'light', 'system')),
  reduced_motion         BOOLEAN NOT NULL DEFAULT FALSE,
  ai_tone                TEXT NOT NULL DEFAULT 'calm_supportive' CHECK (ai_tone IN ('calm_supportive', 'concise_direct', 'analytical', 'warm_conversational')),
  ai_orb_visible         BOOLEAN NOT NULL DEFAULT TRUE,
  week_starts_on         SMALLINT NOT NULL DEFAULT 1 CHECK (week_starts_on BETWEEN 0 AND 6),
  daily_focus_limit      SMALLINT NOT NULL DEFAULT 3 CHECK (daily_focus_limit BETWEEN 1 AND 7),
  wake_time_target       TIME,
  sleep_time_target      TIME,
  analytics_show_missing BOOLEAN NOT NULL DEFAULT TRUE,
  metadata               JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS identity.user_goals_profile (
  user_id            UUID PRIMARY KEY REFERENCES identity.users(id) ON DELETE CASCADE,
  primary_focus      TEXT,
  priority_weights   JSONB NOT NULL DEFAULT '{"academics": 30, "health": 25, "fitness": 20, "rest": 15, "personal": 10}'::jsonb,
  daily_study_target SMALLINT NOT NULL DEFAULT 180 CHECK (daily_study_target >= 0),
  daily_water_ml     INTEGER NOT NULL DEFAULT 2500 CHECK (daily_water_ml >= 0),
  weekly_workouts    SMALLINT NOT NULL DEFAULT 4 CHECK (weekly_workouts >= 0),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS identity.devices (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  device_name  TEXT NOT NULL,
  platform     TEXT NOT NULL CHECK (platform IN ('web', 'android', 'ios', 'desktop')),
  push_token   TEXT,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS identity.user_consents (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  consent_scope TEXT NOT NULL CHECK (consent_scope IN (
    'ai_access_activities', 'ai_access_academics', 'ai_access_fitness',
    'ai_access_nutrition', 'ai_access_health', 'ai_access_journal',
    'ai_access_relationships', 'voice_retain_audio', 'telemetry_analytics'
  )),
  granted       BOOLEAN NOT NULL DEFAULT FALSE,
  version       TEXT NOT NULL DEFAULT '1.0',
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, consent_scope)
);

CREATE TABLE IF NOT EXISTS identity.user_sessions (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id            UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  device_id          UUID REFERENCES identity.devices(id) ON DELETE SET NULL,
  refresh_token_hash TEXT NOT NULL UNIQUE,
  ip_address         INET,
  user_agent         TEXT,
  expires_at         TIMESTAMPTZ NOT NULL,
  revoked_at         TIMESTAMPTZ,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------- DAILY LIFE ----------------
CREATE TABLE IF NOT EXISTS daily_life.activity_categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID REFERENCES identity.users(id) ON DELETE CASCADE, -- NULL = system default
  slug        TEXT NOT NULL,
  name        TEXT NOT NULL,
  color_hex   TEXT NOT NULL DEFAULT '#70E7F5',
  is_system   BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order  SMALLINT NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, slug)
);

CREATE TABLE IF NOT EXISTS daily_life.activities (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  category_id    UUID REFERENCES daily_life.activity_categories(id) ON DELETE SET NULL,
  category_slug  TEXT NOT NULL,
  title          TEXT NOT NULL,
  description    TEXT,
  status         TEXT NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'ongoing', 'paused', 'completed', 'missed', 'cancelled')),
  is_planned     BOOLEAN NOT NULL DEFAULT TRUE,
  scheduled_start TIMESTAMPTZ,
  scheduled_end   TIMESTAMPTZ,
  actual_start    TIMESTAMPTZ,
  actual_end      TIMESTAMPTZ,
  duration_min    INTEGER CHECK (duration_min IS NULL OR duration_min >= 0),
  mood_before     SMALLINT CHECK (mood_before IS NULL OR mood_before BETWEEN 1 AND 10),
  mood_after      SMALLINT CHECK (mood_after IS NULL OR mood_after BETWEEN 1 AND 10),
  energy_before   SMALLINT CHECK (energy_before IS NULL OR energy_before BETWEEN 1 AND 10),
  energy_after    SMALLINT CHECK (energy_after IS NULL OR energy_after BETWEEN 1 AND 10),
  timezone        TEXT NOT NULL DEFAULT 'UTC',
  source_type     TEXT NOT NULL DEFAULT 'user_entered' CHECK (source_type IN ('user_entered', 'imported', 'ai_suggested')),
  metadata        JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  deleted_at      TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS daily_life.activity_tags (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  color_hex  TEXT,
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS daily_life.activity_tag_assignments (
  activity_id UUID NOT NULL REFERENCES daily_life.activities(id) ON DELETE CASCADE,
  tag_id      UUID NOT NULL REFERENCES daily_life.activity_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (activity_id, tag_id)
);

CREATE TABLE IF NOT EXISTS daily_life.daily_routines (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS daily_life.routine_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  routine_id    UUID NOT NULL REFERENCES daily_life.daily_routines(id) ON DELETE CASCADE,
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  start_time    TIME NOT NULL,
  duration_min  INTEGER NOT NULL CHECK (duration_min > 0),
  days_of_week  SMALLINT[] NOT NULL DEFAULT '{1,2,3,4,5,6,7}',
  sort_order    SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS daily_life.activity_events (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES daily_life.activities(id) ON DELETE CASCADE,
  event_type  TEXT NOT NULL CHECK (event_type IN ('created', 'started', 'paused', 'resumed', 'completed', 'missed', 'edited')),
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  payload     JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS daily_life.scheduled_blocks (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  activity_id   UUID REFERENCES daily_life.activities(id) ON DELETE SET NULL,
  title         TEXT NOT NULL,
  category_slug TEXT NOT NULL,
  starts_at     TIMESTAMPTZ NOT NULL,
  ends_at       TIMESTAMPTZ NOT NULL,
  CHECK (ends_at > starts_at),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
