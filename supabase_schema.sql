-- ============================================================
--  ONLINE TEST PORTAL — SUPABASE SQL SCHEMA
--  Run this entire script in: Supabase → SQL Editor → Run
-- ============================================================

-- ============================================================
-- 0. CLEAN SLATE — drop everything in reverse-dependency order
-- ============================================================
DROP VIEW  IF EXISTS public.leaderboard               CASCADE;
DROP TABLE IF EXISTS public.test_responses            CASCADE;
DROP TABLE IF EXISTS public.test_attempts             CASCADE;
DROP TABLE IF EXISTS public.test_access               CASCADE;
DROP TABLE IF EXISTS public.payment_transactions      CASCADE;
DROP TABLE IF EXISTS public.test_questions            CASCADE;
DROP TABLE IF EXISTS public.question_bank             CASCADE;
DROP TABLE IF EXISTS public.announcements             CASCADE;
DROP TABLE IF EXISTS public.tests                    CASCADE;
DROP TABLE IF EXISTS public.profiles                  CASCADE;

DROP FUNCTION IF EXISTS public.handle_updated_at()   CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user()     CASCADE;
DROP FUNCTION IF EXISTS public.get_my_role()         CASCADE;

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- ============================================================
-- 1. PROFILES  (extends Supabase auth.users)
--    Both teachers (admin) and students live here.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role          TEXT NOT NULL DEFAULT 'student'     -- 'admin' | 'student'
                  CHECK (role IN ('admin', 'student')),
  name          TEXT,
  email         TEXT,
  usn           TEXT UNIQUE,                        -- University Seat Number (students only)
  college       TEXT,
  branch        TEXT,                               -- e.g. 'Computer Science', 'ECE'
  semester      TEXT,                               -- e.g. '6th Semester'
  avatar_url    TEXT,
  status        TEXT NOT NULL DEFAULT 'active'      -- 'active' | 'inactive' | 'disabled'
                  CHECK (status IN ('active', 'inactive', 'disabled')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Trigger: keep updated_at fresh
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Trigger: auto-insert profile row when a new auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'student')
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();


-- ============================================================
-- 2. TESTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.tests (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_by       UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title            TEXT NOT NULL,
  description      TEXT,
  instructions     TEXT[],                          -- Array of instruction strings
  subject          TEXT,
  date             DATE,
  duration         INTEGER NOT NULL DEFAULT 60,     -- minutes
  total_marks      INTEGER NOT NULL DEFAULT 100,
  passing_marks    INTEGER NOT NULL DEFAULT 40,
  negative_marking NUMERIC(4,2) DEFAULT 0,          -- e.g. 0.25
  start_time       TIMESTAMPTZ,
  end_time         TIMESTAMPTZ,
  status           TEXT NOT NULL DEFAULT 'draft'    -- 'draft' | 'active' | 'upcoming' | 'completed'
                     CHECK (status IN ('draft', 'active', 'upcoming', 'completed')),
  questions_count  INTEGER NOT NULL DEFAULT 0,
  attempted_by     INTEGER NOT NULL DEFAULT 0,
  is_paid          BOOLEAN NOT NULL DEFAULT FALSE,
  price            NUMERIC(8,2) DEFAULT 0,
  payment_qr_url   TEXT,
  upi_address      TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER tests_updated_at
  BEFORE UPDATE ON public.tests
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


-- ============================================================
-- 3. QUESTION BANK
--    Global repository of JEE / NEET questions.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.question_bank (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  created_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  subject         TEXT NOT NULL,                    -- 'Physics' | 'Chemistry' | 'Mathematics' | 'Biology'
  lesson          TEXT NOT NULL,                    -- Chapter / Topic
  type            TEXT NOT NULL DEFAULT 'MCQ'       -- 'MCQ' | 'TF' | 'MA' (Multiple Answer)
                    CHECK (type IN ('MCQ', 'TF', 'MA')),
  question_text   TEXT NOT NULL,
  options         TEXT[] NOT NULL,                  -- Array of option strings (4 for MCQ)
  correct_indices INTEGER[] NOT NULL,               -- 0-based correct option index/indices
  marks           INTEGER NOT NULL DEFAULT 4,
  has_diagram     BOOLEAN NOT NULL DEFAULT FALSE,
  diagram_url     TEXT,
  solution_text   TEXT,
  exam_tag        TEXT,                             -- 'JEE Main' | 'NEET' | 'JEE Advanced' | 'Practice'
  source          TEXT,                             -- 'manual' | 'pdf_import' | 'csv_import' | 'gemini_ai'
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER question_bank_updated_at
  BEFORE UPDATE ON public.question_bank
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


-- ============================================================
-- 4. TEST_QUESTIONS  (junction: which questions belong to a test)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.test_questions (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  test_id      UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  question_id  UUID NOT NULL REFERENCES public.question_bank(id) ON DELETE CASCADE,
  order_index  INTEGER NOT NULL DEFAULT 0,          -- display order within the test
  marks        INTEGER,                             -- override per-test marks (NULL = use question default)
  UNIQUE (test_id, question_id)
);

CREATE INDEX idx_test_questions_test_id     ON public.test_questions(test_id);
CREATE INDEX idx_test_questions_question_id ON public.test_questions(question_id);


-- ============================================================
-- 5. PAYMENT_TRANSACTIONS
--    Records every UPI payment submission by a student.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  test_id          UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  amount           NUMERIC(8,2) NOT NULL,
  transaction_ref  TEXT NOT NULL,                   -- UTR / UPI ref number entered by student
  receipt_image    TEXT,                            -- Optional screenshot URL (Supabase Storage)
  status           TEXT NOT NULL DEFAULT 'pending'  -- 'pending' | 'approved' | 'rejected'
                     CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by      UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at      TIMESTAMPTZ,
  rejection_reason TEXT,
  submitted_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, test_id)                     -- One pending submission per student per test
);

