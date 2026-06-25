-- ============================================================
-- QUESTION BANK TAXONOMY + AI IMPORT UPGRADE
-- Run this in Supabase SQL Editor on the existing database.
-- It does not drop existing data.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Ordered subject master table.
CREATE TABLE IF NOT EXISTS public.question_subjects (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name        TEXT NOT NULL UNIQUE,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Ordered topic/chapter table under a subject.
CREATE TABLE IF NOT EXISTS public.question_topics (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  subject_id  UUID NOT NULL REFERENCES public.question_subjects(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, name)
);

-- 3. One row per PDF/CSV import. Useful for audit, retry, and deletion later.
CREATE TABLE IF NOT EXISTS public.question_import_batches (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  subject_id      UUID REFERENCES public.question_subjects(id) ON DELETE SET NULL,
  topic_id        UUID REFERENCES public.question_topics(id) ON DELETE SET NULL,
  file_name       TEXT,
  file_type       TEXT CHECK (file_type IN ('pdf', 'csv')),
  ai_provider     TEXT NOT NULL DEFAULT 'gemini',
  ai_model        TEXT,
  status          TEXT NOT NULL DEFAULT 'draft'
                    CHECK (status IN ('draft', 'extracting', 'reviewed', 'saved', 'failed')),
  error_message   TEXT,
  imported_count  INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Keep existing question_bank text columns for current app compatibility,
--    and add nullable normalized references for future stricter filtering.
ALTER TABLE public.question_bank
  ADD COLUMN IF NOT EXISTS subject_id UUID REFERENCES public.question_subjects(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS topic_id UUID REFERENCES public.question_topics(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS import_batch_id UUID REFERENCES public.question_import_batches(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS difficulty TEXT CHECK (difficulty IS NULL OR difficulty IN ('easy', 'medium', 'hard')),
  ADD COLUMN IF NOT EXISTS source_file_name TEXT,
  ADD COLUMN IF NOT EXISTS ai_model TEXT,
  ADD COLUMN IF NOT EXISTS raw_ai_json JSONB;

CREATE INDEX IF NOT EXISTS idx_question_topics_subject_id
  ON public.question_topics(subject_id);

CREATE INDEX IF NOT EXISTS idx_question_bank_subject_lesson
  ON public.question_bank(subject, lesson);

CREATE INDEX IF NOT EXISTS idx_question_bank_taxonomy_ids
  ON public.question_bank(subject_id, topic_id);

CREATE INDEX IF NOT EXISTS idx_question_bank_import_batch_id
  ON public.question_bank(import_batch_id);

-- 5. Seed standard JEE/NEET subjects.
INSERT INTO public.question_subjects (name, sort_order)
VALUES
  ('Physics', 10),
  ('Chemistry', 20),
  ('Mathematics', 30),
  ('Biology', 40)
ON CONFLICT (name) DO UPDATE SET sort_order = EXCLUDED.sort_order;

-- 6. Backfill subjects/topics from already imported questions.
INSERT INTO public.question_subjects (name, sort_order)
SELECT DISTINCT subject, 100
FROM public.question_bank
WHERE subject IS NOT NULL AND btrim(subject) <> ''
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.question_topics (subject_id, name, sort_order)
SELECT DISTINCT s.id, qb.lesson, 100
FROM public.question_bank qb
JOIN public.question_subjects s ON s.name = qb.subject
WHERE qb.lesson IS NOT NULL AND btrim(qb.lesson) <> ''
ON CONFLICT (subject_id, name) DO NOTHING;

UPDATE public.question_bank qb
SET
  subject_id = s.id,
  topic_id = t.id
FROM public.question_subjects s
JOIN public.question_topics t ON t.subject_id = s.id
WHERE qb.subject = s.name
  AND qb.lesson = t.name
  AND (qb.subject_id IS NULL OR qb.topic_id IS NULL);

-- 7. Updated-at triggers for new tables.
DROP TRIGGER IF EXISTS question_subjects_updated_at ON public.question_subjects;
CREATE TRIGGER question_subjects_updated_at
  BEFORE UPDATE ON public.question_subjects
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS question_topics_updated_at ON public.question_topics;
CREATE TRIGGER question_topics_updated_at
  BEFORE UPDATE ON public.question_topics
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS question_import_batches_updated_at ON public.question_import_batches;
CREATE TRIGGER question_import_batches_updated_at
  BEFORE UPDATE ON public.question_import_batches
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 8. RLS for taxonomy and import tracking.
ALTER TABLE public.question_subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_import_batches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "question_subjects: authenticated read" ON public.question_subjects;
CREATE POLICY "question_subjects: authenticated read"
  ON public.question_subjects FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "question_subjects: admin write" ON public.question_subjects;
CREATE POLICY "question_subjects: admin write"
  ON public.question_subjects FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "question_topics: authenticated read" ON public.question_topics;
CREATE POLICY "question_topics: authenticated read"
  ON public.question_topics FOR SELECT
  USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "question_topics: admin write" ON public.question_topics;
CREATE POLICY "question_topics: admin write"
  ON public.question_topics FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "question_import_batches: admin read" ON public.question_import_batches;
CREATE POLICY "question_import_batches: admin read"
  ON public.question_import_batches FOR SELECT
  USING (public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "question_import_batches: admin write" ON public.question_import_batches;
CREATE POLICY "question_import_batches: admin write"
  ON public.question_import_batches FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');
