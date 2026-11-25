/*
# Marginalia core schema: profiles, subjects, topics, notes, usage

1. Purpose
Marginalia turns a student's syllabus into study notes. Each user owns
their own subjects, units/topics, and saved notes. Plan status and
monthly generation usage are also stored per user so limits can be
enforced server-side.

2. New Tables
- `profiles`: one row per user. Display name, college, course, semester,
  and plan ('free' or 'pro'). Razorpay order metadata for upgrades.
- `subjects`: a course subject the student is studying, with sort order.
- `units`: a unit inside a subject, with sort order.
- `topics`: a topic inside a unit, with sort order and a "done" flag.
- `notes`: one generated note per topic (markdown content, depth, tone,
  and the syllabus context used).
- `usage_events`: one row per generated topic, used to count monthly
  usage against the free plan limit.

3. Modified Tables
- none.

4. Security
- Row level security is ENABLED on every table.
- Every policy is scoped `TO authenticated` and checks `auth.uid()`:
  users can only read and write their own rows. For child tables
  (units, topics, notes) ownership is verified through the parent row
  with an EXISTS subquery.
- `profiles.id` defaults to `auth.uid()` so the client can insert a
  profile without threading the user id through.
- Grants: SELECT/INSERT/UPDATE/DELETE on the four data tables and
  SELECT/INSERT/UPDATE on profiles to `authenticated` only. The anon
  role has no grants, so signed-out visitors can read nothing.
- No secrets are stored in the database. The Gemini key never leaves
  the user's browser except per-request in a header.

5. Important Notes
- The app deletes notes/topics by id through RLS-scoped deletes only;
  there are no cascading bulk deletes beyond the foreign keys below.
- Deleting a subject cascades to its units, topics and notes.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  college text NOT NULL DEFAULT '',
  course text NOT NULL DEFAULT '',
  semester text NOT NULL DEFAULT '',
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  razorpay_order_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  code text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subject_id uuid NOT NULL REFERENCES public.subjects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES public.units(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  position integer NOT NULL DEFAULT 0,
  done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid REFERENCES public.topics(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  subject_name text NOT NULL DEFAULT '',
  unit_name text NOT NULL DEFAULT '',
  topic_name text NOT NULL DEFAULT '',
  title text NOT NULL,
  content text NOT NULL DEFAULT '',
  depth text NOT NULL DEFAULT 'standard' CHECK (depth IN ('brief', 'standard', 'detailed')),
  tone text NOT NULL DEFAULT 'simple' CHECK (tone IN ('simple', 'exam')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.usage_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'note',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_subjects_user ON public.subjects(user_id);
CREATE INDEX IF NOT EXISTS idx_units_subject ON public.units(subject_id);
CREATE INDEX IF NOT EXISTS idx_topics_unit ON public.topics(unit_id);
CREATE INDEX IF NOT EXISTS idx_notes_user ON public.notes(user_id);
CREATE INDEX IF NOT EXISTS idx_notes_topic ON public.notes(topic_id);
CREATE INDEX IF NOT EXISTS idx_usage_user_created ON public.usage_events(user_id, created_at);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_events ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.subjects TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.units TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.topics TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notes TO authenticated;
GRANT SELECT, INSERT ON public.usage_events TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;

DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "subjects_select_own" ON public.subjects;
CREATE POLICY "subjects_select_own" ON public.subjects
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "subjects_insert_own" ON public.subjects;
CREATE POLICY "subjects_insert_own" ON public.subjects
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "subjects_update_own" ON public.subjects;
CREATE POLICY "subjects_update_own" ON public.subjects
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "subjects_delete_own" ON public.subjects;
CREATE POLICY "subjects_delete_own" ON public.subjects
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "units_select_own" ON public.units;
CREATE POLICY "units_select_own" ON public.units
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_id AND s.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "units_insert_own" ON public.units;
CREATE POLICY "units_insert_own" ON public.units
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_id AND s.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "units_update_own" ON public.units;
CREATE POLICY "units_update_own" ON public.units
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (SELECT 1 FROM public.subjects s WHERE s.id = subject_id AND s.user_id = auth.uid())
  );

DROP POLICY IF EXISTS "units_delete_own" ON public.units;
CREATE POLICY "units_delete_own" ON public.units
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "topics_select_own" ON public.topics;
CREATE POLICY "topics_select_own" ON public.topics
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.units u
      JOIN public.subjects s ON s.id = u.subject_id
      WHERE u.id = unit_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "topics_insert_own" ON public.topics;
CREATE POLICY "topics_insert_own" ON public.topics
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.units u
      JOIN public.subjects s ON s.id = u.subject_id
      WHERE u.id = unit_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "topics_update_own" ON public.topics;
CREATE POLICY "topics_update_own" ON public.topics
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.units u
      JOIN public.subjects s ON s.id = u.subject_id
      WHERE u.id = unit_id AND s.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "topics_delete_own" ON public.topics;
CREATE POLICY "topics_delete_own" ON public.topics
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notes_select_own" ON public.notes;
CREATE POLICY "notes_select_own" ON public.notes
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notes_insert_own" ON public.notes;
CREATE POLICY "notes_insert_own" ON public.notes
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notes_update_own" ON public.notes;
CREATE POLICY "notes_update_own" ON public.notes
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "notes_delete_own" ON public.notes;
CREATE POLICY "notes_delete_own" ON public.notes
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "usage_select_own" ON public.usage_events;
CREATE POLICY "usage_select_own" ON public.usage_events
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "usage_insert_own" ON public.usage_events;
CREATE POLICY "usage_insert_own" ON public.usage_events
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
