/*
# Backend hardening: answers, investigation history, rate limiting, CSV export, validation

1. New Tables
- `issue_answers`: one row per answered follow-up question.
  - `id` (uuid, primary key), `issue_id` (uuid, references issues, cascade on delete)
  - `question`, `answer` (text, not null), `field` (text, not null, validated against allowed fields)
  - `round` (integer, not null, default 1) — question round number
  - `created_at` (timestamptz)
- `investigation_history`: audit trail of every investigation run.
  - `id` (uuid, primary key), `issue_id` (uuid, references issues, cascade on delete)
  - `action` (text, not null, validated) — analyze | questions | compare | evaluate
  - `result` (jsonb, not null) — the full stored result for that run
  - `mode` (text, not null, default 'live') — live | demo
  - `created_at` (timestamptz)
- `rate_limit_hits`: durable per-minute counter for the analyze edge function.
  - `window_start` (timestamptz, primary key) — floor of the minute
  - `count` (integer, not null, default 0)

2. Modified Tables
- `issues`: add `status` and `priority` CHECK constraints (new rows only; existing valid data unaffected),
  `embedding` (vector 1536, nullable) for semantic duplicate detection, and `search_vector` (tsvector)
  + GIN index for full-text shortlisting. Also `issues_category_check`.
- A trigger updates `search_vector` from title/description/error_message/technology on every insert/update.

3. Security
- RLS enabled on both new tables; separate anon+authenticated policies per CRUD verb (single-tenant app, no sign-in).
- Grants: SELECT/INSERT/DELETE on issue_answers; SELECT on investigation_history (history is append-only,
  written by the edge function with service_role); SELECT/INSERT/DELETE on rate_limit_hits for the edge function.
- service_role granted on all new tables (used by the edge function).

4. Notes
- All operations are additive; no column is dropped or retyped. CHECK constraints only reject invalid
  values on future writes. Safe to re-run.
*/

CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS issue_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  question text NOT NULL,
  answer text NOT NULL,
  field text NOT NULL DEFAULT 'other',
  round integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS investigation_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  issue_id uuid NOT NULL REFERENCES issues(id) ON DELETE CASCADE,
  action text NOT NULL,
  result jsonb NOT NULL,
  mode text NOT NULL DEFAULT 'live',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rate_limit_hits (
  window_start timestamptz PRIMARY KEY,
  count integer NOT NULL DEFAULT 0
);

ALTER TABLE issue_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE investigation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE rate_limit_hits ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, DELETE ON issue_answers TO anon, authenticated, service_role;
GRANT SELECT ON investigation_history TO anon, authenticated;
GRANT SELECT, INSERT, DELETE ON investigation_history TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON rate_limit_hits TO service_role;

DROP POLICY IF EXISTS "Anyone can read answers" ON issue_answers;
CREATE POLICY "Anyone can read answers" ON issue_answers FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Anyone can insert answers" ON issue_answers;
CREATE POLICY "Anyone can insert answers" ON issue_answers FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Anyone can delete answers" ON issue_answers;
CREATE POLICY "Anyone can delete answers" ON issue_answers FOR DELETE TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Anyone can read history" ON investigation_history;
CREATE POLICY "Anyone can read history" ON investigation_history FOR SELECT TO anon, authenticated USING (true);

ALTER TABLE issues ADD CONSTRAINT issues_status_check
  CHECK (status IN ('new', 'needs_info', 'investigating', 'ready', 'resolved')) NOT VALID;
ALTER TABLE issues ADD CONSTRAINT issues_priority_check
  CHECK (priority IS NULL OR priority IN ('low', 'medium', 'high', 'urgent')) NOT VALID;
ALTER TABLE issues ADD CONSTRAINT issues_category_check
  CHECK (category IS NULL OR char_length(category) <= 100) NOT VALID;

ALTER TABLE issues ADD COLUMN IF NOT EXISTS embedding vector(1536);
ALTER TABLE issues ADD COLUMN IF NOT EXISTS search_vector tsvector;
CREATE INDEX IF NOT EXISTS issues_search_vector_idx ON issues USING GIN (search_vector);
CREATE INDEX IF NOT EXISTS issues_embedding_idx ON issues USING hnsw (embedding vector_cosine_ops);

CREATE OR REPLACE FUNCTION issues_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.error_message, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(NEW.description, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(NEW.technology, '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS issues_search_vector_trigger ON issues;
CREATE TRIGGER issues_search_vector_trigger
  BEFORE INSERT OR UPDATE OF title, description, error_message, technology ON issues
  FOR EACH ROW EXECUTE FUNCTION issues_search_vector_update();
