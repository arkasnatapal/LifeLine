-- ============================================================
-- Migration 002: Academics, Fitness, Nutrition & Health Schemas
-- ============================================================

-- ---------------- ACADEMICS ----------------
CREATE TABLE IF NOT EXISTS academics.academic_subjects (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL,
  code         TEXT,
  color_hex    TEXT NOT NULL DEFAULT '#70E7F5',
  target_hours NUMERIC(5,2) NOT NULL DEFAULT 4,
  exam_date    DATE,
  is_archived  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS academics.academic_topics (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  subject_id     UUID NOT NULL REFERENCES academics.academic_subjects(id) ON DELETE CASCADE,
  title          TEXT NOT NULL,
  status         TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started', 'in_progress', 'completed', 'needs_revision')),
  confidence     SMALLINT CHECK (confidence IS NULL OR confidence BETWEEN 1 AND 5),
  estimated_min  INTEGER CHECK (estimated_min IS NULL OR estimated_min > 0),
  notes          TEXT,
  next_review_at TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS academics.study_sessions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  subject_id     UUID NOT NULL REFERENCES academics.academic_subjects(id) ON DELETE CASCADE,
  topic_id       UUID REFERENCES academics.academic_topics(id) ON DELETE SET NULL,
  activity_id    UUID REFERENCES daily_life.activities(id) ON DELETE SET NULL,
  started_at     TIMESTAMPTZ NOT NULL,
  ended_at       TIMESTAMPTZ,
  planned_min    INTEGER CHECK (planned_min IS NULL OR planned_min > 0),
  actual_min     INTEGER CHECK (actual_min IS NULL OR actual_min >= 0),
  focus_rating   SMALLINT CHECK (focus_rating IS NULL OR focus_rating BETWEEN 1 AND 5),
  notes          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS academics.topic_progress (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  topic_id    UUID NOT NULL REFERENCES academics.academic_topics(id) ON DELETE CASCADE,
  percent     SMALLINT NOT NULL CHECK (percent BETWEEN 0 AND 100),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS academics.revision_records (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  topic_id        UUID NOT NULL REFERENCES academics.academic_topics(id) ON DELETE CASCADE,
  reviewed_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  recall_quality  SMALLINT NOT NULL CHECK (recall_quality BETWEEN 1 AND 5),
  next_interval_d INTEGER NOT NULL DEFAULT 1 CHECK (next_interval_d >= 1)
);

CREATE TABLE IF NOT EXISTS academics.exams (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  subject_id  UUID NOT NULL REFERENCES academics.academic_subjects(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  exam_at     TIMESTAMPTZ NOT NULL,
  location    TEXT,
  syllabus    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS academics.exam_results (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  exam_id     UUID NOT NULL REFERENCES academics.exams(id) ON DELETE CASCADE,
  score       NUMERIC(6,2) NOT NULL,
  max_score   NUMERIC(6,2) NOT NULL CHECK (max_score > 0),
  grade       TEXT,
  reflection  TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS academics.learning_resources (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  subject_id  UUID REFERENCES academics.academic_subjects(id) ON DELETE SET NULL,
  title       TEXT NOT NULL,
  resource_url TEXT,
  resource_type TEXT NOT NULL DEFAULT 'article' CHECK (resource_type IN ('article', 'video', 'book', 'paper', 'notes', 'course')),
  completed   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------- FITNESS ----------------
CREATE TABLE IF NOT EXISTS fitness.exercise_library (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES identity.users(id) ON DELETE CASCADE, -- NULL = global catalog
  name          TEXT NOT NULL,
  muscle_group  TEXT NOT NULL,
  equipment     TEXT,
  is_compound   BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fitness.workouts (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  activity_id    UUID REFERENCES daily_life.activities(id) ON DELETE SET NULL,
  title          TEXT NOT NULL,
  focus_area     TEXT,
  started_at     TIMESTAMPTZ NOT NULL,
  ended_at       TIMESTAMPTZ,
  duration_min   INTEGER CHECK (duration_min IS NULL OR duration_min >= 0),
  perceived_rpe  SMALLINT CHECK (perceived_rpe IS NULL OR perceived_rpe BETWEEN 1 AND 10),
  notes          TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fitness.workout_exercises (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  workout_id  UUID NOT NULL REFERENCES fitness.workouts(id) ON DELETE CASCADE,
  exercise_id UUID REFERENCES fitness.exercise_library(id) ON DELETE SET NULL,
  name        TEXT NOT NULL,
  sort_order  SMALLINT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS fitness.workout_sets (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  workout_exercise_id UUID NOT NULL REFERENCES fitness.workout_exercises(id) ON DELETE CASCADE,
  set_number          SMALLINT NOT NULL CHECK (set_number > 0),
  reps                SMALLINT CHECK (reps IS NULL OR reps >= 0),
  weight_kg           NUMERIC(6,2) CHECK (weight_kg IS NULL OR weight_kg >= 0),
  duration_sec        INTEGER CHECK (duration_sec IS NULL OR duration_sec >= 0),
  is_warmup           BOOLEAN NOT NULL DEFAULT FALSE,
  is_pr               BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS fitness.body_metrics (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  weight_kg    NUMERIC(5,2),
  body_fat_pct NUMERIC(4,2),
  resting_hr   SMALLINT,
  recorded_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  source_type  TEXT NOT NULL DEFAULT 'user_entered' CHECK (source_type IN ('user_entered', 'imported'))
);

CREATE TABLE IF NOT EXISTS fitness.fitness_goals (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  title         TEXT NOT NULL,
  metric_type   TEXT NOT NULL,
  target_value  NUMERIC(8,2) NOT NULL,
  current_value NUMERIC(8,2) NOT NULL DEFAULT 0,
  unit          TEXT NOT NULL,
  target_date   DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------- NUTRITION ----------------
CREATE TABLE IF NOT EXISTS nutrition.food_items (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES identity.users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  serving_label TEXT NOT NULL DEFAULT '1 serving',
  calories      NUMERIC(7,2) NOT NULL CHECK (calories >= 0),
  protein_g     NUMERIC(6,2) NOT NULL DEFAULT 0,
  carbs_g       NUMERIC(6,2) NOT NULL DEFAULT 0,
  fat_g         NUMERIC(6,2) NOT NULL DEFAULT 0,
  source_type   TEXT NOT NULL DEFAULT 'user_entered' CHECK (source_type IN ('user_entered', 'imported', 'ai_estimated')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS nutrition.food_nutrients (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  food_item_id UUID NOT NULL REFERENCES nutrition.food_items(id) ON DELETE CASCADE,
  nutrient_key TEXT NOT NULL,
  amount       NUMERIC(8,3) NOT NULL,
  unit         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS nutrition.meals (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  meal_type   TEXT NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  title       TEXT NOT NULL,
  logged_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  calories    NUMERIC(7,2) NOT NULL DEFAULT 0,
  protein_g   NUMERIC(6,2) NOT NULL DEFAULT 0,
  carbs_g     NUMERIC(6,2) NOT NULL DEFAULT 0,
  fat_g       NUMERIC(6,2) NOT NULL DEFAULT 0,
  source_type TEXT NOT NULL DEFAULT 'user_entered' CHECK (source_type IN ('user_entered', 'imported', 'ai_estimated')),
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS nutrition.meal_items (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  meal_id      UUID NOT NULL REFERENCES nutrition.meals(id) ON DELETE CASCADE,
  food_item_id UUID REFERENCES nutrition.food_items(id) ON DELETE SET NULL,
  name         TEXT NOT NULL,
  servings     NUMERIC(5,2) NOT NULL DEFAULT 1 CHECK (servings > 0),
  calories     NUMERIC(7,2) NOT NULL DEFAULT 0,
  protein_g    NUMERIC(6,2) NOT NULL DEFAULT 0,
  carbs_g      NUMERIC(6,2) NOT NULL DEFAULT 0,
  fat_g        NUMERIC(6,2) NOT NULL DEFAULT 0,
  is_estimated BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS nutrition.daily_nutrition_targets (
  user_id    UUID PRIMARY KEY REFERENCES identity.users(id) ON DELETE CASCADE,
  calories   INTEGER NOT NULL DEFAULT 2200 CHECK (calories > 0),
  protein_g  INTEGER NOT NULL DEFAULT 120 CHECK (protein_g >= 0),
  carbs_g    INTEGER NOT NULL DEFAULT 250 CHECK (carbs_g >= 0),
  fat_g      INTEGER NOT NULL DEFAULT 70 CHECK (fat_g >= 0),
  water_ml   INTEGER NOT NULL DEFAULT 2500 CHECK (water_ml > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS nutrition.hydration_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  amount_ml   INTEGER NOT NULL CHECK (amount_ml > 0 AND amount_ml <= 5000),
  logged_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  source_type TEXT NOT NULL DEFAULT 'user_entered' CHECK (source_type IN ('user_entered', 'imported'))
);

-- ---------------- HEALTH ----------------
CREATE TABLE IF NOT EXISTS health.sleep_logs (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  sleep_start  TIMESTAMPTZ NOT NULL,
  sleep_end    TIMESTAMPTZ NOT NULL,
  CHECK (sleep_end > sleep_start),
  duration_min INTEGER NOT NULL CHECK (duration_min > 0),
  quality      SMALLINT CHECK (quality IS NULL OR quality BETWEEN 1 AND 5),
  notes        TEXT,
  source_type  TEXT NOT NULL DEFAULT 'user_entered' CHECK (source_type IN ('user_entered', 'imported')),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS health.sleep_segments (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  sleep_log_id UUID NOT NULL REFERENCES health.sleep_logs(id) ON DELETE CASCADE,
  stage        TEXT NOT NULL CHECK (stage IN ('awake', 'light', 'deep', 'rem')),
  started_at   TIMESTAMPTZ NOT NULL,
  ended_at     TIMESTAMPTZ NOT NULL,
  CHECK (ended_at > started_at)
);

CREATE TABLE IF NOT EXISTS health.health_metrics (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  metric_type TEXT NOT NULL CHECK (metric_type IN ('steps', 'heart_rate', 'hrv', 'active_calories', 'distance_m', 'stress_index')),
  value       NUMERIC(10,3) NOT NULL,
  unit        TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'user_entered' CHECK (source_type IN ('user_entered', 'imported'))
);

CREATE TABLE IF NOT EXISTS health.mood_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  score       SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 10),
  label       TEXT,
  context_tag TEXT,
  notes       TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS health.energy_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  score       SMALLINT NOT NULL CHECK (score BETWEEN 1 AND 10),
  notes       TEXT,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS health.wellness_logs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  log_date    DATE NOT NULL,
  mood_score  SMALLINT CHECK (mood_score IS NULL OR mood_score BETWEEN 1 AND 10),
  energy_score SMALLINT CHECK (energy_score IS NULL OR energy_score BETWEEN 1 AND 10),
  stress_score SMALLINT CHECK (stress_score IS NULL OR stress_score BETWEEN 1 AND 10),
  reflection  TEXT,
  UNIQUE (user_id, log_date)
);

CREATE TABLE IF NOT EXISTS health.health_imports (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES identity.users(id) ON DELETE CASCADE,
  provider      TEXT NOT NULL CHECK (provider IN ('health_connect', 'apple_health', 'garmin', 'fitbit', 'manual_csv')),
  records_count INTEGER NOT NULL DEFAULT 0,
  status        TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'failed')),
  imported_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
