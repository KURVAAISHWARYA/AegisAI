/*
# Create issues table for IssueMate

1. New Tables
- `issues`: submitted bug reports plus their investigation results.
  - `id` (uuid, primary key) — unique issue identifier.
  - `title` (text, not null) — short issue title.
  - `description` (text) — free-form bug description.
  - `expected_behaviour`, `actual_behaviour` (text) — reporter's description of expected vs actual behaviour.
  - `language`, `technology`, `version`, `os` (text) — extracted/entered technical environment details.
  - `error_message` (text) — error text pasted by the reporter.
  - `steps_to_reproduce` (text) — reproduction steps.
  - `logs` (text) — optional logs or notes (treated as untrusted text, never executed).
  - `reporter_name` (text) — display name of the reporter (optional).
  - `status` (text, not null, default 'new') — new | needs_info | investigating | ready | resolved.
  - `priority` (text) — suggested priority from the priority assistant (low | medium | high | urgent | null).
  - `priority_reason` (text) — human-readable reasoning for the suggested priority.
  - `category` (text) — issue category (bug, crash, performance, ...).
  - `summary` (text) — AI generated structured summary.
  - `analysis` (jsonb) — full investigation result (missing info, questions, similar issues, research, hypotheses).
  - `analysis_mode` (text) — 'live' or 'demo', records whether the analysis came from real APIs or labelled demo data.
  - `is_demo` (boolean, default false) — marks rows seeded as demonstration data.
  - `created_at`, `updated_at` (timestamptz).

2. Security
- Enable RLS on `issues`.
- This is a single-tenant app with no sign-in, so policies target `anon, authenticated`.
- Four separate policies: SELECT, INSERT, UPDATE, DELETE.
- Grants: SELECT, INSERT, UPDATE, DELETE on the table to `anon`, `authenticated` and `service_role`.

3. Notes
- No destructive operations. Safe to re-run.
*/

CREATE TABLE IF NOT EXISTS issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  expected_behaviour text,
  actual_behaviour text,
  language text,
  technology text,
  version text,
  os text,
  error_message text,
  steps_to_reproduce text,
  logs text,
  reporter_name text,
  status text NOT NULL DEFAULT 'new',
  priority text,
  priority_reason text,
  category text,
  summary text,
  analysis jsonb,
  analysis_mode text,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE issues ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON issues TO anon, authenticated, service_role;

DROP POLICY IF EXISTS " Anyone can read issues" ON issues;
CREATE POLICY "Anyone can read issues"
ON issues FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Anyone can submit issues" ON issues;
CREATE POLICY "Anyone can submit issues"
ON issues FOR INSERT
TO anon, authenticated
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can update issues" ON issues;
CREATE POLICY "Anyone can update issues"
ON issues FOR UPDATE
TO anon, authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Anyone can delete issues" ON issues;
CREATE POLICY "Anyone can delete issues"
ON issues FOR DELETE
TO anon, authenticated
USING (true);
