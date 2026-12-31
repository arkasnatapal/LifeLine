-- ============================================================
-- Multi-Tenant Row-Level Security (RLS) Policies
-- Requires transaction-local setting:
--   SET LOCAL app.current_user_id = '<uuid>';
-- ============================================================

CREATE OR REPLACE FUNCTION identity.current_user_id()
RETURNS UUID LANGUAGE sql STABLE AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid;
$$;

DO $$
DECLARE
  tbl RECORD;
BEGIN
  FOR tbl IN
    SELECT table_schema, table_name
    FROM information_schema.columns
    WHERE column_name = 'user_id'
      AND table_schema IN (
        'identity', 'daily_life', 'academics', 'fitness', 'nutrition',
        'health', 'journal', 'relationships', 'planning', 'intelligence',
        'integrations', 'notifications'
      )
      AND table_name NOT IN ('activity_categories', 'exercise_library', 'food_items')
  LOOP
    EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY;', tbl.table_schema, tbl.table_name);
    EXECUTE format('ALTER TABLE %I.%I FORCE ROW LEVEL SECURITY;', tbl.table_schema, tbl.table_name);
    EXECUTE format('DROP POLICY IF EXISTS user_isolation_policy ON %I.%I;', tbl.table_schema, tbl.table_name);
    EXECUTE format(
      'CREATE POLICY user_isolation_policy ON %I.%I
         USING (user_id = identity.current_user_id())
         WITH CHECK (user_id = identity.current_user_id());',
      tbl.table_schema, tbl.table_name
    );
  END LOOP;
END $$;

-- Shared catalog tables allow reading system rows (user_id IS NULL) + own rows
ALTER TABLE daily_life.activity_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS categories_isolation ON daily_life.activity_categories;
CREATE POLICY categories_isolation ON daily_life.activity_categories
  USING (user_id IS NULL OR user_id = identity.current_user_id())
  WITH CHECK (user_id = identity.current_user_id());

ALTER TABLE fitness.exercise_library ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS exercises_isolation ON fitness.exercise_library;
CREATE POLICY exercises_isolation ON fitness.exercise_library
  USING (user_id IS NULL OR user_id = identity.current_user_id())
  WITH CHECK (user_id = identity.current_user_id());

ALTER TABLE nutrition.food_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS food_items_isolation ON nutrition.food_items;
CREATE POLICY food_items_isolation ON nutrition.food_items
  USING (user_id IS NULL OR user_id = identity.current_user_id())
  WITH CHECK (user_id = identity.current_user_id());

-- Users table self-only access
ALTER TABLE identity.users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS users_self_policy ON identity.users;
CREATE POLICY users_self_policy ON identity.users
  USING (id = identity.current_user_id())
  WITH CHECK (id = identity.current_user_id());
