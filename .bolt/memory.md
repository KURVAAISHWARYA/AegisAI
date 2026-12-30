# Project memory

## Product intent & audience

- IssueMate: AI-assisted issue triage for open-source maintainers, built for a 36-hour hackathon MVP.
- Core workflow: contributor submits an issue → Nebius analyzes + generates follow-up questions → Tavily retrieves docs/known issues → Nebius evaluates evidence → structured investigation report (facts vs. hypotheses).
- Audience: developers and OSS maintainers; maintainer dashboard for triage, prioritization, and investigation history.
- Differentiators to surface in UI: context-aware questions, evidence-before-explanations, explainable similarity (not just scores), facts/hypotheses separation, reasoned priority recommendations.

## Brand personality & voice

- Professional developer-tool tone (GitHub/Linear/Vercel inspiration); precise, credible, no hype.
- Honesty is a product value: never present AI output as confirmed fact; demo data must be clearly labelled; missing API keys surface explicit setup messages instead of fake results.

## Visual design & UX direction

- Clean, minimal SaaS aesthetic; subtle borders/shadows, consistent spacing, clear hierarchy; avoid heavy gradients and gratuitous animation.
- Light and dark theme support (theme toggle lives in Settings).
- Lucide React icons throughout, including logos; `@/` path alias for all project imports.
- Pages implemented: Landing, Dashboard (stats cards + recent reports), Submit Issue, Issue Investigation, Issues list, Maintainer triage view, Settings (integration status + theme).
- Dashboard metrics: total issues, needs-more-info, potential duplicates, ready-for-investigation, high-priority; filters by status, priority, technology, category.
- Investigation view: AI summary, missing info, dynamic follow-up questions (multi-round, answers persisted), similar issues with shared signs/differences, Tavily research with source links, evidence/hypothesis dashboard with confidence levels, priority suggestion with reasoning.
- Loading indicators and error handling on all async paths; responsive desktop/mobile.

## Decisions, constraints & rationale

- Stack: Vite + React + TypeScript, Tailwind, react-router-dom; Supabase/Postgres for persistent issue storage; server-side edge function as the secure backend layer for Nebius + Tavily (keys never in frontend).
- Nebius is mandatory for analysis/questions/comparison/reasoning; Tavily mandatory for external research — both integrated live, no mocked API responses.
- Missing credentials → clear per-key setup messaging in-app (Settings shows integration status) rather than simulated results.
- All synthetic data (10 demo issues, incl. the "database crash after library update" demo scenario) explicitly labelled as demonstration data.
- No execution of user-submitted code; input validated server-side.
- Typecheck and build pass; README documents setup, env vars (NEBIUS_API_KEY, TAVILY_API_KEY), folder structure, and integration explanations.
- Working now: full pipeline structure, submission persistence, filters/stats, follow-up question rounds, evidence reporting, priority assistant.

## Open questions & assumptions

- NEBIUS_API_KEY and TAVILY_API_KEY are not yet configured on the deployment; all AI features are pending live verification once secrets are added.
- Priority suggestion logic and similarity ranking unverified against live API behavior until keys are set.
- Remaining work: end-to-end testing of the full demo scenario with live APIs; possible tuning of similarity comparison prompts.
- Assumes Supabase secrets storage is the intended place for the two API keys.