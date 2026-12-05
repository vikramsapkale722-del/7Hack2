-- ============================================================================
-- StudyGenius AI — Supabase PostgreSQL Schema & Row Level Security (RLS)
-- Safe to re-run in the Supabase SQL Editor.
-- Security: Users can only access rows where user_id = auth.uid().
-- Size sanity: Client trims source_text to at most 120,000 characters before
-- saving (see js/db.js) so single rows stay bounded.
-- ============================================================================

-- Ensure pgcrypto is available for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Saved Study Materials
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  title text NOT NULL,
  source_type text NOT NULL CHECK (source_type IN ('pdf', 'docx', 'pptx', 'youtube', 'text')),
  source_label text NOT NULL DEFAULT '',
  language text NOT NULL DEFAULT 'en',
  options jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes jsonb NOT NULL DEFAULT '{}'::jsonb,
  flashcards jsonb NOT NULL DEFAULT '[]'::jsonb,
  quiz jsonb NOT NULL DEFAULT '[]'::jsonb,
  source_text text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_materials_user_created
  ON public.materials (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_materials_user_source
  ON public.materials (user_id, source_type);

ALTER TABLE public.materials ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can select own materials" ON public.materials;
CREATE POLICY "Users can select own materials"
  ON public.materials FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own materials" ON public.materials;
CREATE POLICY "Users can insert own materials"
  ON public.materials FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own materials" ON public.materials;
CREATE POLICY "Users can update own materials"
  ON public.materials FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own materials" ON public.materials;
CREATE POLICY "Users can delete own materials"
  ON public.materials FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 2. Per-Material Study Progress (Flashcards & Quiz Attempts)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  material_id uuid NOT NULL REFERENCES public.materials(id) ON DELETE CASCADE,
  flashcard_status jsonb NOT NULL DEFAULT '{}'::jsonb,
  quiz_scores jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT progress_user_material_unique UNIQUE (user_id, material_id)
);

CREATE INDEX IF NOT EXISTS idx_progress_user_material
  ON public.progress (user_id, material_id);

ALTER TABLE public.progress ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can select own progress" ON public.progress;
CREATE POLICY "Users can select own progress"
  ON public.progress FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own progress" ON public.progress;
CREATE POLICY "Users can insert own progress"
  ON public.progress FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own progress" ON public.progress;
CREATE POLICY "Users can update own progress"
  ON public.progress FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own progress" ON public.progress;
CREATE POLICY "Users can delete own progress"
  ON public.progress FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 3. Per-User Study Planner Tasks
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.planner_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid(),
  title text NOT NULL,
  subject text NOT NULL DEFAULT 'General',
  day text NOT NULL CHECK (day IN ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun')),
  time text NOT NULL DEFAULT '09:00',
  priority text NOT NULL DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_planner_tasks_user_day
  ON public.planner_tasks (user_id, day);

ALTER TABLE public.planner_tasks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can select own planner tasks" ON public.planner_tasks;
CREATE POLICY "Users can select own planner tasks"
  ON public.planner_tasks FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own planner tasks" ON public.planner_tasks;
CREATE POLICY "Users can insert own planner tasks"
  ON public.planner_tasks FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own planner tasks" ON public.planner_tasks;
CREATE POLICY "Users can update own planner tasks"
  ON public.planner_tasks FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own planner tasks" ON public.planner_tasks;
CREATE POLICY "Users can delete own planner tasks"
  ON public.planner_tasks FOR DELETE
  USING (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- 4. Explicit Data API Role Grants (self-contained RLS enforcement)
--    anon has NO write or read access to user study tables.
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO authenticated;

REVOKE ALL ON TABLE public.materials FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.progress FROM PUBLIC, anon;
REVOKE ALL ON TABLE public.planner_tasks FROM PUBLIC, anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.materials TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.progress TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.planner_tasks TO authenticated;
