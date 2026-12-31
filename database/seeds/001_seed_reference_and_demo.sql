-- ============================================================
-- Seed 001: System Default Activity Categories & Exercise Library
-- ============================================================

INSERT INTO daily_life.activity_categories (user_id, slug, name, color_hex, is_system, sort_order)
VALUES
  (NULL, 'academics',     'Academics',     '#70E7F5', TRUE, 1),
  (NULL, 'college',       'College',       '#6BC2F5', TRUE, 2),
  (NULL, 'deep_work',     'Deep Work',     '#9B8CFF', TRUE, 3),
  (NULL, 'exercise',      'Exercise',      '#8FE0B2', TRUE, 4),
  (NULL, 'gaming',        'Gaming',        '#E9B875', TRUE, 5),
  (NULL, 'entertainment', 'Entertainment', '#C8A2F5', TRUE, 6),
  (NULL, 'social',        'Social',        '#F2A7C3', TRUE, 7),
  (NULL, 'personal',      'Personal',      '#A0B0C8', TRUE, 8),
  (NULL, 'sleep',         'Sleep',         '#6E7FE8', TRUE, 9),
  (NULL, 'travel',        'Travel',        '#929BAA', TRUE, 10),
  (NULL, 'other',         'Other',         '#647082', TRUE, 11)
ON CONFLICT DO NOTHING;

INSERT INTO fitness.exercise_library (user_id, name, muscle_group, equipment, is_compound)
VALUES
  (NULL, 'Barbell Back Squat',      'Legs',      'Barbell',   TRUE),
  (NULL, 'Bench Press',             'Chest',     'Barbell',   TRUE),
  (NULL, 'Deadlift',                'Back',      'Barbell',   TRUE),
  (NULL, 'Overhead Press',          'Shoulders', 'Barbell',   TRUE),
  (NULL, 'Pull-Ups',                'Back',      'Bodyweight', TRUE),
  (NULL, 'Incline Dumbbell Press',  'Chest',     'Dumbbell',  TRUE),
  (NULL, 'Romanian Deadlift',       'Hamstrings','Barbell',   TRUE),
  (NULL, 'Cable Row',               'Back',      'Cable',     FALSE),
  (NULL, 'Lateral Raise',           'Shoulders', 'Dumbbell',  FALSE),
  (NULL, 'Plank Hold',              'Core',      'Bodyweight', FALSE)
ON CONFLICT DO NOTHING;