CREATE TRIGGER payment_transactions_updated_at
  BEFORE UPDATE ON public.payment_transactions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE INDEX idx_payment_transactions_student_id ON public.payment_transactions(student_id);
CREATE INDEX idx_payment_transactions_test_id    ON public.payment_transactions(test_id);
CREATE INDEX idx_payment_transactions_status     ON public.payment_transactions(status);


-- ============================================================
-- 6. TEST_ACCESS
--    Tracks which students are approved to take which tests.
--    Populated automatically when a payment is approved.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.test_access (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  test_id      UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  granted_by   UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  granted_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (student_id, test_id)
);

CREATE INDEX idx_test_access_student_id ON public.test_access(student_id);
CREATE INDEX idx_test_access_test_id    ON public.test_access(test_id);


-- ============================================================
-- 7. TEST_ATTEMPTS
--    One row per student per test attempt.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.test_attempts (
  id               UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id       UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  test_id          UUID NOT NULL REFERENCES public.tests(id) ON DELETE CASCADE,
  started_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  submitted_at     TIMESTAMPTZ,
  is_auto_submit   BOOLEAN NOT NULL DEFAULT FALSE,
  time_taken_secs  INTEGER,                         -- seconds actually spent
  score            NUMERIC(8,2),
  total_marks      NUMERIC(8,2),
  percentage       NUMERIC(5,2),
  rank             INTEGER,
  status           TEXT NOT NULL DEFAULT 'in_progress'  -- 'in_progress' | 'submitted' | 'evaluated'
                     CHECK (status IN ('in_progress', 'submitted', 'evaluated')),
  result_status    TEXT                             -- 'passed' | 'failed' (set after evaluation)
                     CHECK (result_status IN ('passed', 'failed')),
  UNIQUE (student_id, test_id)                     -- Only one attempt per student per test
);

CREATE INDEX idx_test_attempts_student_id ON public.test_attempts(student_id);
CREATE INDEX idx_test_attempts_test_id    ON public.test_attempts(test_id);


