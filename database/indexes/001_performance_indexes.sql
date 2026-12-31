-- ============================================================
-- Performance Indexes (B-tree, Partial, GIN, HNSW pgvector)
-- ============================================================

-- Daily Life
CREATE INDEX IF NOT EXISTS idx_activities_user_sched
  ON daily_life.activities (user_id, scheduled_start DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_activities_user_status
  ON daily_life.activities (user_id, status)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_activities_title_trgm
  ON daily_life.activities USING gin (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS idx_activity_events_user_time
  ON daily_life.activity_events (user_id, occurred_at DESC);

-- Academics
CREATE INDEX IF NOT EXISTS idx_study_sessions_user_started
  ON academics.study_sessions (user_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_academic_topics_subject_status
  ON academics.academic_topics (subject_id, status);

-- Fitness
CREATE INDEX IF NOT EXISTS idx_workouts_user_started
  ON fitness.workouts (user_id, started_at DESC);

CREATE INDEX IF NOT EXISTS idx_workout_sets_exercise
  ON fitness.workout_sets (workout_exercise_id, set_number);

-- Nutrition & Health
CREATE INDEX IF NOT EXISTS idx_meals_user_logged
  ON nutrition.meals (user_id, logged_at DESC);

CREATE INDEX IF NOT EXISTS idx_hydration_user_logged
  ON nutrition.hydration_logs (user_id, logged_at DESC);

CREATE INDEX IF NOT EXISTS idx_sleep_logs_user_end
  ON health.sleep_logs (user_id, sleep_end DESC);

CREATE INDEX IF NOT EXISTS idx_mood_logs_user_recorded
  ON health.mood_logs (user_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_energy_logs_user_recorded
  ON health.energy_logs (user_id, recorded_at DESC);

CREATE INDEX IF NOT EXISTS idx_health_metrics_user_type_time
  ON health.health_metrics (user_id, metric_type, recorded_at DESC);

-- Journal (full-text search scoped per user)
CREATE INDEX IF NOT EXISTS idx_journal_user_date
  ON journal.journal_entries (user_id, entry_date DESC)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_journal_fts
  ON journal.journal_entries USING gin (to_tsvector('english', coalesce(title, '') || ' ' || content));

-- Planning
CREATE INDEX IF NOT EXISTS idx_tasks_user_status_due
  ON planning.tasks (user_id, status, due_at);

CREATE INDEX IF NOT EXISTS idx_goals_user_status
  ON planning.goals (user_id, status);

-- Intelligence & Vector Search
CREATE INDEX IF NOT EXISTS idx_ai_messages_conv_created
  ON intelligence.ai_messages (conversation_id, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_ai_memories_user_type_status
  ON intelligence.ai_memories (user_id, memory_type, confirmation_status);

CREATE INDEX IF NOT EXISTS idx_ai_memory_embeddings_hnsw
  ON intelligence.ai_memory_embeddings
  USING hnsw (embedding vector_cosine_ops)
  WITH (m = 16, ef_construction = 64);

-- Outbox worker polling index
CREATE INDEX IF NOT EXISTS idx_event_outbox_pending
  ON integrations.event_outbox (status, available_at)
  WHERE status IN ('pending', 'failed');

-- Notifications & Audit
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON notifications.notifications (user_id, created_at DESC)
  WHERE is_read = FALSE;

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_time
  ON audit.audit_logs (user_id, created_at DESC);
