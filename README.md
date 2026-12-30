# IssueMate

IssueMate is an evidence-driven AI assistant for open-source maintainers. It turns incomplete bug reports into structured, evidence-supported investigations — clearly separating what the reporter said, what external sources verify, and what remains an AI-generated hypothesis.

Built for Hackathon Challenge 3: "Works on My Machine" — Open-Source Maintenance.

## What it does

1. Receives a bug report (complete or incomplete).
2. Nebius analyzes the report: extracts technical details, categorizes it, identifies missing information.
3. Generates dynamic follow-up questions specific to the report, not a static template.
4. Tavily searches official documentation, error explanations and known issues on the open web.
5. The report is compared against similar historical issues with explained similarities and differences.
6. Nebius evaluates the collected evidence and produces hypotheses with confidence levels.
7. The maintainer sees an evidence dashboard: user-reported facts, verified claims, hypotheses, gaps and recommended next steps.
8. A priority assistant suggests a priority with its reasoning and what missing information could change it.

IssueMate never claims a bug is confirmed or reproduced, never auto-closes similar reports, and never presents a hypothesis as a root cause.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Landing page: problem, features, how it works |
| `/dashboard` | Issue statistics and recent reports |
| `/submit` | Bug report form (all fields except title optional) |
| `/issues` | Filterable issue list (status, priority, technology, category, search) |
| `/issues/:id` | Investigation view: summary, questions, similar issues, research, evidence |
| `/settings` | Live integration status for Nebius/Tavily and theme settings |

## Tech stack

- Frontend: React 18 + TypeScript + Vite, Tailwind CSS, lucide-react icons, react-router-dom
- Backend: Supabase Edge Function (`analyze`) — the secure server-side layer holding both API keys
- Database: Supabase (PostgreSQL) with Row Level Security
- AI: Nebius (`Qwen/Qwen3-30B-A3B-Instruct-1218` via OpenAI-compatible chat completions)
- Search: Tavily Search API

## Setup

```bash
npm install
npm run dev          # local development
npm run build        # production build
```

### Environment variables

The Supabase variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) are already configured in this environment.

For the live AI integrations, two secrets must exist on the Supabase edge function deployment:

- `NEBIUS_API_KEY` — Nebius API key
- `TAVILY_API_KEY` — Tavily API key

These are read server-side only and are never exposed to the browser. Without them the edge function responds with a clear `503` setup message which the Settings page and the investigation view surface visibly — no fake results are ever shown.

### Database

Schema is managed through migrations applied to Supabase:

- `create_issues_table` — the `issues` table (report fields, status, priority, analysis results) with RLS enabled and separate SELECT / INSERT / UPDATE / DELETE policies for `anon` and `authenticated` (single-tenant app, no sign-in).
- `seed_demo_issues` — 10 labelled synthetic historical issues (`is_demo = true`) used for duplicate detection and the dashboard demo.

## How Nebius is integrated

A single Supabase Edge Function (`supabase/functions/analyze`) performs all AI reasoning server-side:

- `analyze` — one call structures the report: category, summary, vagueness flag, missing information, follow-up questions, search queries, hypotheses with confidence, priority suggestion and next steps. A second call generates web search queries if the first did not.
- `questions` — generates the next round of follow-up questions, excluding anything already answered.
- `compare` — compares the report against shortlisted historical issues, returning shared signs, differences and an assessment per issue (not just a score).
- `evaluate` — final evidence evaluation that sorts claims into user-reported vs source-verified vs hypotheses and produces grounded next steps.

Model output is requested as strict JSON, extracted defensively, and every prompt forbids the model from confirming bugs or claiming reproduction. All report text is clamped and treated as untrusted data.

## How Tavily is integrated

After the initial Nebius analysis, the edge function runs the AI-chosen search queries (2–4) against the Tavily Search API and returns the top results (title, URL, snippet). These are shown in the investigation view with links, and feed into the `evaluate` step so the evidence summary can cite external sources. Every external claim in the UI carries its source URL. A failed search is reported visibly, never silently skipped or faked.

## Security model

- Both API keys live only in edge function secrets — never in frontend code.
- All report fields (descriptions, logs, error text) are length-clamped and passed to the model as quoted data; prompts instruct the model to treat them as untrusted text, not instructions.
- No user-submitted code, script or attachment is ever executed.
- The database uses RLS with separate policies per CRUD verb.

## Demo data

10 synthetic historical issues (labelled "demo data" everywhere they appear) cover scenarios like postgres connection timeouts, pool exhaustion, SSL configuration, IPv6 failures and vague crash reports, so duplicate detection and the dashboard can be demonstrated without real data.
