-- ============================================================
-- Deterministic Analytics Views (Rebuildable from Source Tables)
-- Missing logs remain NULL — never coerced to zero performance.
-- ============================================================

CREATE OR REPLACE VIEW daily_life.v_daily_activity_summary AS
SELECT
  user_id,
  (COALESCE(actual_start, scheduled_start) AT TIME ZONE timezone)::date AS log_date,
  category_slug,
  COUNT(*) FILTER (WHERE status = 'completed') AS completed_count,
  COUNT(*) FILTER (WHERE status = 'missed')    AS missed_count,
  SUM(duration_min) FILTER (WHERE status = 'completed') AS total_minutes
FROM daily_life.activities
WHERE deleted_at IS NULL
  AND COALESCE(actual_start, scheduled_start) IS NOT NULL
GROUP BY user_id, log_date, category_slug;

CREATE OR REPLACE VIEW academics.v_weekly_study_summary AS
SELECT
  user_id,
  date_trunc('week', started_at)::date AS week_start,
  subject_id,
  COUNT(*) AS session_count,
  SUM(actual_min) AS actual_minutes,
  SUM(planned_min) AS planned_minutes,
  AVG(focus_rating)::numeric(3,2) AS avg_focus_rating
FROM academics.study_sessions
GROUP BY user_id, week_start, subject_id;

CREATE OR REPLACE VIEW health.v_daily_wellness_summary AS
WITH dates AS (
  SELECT user_id, sleep_end::date AS log_date FROM health.sleep_logs
  UNION
  SELECT user_id, recorded_at::date AS log_date FROM health.mood_logs
  UNION
  SELECT user_id, recorded_at::date AS log_date FROM health.energy_logs
)
SELECT
  d.user_id,
  d.log_date,
  (SELECT s.duration_min FROM health.sleep_logs s
   WHERE s.user_id = d.user_id AND s.sleep_end::date = d.log_date
   ORDER BY s.sleep_end DESC LIMIT 1) AS sleep_minutes,
  (SELECT s.quality FROM health.sleep_logs s
   WHERE s.user_id = d.user_id AND s.sleep_end::date = d.log_date
   ORDER BY s.sleep_end DESC LIMIT 1) AS sleep_quality,
  (SELECT AVG(m.score)::numeric(4,2) FROM health.mood_logs m
   WHERE m.user_id = d.user_id AND m.recorded_at::date = d.log_date) AS avg_mood,
  (SELECT AVG(e.score)::numeric(4,2) FROM health.energy_logs e
   WHERE e.user_id = d.user_id AND e.recorded_at::date = d.log_date) AS avg_energy
FROM dates d;

CREATE OR REPLACE VIEW nutrition.v_daily_nutrition_summary AS
SELECT
  user_id,
  logged_at::date AS log_date,
  SUM(calories)  AS total_calories,
  SUM(protein_g) AS total_protein_g,
  SUM(carbs_g)   AS total_carbs_g,
  SUM(fat_g)     AS total_fat_g,
  BOOL_OR(source_type = 'ai_estimated') AS contains_ai_estimates
FROM nutrition.meals
GROUP BY user_id, log_date;