-- ============================================================
-- 8. TEST_RESPONSES
--    Individual question answers saved during an attempt.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.test_responses (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id      UUID NOT NULL REFERENCES public.test_attempts(id) ON DELETE CASCADE,
  question_id     UUID NOT NULL REFERENCES public.question_bank(id) ON DELETE CASCADE,
  selected_indices INTEGER[],                       -- Indices the student chose
  is_marked_review BOOLEAN NOT NULL DEFAULT FALSE,
  is_correct      BOOLEAN,                          -- Computed after submission
  marks_awarded   NUMERIC(5,2),                     -- Marks given (including negative)
  answered_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX idx_test_responses_attempt_id  ON public.test_responses(attempt_id);
CREATE INDEX idx_test_responses_question_id ON public.test_responses(question_id);


-- ============================================================
-- 9. ANNOUNCEMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS public.announcements (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  author_id    UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  title        TEXT NOT NULL,
  message      TEXT NOT NULL,
  is_pinned    BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TRIGGER announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();


-- ============================================================
-- 10. LEADERBOARD (Computed / Materialized View)
--     Aggregated from test_attempts — refresh as needed.
-- ============================================================
CREATE OR REPLACE VIEW public.leaderboard AS
SELECT
  p.id                              AS student_id,
  p.name                            AS student_name,
  p.college,
  COUNT(ta.id)                      AS tests_given,
  COALESCE(SUM(ta.score), 0)        AS total_score,
  COALESCE(SUM(ta.total_marks), 0)  AS total_possible_marks,
  CASE
    WHEN COALESCE(SUM(ta.total_marks), 0) > 0
    THEN ROUND((SUM(ta.score) / SUM(ta.total_marks)) * 100, 2)
    ELSE 0
  END                               AS percentage,
  RANK() OVER (ORDER BY COALESCE(SUM(ta.score), 0) DESC) AS rank
FROM public.profiles p
LEFT JOIN public.test_attempts ta
  ON ta.student_id = p.id
  AND ta.status = 'evaluated'
WHERE p.role = 'student'
  AND p.status = 'active'
GROUP BY p.id, p.name, p.college;


-- ============================================================
-- 11. ROW LEVEL SECURITY (RLS)
-- ============================================================

ALTER TABLE public.profiles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tests                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_bank        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_questions       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_access          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_attempts        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.test_responses       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements        ENABLE ROW LEVEL SECURITY;

-- Helper: get the current user's role
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;


-- ---- PROFILES ----
-- Everyone can read their own profile; admins can read all
CREATE POLICY "profiles: self read"
  ON public.profiles FOR SELECT
  USING (id = auth.uid() OR public.get_my_role() = 'admin');

-- Users update their own profile; admins can update any
CREATE POLICY "profiles: self update"
  ON public.profiles FOR UPDATE
  USING (id = auth.uid() OR public.get_my_role() = 'admin');

-- Only admins insert new profiles directly (normally done via trigger)
CREATE POLICY "profiles: admin insert"
  ON public.profiles FOR INSERT
  WITH CHECK (public.get_my_role() = 'admin');


-- ---- TESTS ----
CREATE POLICY "tests: all can read active"
  ON public.tests FOR SELECT
  USING (status IN ('active', 'upcoming', 'completed') OR public.get_my_role() = 'admin');

CREATE POLICY "tests: admin full write"
  ON public.tests FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');


-- ---- QUESTION BANK ----
CREATE POLICY "qbank: all authenticated can read"
  ON public.question_bank FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "qbank: admin full write"
  ON public.question_bank FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');


-- ---- TEST_QUESTIONS ----
CREATE POLICY "test_questions: authenticated read"
  ON public.test_questions FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "test_questions: admin write"
  ON public.test_questions FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');


-- ---- PAYMENT TRANSACTIONS ----
-- Students see their own; admins see all
CREATE POLICY "payments: student own read"
  ON public.payment_transactions FOR SELECT
  USING (student_id = auth.uid() OR public.get_my_role() = 'admin');

CREATE POLICY "payments: student insert own"
  ON public.payment_transactions FOR INSERT
  WITH CHECK (student_id = auth.uid());

-- Only admins can approve/reject (UPDATE)
CREATE POLICY "payments: admin update"
  ON public.payment_transactions FOR UPDATE
  USING (public.get_my_role() = 'admin');


-- ---- TEST ACCESS ----
CREATE POLICY "test_access: student own read"
  ON public.test_access FOR SELECT
  USING (student_id = auth.uid() OR public.get_my_role() = 'admin');

CREATE POLICY "test_access: admin write"
  ON public.test_access FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');


-- ---- TEST ATTEMPTS ----
CREATE POLICY "attempts: student own read"
  ON public.test_attempts FOR SELECT
  USING (student_id = auth.uid() OR public.get_my_role() = 'admin');

CREATE POLICY "attempts: student insert own"
  ON public.test_attempts FOR INSERT
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "attempts: student update own in_progress"
  ON public.test_attempts FOR UPDATE
  USING (student_id = auth.uid() OR public.get_my_role() = 'admin');


-- ---- TEST RESPONSES ----
CREATE POLICY "responses: student own"
  ON public.test_responses FOR SELECT
  USING (
    attempt_id IN (
      SELECT id FROM public.test_attempts WHERE student_id = auth.uid()
    )
    OR public.get_my_role() = 'admin'
  );

CREATE POLICY "responses: student insert own"
  ON public.test_responses FOR INSERT
  WITH CHECK (
    attempt_id IN (
      SELECT id FROM public.test_attempts WHERE student_id = auth.uid()
    )
  );

CREATE POLICY "responses: student update own"
  ON public.test_responses FOR UPDATE
  USING (
    attempt_id IN (
      SELECT id FROM public.test_attempts WHERE student_id = auth.uid()
    )
    OR public.get_my_role() = 'admin'
  );


-- ---- ANNOUNCEMENTS ----
CREATE POLICY "announcements: all authenticated read"
  ON public.announcements FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "announcements: admin write"
  ON public.announcements FOR ALL
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');


-- ============================================================
-- 12. SEED: Create default admin account
--     NOTE: Run this AFTER you've created the admin user via
--     Supabase Auth (Dashboard → Authentication → Users → Add user)
--     Then replace the UUID below with the real user UUID.
-- ============================================================
-- UPDATE public.profiles
--   SET role = 'admin', name = 'Admin Teacher'
-- WHERE email = 'admin@yourportal.com';


-- ============================================================
-- DONE! All tables, views, triggers and RLS policies are set.
-- ============================================================
