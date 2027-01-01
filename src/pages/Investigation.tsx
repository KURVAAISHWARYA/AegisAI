import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  Loader2, ArrowLeft, Sparkles, MessageCircleQuestion, GitCompare, Globe,
  FlaskConical, ListChecks, AlertTriangle, User, CheckCircle2, RefreshCw,
  Trash2, ChevronDown, ChevronRight, CircleHelp, ExternalLink, ShieldCheck, Search,
} from 'lucide-react';
import type { Hypothesis, Issue, InvestigationResult } from '@/types';
import {
  compareIssues, deleteIssue, fetchHistory, fetchIssues, fetchSimilarCandidates, generateMoreQuestions,
  runInvestigation, reEvaluateEvidence, saveAnswers, recordHistory,
} from '@/lib/api';
import { ErrorBanner, PageHeader, Spinner } from '@/components/ui';
import { StatusSelect, PrioritySelect } from '@/components/IssueCard';
import { statusLabel, statusStyle, priorityStyle, timeAgo, shortlistSimilar, type SimilarCandidate } from '@/lib/utils';
import type { HistoryEntry } from '@/lib/api';
import { History as HistoryIcon } from 'lucide-react';

const CONFIDENCE_STYLES: Record<string, string> = {
  low: 'bg-surface-200 text-surface-700 dark:bg-surface-800 dark:text-surface-300',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  high: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
};

const EVIDENCE_LABEL_STYLES: Record<string, string> = {
  user: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  verified: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  hypothesis: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
  unverified: 'bg-surface-200 text-surface-600 dark:bg-surface-800 dark:text-surface-400',
};

function EvidenceLabel({ kind }: { kind: 'user' | 'verified' | 'hypothesis' | 'unverified' }) {
  const labels = {
    user: 'User reported',
    verified: 'Source verified',
    hypothesis: 'Possible hypothesis',
    unverified: 'Not yet verified',
  };
  return <span className={`badge ${EVIDENCE_LABEL_STYLES[kind]}`}>{labels[kind]}</span>;
}

function Section({ title, icon: Icon, children, count }: { title: string; icon: typeof Globe; children: React.ReactNode; count?: number }) {
  return (
    <section className="card p-6">
      <h2 className="flex items-center gap-2 font-semibold mb-4">
        <Icon className="h-5 w-5 text-brand-600 dark:text-brand-400" />
        {title}
        {typeof count === 'number' ? <span className="text-sm font-normal text-surface-400">({count})</span> : null}
      </h2>
      {children}
    </section>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-surface-400 dark:text-surface-500">{label}</p>
      <p className="mt-1 text-sm whitespace-pre-wrap">{value}</p>
    </div>
  );
}

function HypothesisCard({ h, index }: { h: Hypothesis; index: number }) {
  return (
    <div className="rounded-lg border border-surface-200 dark:border-surface-800 p-4 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <EvidenceLabel kind="hypothesis" />
        <span className={`badge ${CONFIDENCE_STYLES[h.confidence] ?? CONFIDENCE_STYLES.low}`}>
          {h.confidence} confidence
        </span>
        <span className="text-xs text-surface-400">Hypothesis {index + 1}</span>
      </div>
      <p className="font-medium">{h.hypothesis}</p>
      {h.supporting_evidence?.length ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-surface-400 mb-1">Supporting evidence</p>
          <ul className="list-disc list-inside text-sm space-y-0.5">
            {h.supporting_evidence.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      ) : null}
      {h.contradicting_evidence?.length ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-surface-400 mb-1">Contradicting evidence</p>
          <ul className="list-disc list-inside text-sm space-y-0.5">
            {h.contradicting_evidence.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      ) : null}
      {h.missing_information?.length ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-surface-400 mb-1">Missing information</p>
          <ul className="list-disc list-inside text-sm space-y-0.5">
            {h.missing_information.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      ) : null}
      {h.confidence_explanation ? (
        <p className="text-sm text-surface-500 dark:text-surface-400 italic">{h.confidence_explanation}</p>
      ) : null}
      {h.suggested_next_step ? (
        <p className="text-sm"><span className="font-medium">Suggested next step:</span> {h.suggested_next_step}</p>
      ) : null}
    </div>
  );
}

function QuestionForm({
  issue,
  investigation,
  onSaved,
}: {
  issue: Issue;
  investigation: InvestigationResult;
  onSaved: (issue: Issue, investigation: InvestigationResult) => void;
}) {
  const questions = investigation.analysis?.follow_up_questions ?? [];
  const answers = investigation.answers ?? [];
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const allAnswered = questions.every((_, i) => (drafts[i] ?? '').trim().length > 0);

  const submit = async () => {
    setSaving(true);
    setError(null);
    try {
      const newAnswers = questions
        .map((q, i) => ({ question: q.question, answer: (drafts[i] ?? '').trim(), field: q.field }))
        .filter((a) => a.answer);
      const updatedIssue = await saveAnswers(issue, newAnswers);
      const allAnswers = [...answers, ...newAnswers];
      onSaved(updatedIssue, { ...investigation, answers: allAnswers });
      setDrafts({});
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSaving(false);
    }
  };

  if (!questions.length) return null;

  return (
    <div className="space-y-4">
      {questions.map((q, i) => (
        <div key={i} className="rounded-lg border border-surface-200 dark:border-surface-800 p-4">
          <div className="flex items-start gap-2">
            <CircleHelp className="h-4 w-4 mt-1 shrink-0 text-brand-500" />
            <div className="flex-1">
              <p className="font-medium text-sm">{q.question}</p>
              {q.why ? <p className="text-xs text-surface-400 mt-0.5">{q.why}</p> : null}
            </div>
          </div>
          <textarea
            className="input mt-3 min-h-16"
            placeholder="Write your answer here…"
            value={drafts[i] ?? ''}
            onChange={(e) => setDrafts((d) => ({ ...d, [i]: e.target.value }))}
          />
        </div>
      ))}
      {error ? <ErrorBanner message={error} /> : null}
      <button onClick={submit} disabled={saving || !allAnswered} className="btn-primary" title={allAnswered ? '' : 'Answer every question first'}>
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircleQuestion className="h-4 w-4" />}
        Save answers and update report
      </button>
    </div>
  );
}

function ResearchList({ research, error }: { research: InvestigationResult['research']; error?: string | null }) {
  if (error && !research?.length) {
    return <p className="text-sm text-surface-500 dark:text-surface-400">{error}</p>;
  }
  if (!research?.length) return <p className="text-sm text-surface-500 dark:text-surface-400">No research collected yet.</p>;
  return (
    <div className="space-y-3">
      {error ? <p className="text-sm text-amber-600 dark:text-amber-400">{error}</p> : null}
      {research.map((r, i) => (
        <a
          key={i}
          href={r.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block rounded-lg border border-surface-200 dark:border-surface-800 p-4 hover:border-brand-400 dark:hover:border-brand-700 transition-colors"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium text-sm">{r.title}</p>
            <ExternalLink className="h-4 w-4 shrink-0 text-surface-400" />
          </div>
          <p className="mt-1 text-xs text-brand-600 dark:text-brand-400 break-all">{r.url}</p>
          {r.content ? <p className="mt-2 text-sm text-surface-500 dark:text-surface-400 line-clamp-3">{r.content}</p> : null}
        </a>
      ))}
    </div>
  );
}

function ComparisonList({ comparisons }: { comparisons: NonNullable<InvestigationResult['comparisons']> }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!comparisons.length) {
    return <p className="text-sm text-surface-500 dark:text-surface-400">No similar historical issues were found.</p>;
  }
  return (
    <div className="space-y-3">
      {comparisons.map((c, i) => {
        const isOpen = open === i;
        return (
          <div key={c.id} className="rounded-lg border border-surface-200 dark:border-surface-800">
            <button
              onClick={() => setOpen(isOpen ? null : i)}
              className="w-full flex items-center justify-between gap-3 p-4 text-left"
            >
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{c.title}</p>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="h-1.5 w-24 rounded-full bg-surface-200 dark:bg-surface-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${(c.similarity ?? 0) >= 70 ? 'bg-red-500' : (c.similarity ?? 0) >= 40 ? 'bg-amber-500' : 'bg-brand-500'}`}
                      style={{ width: `${Math.min(100, c.similarity ?? 0)}%` }}
                    />
                  </div>
                  <span className="text-xs text-surface-400">{c.similarity}% similar</span>
                </div>
              </div>
              {isOpen ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
            </button>
            {isOpen ? (
              <div className="px-4 pb-4 space-y-3 text-sm">
                {c.shared_signs?.length ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-surface-400 mb-1">Shared signs</p>
                    <ul className="list-disc list-inside space-y-0.5">{c.shared_signs.map((s, j) => <li key={j}>{s}</li>)}</ul>
                  </div>
                ) : null}
                {c.differences?.length ? (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-surface-400 mb-1">Differences</p>
                    <ul className="list-disc list-inside space-y-0.5">{c.differences.map((s, j) => <li key={j}>{s}</li>)}</ul>
                  </div>
                ) : null}
                {c.assessment ? <p className="text-surface-500 dark:text-surface-400">{c.assessment}</p> : null}
                <p className="text-xs text-surface-400">
                  This comparison never auto-closes an issue — it is context for the maintainer to judge.
                </p>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

export function Investigation() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation() as { state?: { autoInvestigate?: boolean } };
  const [issue, setIssue] = useState<Issue | null>(null);
  const [others, setOthers] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [investigating, setInvestigating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [moreQuestions, setMoreQuestions] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [investigation, setInvestigation] = useState<InvestigationResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchIssues()
      .then((all) => {
        if (cancelled) return;
        const current = all.find((i) => i.id === id) ?? null;
        setIssue(current);
        setOthers(all.filter((i) => i.id !== id));
        if (current?.analysis) setInvestigation(current.analysis);
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Unknown error'))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  const candidates = useMemo(() => {
    if (!issue) return [];
    return shortlistSimilar(
      {
        title: issue.title, description: issue.description ?? '', expected_behaviour: '', actual_behaviour: '',
        language: issue.language ?? '', technology: issue.technology ?? '', version: issue.version ?? '',
        os: issue.os ?? '', error_message: issue.error_message ?? '', steps_to_reproduce: issue.steps_to_reproduce ?? '',
        logs: '', reporter_name: '',
      },
      others,
      4,
    );
  }, [issue, others]);

  const loadCandidates = async (): Promise<SimilarCandidate[]> => {
    try {
      const serverCandidates = await fetchSimilarCandidates(issue);
      return serverCandidates.length ? serverCandidates : candidates;
    } catch {
      return candidates;
    }
  };

  const investigate = async () => {
    if (!issue) return;
    setInvestigating(true);
    setError(null);
    try {
      const activeCandidates = await loadCandidates();
      const result = await runInvestigation(issue, activeCandidates);
      setInvestigation(result);
      setIssue((prev) => (prev ? { ...prev, ...resultToPatch(result) } : prev));
      recordHistory(issue.id, 'analyze', result);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setInvestigating(false);
    }
  };

  const handleAutoInvestigate = async () => {
    if (location.state?.autoInvestigate && issue && !investigation) {
      await investigate();
    }
  };

  useEffect(() => {
    if (issue && !loading) handleAutoInvestigate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [issue, loading]);

  const askMore = async () => {
    if (!issue || !investigation) return;
    setMoreQuestions(true);
    setError(null);
    try {
      const updated = await generateMoreQuestions(issue, investigation);
      setInvestigation(updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setMoreQuestions(false);
    }
  };

  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const loadHistory = async () => {
    if (!issue) return;
    try {
      setHistory(await fetchHistory(issue.id));
      setShowHistory(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    }
  };

  const reEvaluate = async () => {
    if (!issue || !investigation) return;
    setEvaluating(true);
    setError(null);
    try {
      const activeCandidates = await loadCandidates();
      const updated = await reEvaluateEvidence(issue, activeCandidates);
      setInvestigation(updated);
      setIssue((prev) => (prev ? { ...prev, ...resultToPatch(updated) } : prev));
      recordHistory(issue.id, 'evaluate', updated);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setEvaluating(false);
    }
  };

  const handleDelete = async () => {
    if (!issue) return;
    if (!window.confirm('Delete this issue permanently?')) return;
    try {
      await deleteIssue(issue.id);
      window.location.assign('/issues');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error');
    }
  };

  if (loading) return <Spinner label="Loading issue…" />;
  if (!issue) {
    return (
      <div>
        <ErrorBanner message="This issue could not be found." />
        <Link to="/issues" className="btn-secondary mt-4"><ArrowLeft className="h-4 w-4" /> Back to all issues</Link>
      </div>
    );
  }

  const analysis = investigation?.analysis;
  const hypotheses = analysis?.hypotheses ?? [];
  const priority = analysis?.priority;
  const questions = analysis?.follow_up_questions ?? [];
  const answeredQuestions = investigation?.answers ?? [];

  return (
    <div className="space-y-6">
      <div>
        <Link to="/issues" className="inline-flex items-center gap-1 text-sm text-surface-500 dark:text-surface-400 hover:text-brand-600 dark:hover:text-brand-400">
          <ArrowLeft className="h-4 w-4" /> All issues
        </Link>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span className={`badge ${statusStyle(issue.status)}`}>{statusLabel(issue.status)}</span>
              {issue.priority ? <span className={`badge ${priorityStyle(issue.priority)}`}>{issue.priority} priority</span> : null}
              {issue.category ? <span className="badge bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-300">{issue.category}</span> : null}
              {issue.is_demo ? <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">demo data</span> : null}
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">{issue.title}</h1>
            <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">
              {issue.reporter_name ? `Reported by ${issue.reporter_name} · ` : ''}{timeAgo(issue.created_at)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <StatusSelect issue={issue} onChange={(s) => setIssue({ ...issue, status: s })} />
            <PrioritySelect issue={issue} onChange={(p) => setIssue({ ...issue, priority: (p.priority as Issue['priority']) ?? null, priority_reason: p.reason })} />
            <button onClick={handleDelete} className="btn-ghost text-red-600 dark:text-red-400" title="Delete issue">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {error ? <ErrorBanner message={error} onRetry={investigate} /> : null}

      {!investigation && !investigating ? (
        <div className="card p-8 text-center">
          <Sparkles className="h-8 w-8 mx-auto text-brand-500" />
          <h2 className="mt-3 text-lg font-semibold">Start the AI investigation</h2>
          <p className="mt-1 text-sm text-surface-500 dark:text-surface-400 max-w-lg mx-auto">
            Nebius will structure the report and identify missing information. Tavily will search documentation and
            known issues. The report will also be compared against similar past issues. All findings are labelled by
            evidence source.
          </p>
          <button onClick={investigate} disabled={investigating} className="btn-primary mt-5 px-6">
            <Sparkles className="h-4 w-4" /> Run investigation
          </button>
        </div>
      ) : null}

      {investigating ? (
        <div className="card p-8">
          <Spinner label="Investigating: analyzing the report, searching the web and comparing similar issues…" />
          <div className="max-w-md mx-auto space-y-2 text-xs text-surface-400">
            <p>1. Nebius analyzes the report and extracts details.</p>
            <p>2. Tavily retrieves documentation and known-issue references.</p>
            <p>3. Nebius compares the report with similar historical issues.</p>
          </div>
        </div>
      ) : null}

      {investigation && !investigating ? (
        <>
          <div className="flex flex-wrap gap-2">
            <button onClick={askMore} disabled={moreQuestions} className="btn-secondary">
              {moreQuestions ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircleQuestion className="h-4 w-4" />} More questions
            </button>
            <button onClick={reEvaluate} disabled={evaluating} className="btn-secondary">
              {evaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Re-evaluate evidence
            </button>
            <button onClick={loadHistory} className="btn-secondary">
              <HistoryIcon className="h-4 w-4" /> History
            </button>
            <button onClick={investigate} disabled={investigating} className="btn-secondary">
              <RefreshCw className="h-4 w-4" /> Re-run full investigation
            </button>
          </div>

          {analysis?.summary ? (
            <Section title="Investigation summary" icon={Sparkles}>
              <p className="text-sm leading-relaxed">{analysis.summary}</p>
              {analysis_mode_note(investigation)}
            </Section>
          ) : null}

          <div className="grid gap-6 lg:grid-cols-2">
            <Section title="Report details" icon={User} count={answeredQuestions.length}>
              <div className="space-y-4">
                <Field label="Description" value={issue.description} />
                <Field label="Expected behaviour" value={issue.expected_behaviour} />
                <Field label="Actual behaviour" value={issue.actual_behaviour} />
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Language" value={issue.language} />
                  <Field label="Technology" value={issue.technology} />
                  <Field label="Version" value={issue.version} />
                  <Field label="OS" value={issue.os} />
                </div>
                <Field label="Error message" value={issue.error_message} />
                <Field label="Steps to reproduce" value={issue.steps_to_reproduce} />
                <Field label="Logs" value={issue.logs} />
              </div>
            </Section>

            <div className="space-y-6">
              {analysis?.missing_information?.length ? (
                <Section title="Missing information" icon={AlertTriangle} count={analysis.missing_information.length}>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    {analysis.missing_information.map((m, i) => <li key={i}>{m}</li>)}
                  </ul>
                </Section>
              ) : null}

              <Section title="Dynamic follow-up questions" icon={MessageCircleQuestion} count={questions.length}>
                {questions.length ? (
                  <QuestionForm
                    issue={issue}
                    investigation={investigation}
                    onSaved={(updatedIssue, updatedInvestigation) => {
                      setIssue(updatedIssue);
                      setInvestigation(updatedInvestigation);
                    }}
                  />
                ) : answeredQuestions.length ? (
                  <p className="text-sm text-surface-500 dark:text-surface-400">
                    All questions so far have been answered and merged into the report. Use "More questions" to
                    generate follow-ups on the updated report.
                  </p>
                ) : (
                  <p className="text-sm text-surface-500 dark:text-surface-400">No follow-up questions were generated.</p>
                )}
                {answeredQuestions.length ? (
                  <div className="mt-4 pt-4 border-t border-surface-200 dark:border-surface-800">
                    <p className="text-xs font-semibold uppercase tracking-wide text-surface-400 mb-2">
                      Answered ({answeredQuestions.length})
                    </p>
                    <ul className="space-y-1.5 text-sm">
                      {answeredQuestions.map((a, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                          <span><span className="font-medium">{a.question}</span> — {a.answer}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </Section>
            </div>
          </div>

          <Section title="Similar issues" icon={GitCompare} count={investigation.comparisons?.length ?? 0}>
            <ComparisonList comparisons={investigation.comparisons ?? []} />
          </Section>

          <Section title="External research" icon={Globe} count={investigation.research?.length ?? 0}>
            <ResearchList research={investigation.research} error={investigation.researchError} />
          </Section>

          {analysis?.user_reported?.length || analysis?.verified?.length ? (
            <Section title="Evidence overview" icon={ShieldCheck}>
              <div className="grid gap-6 sm:grid-cols-2">
                {analysis.user_reported?.length ? (
                  <div>
                    <EvidenceLabel kind="user" />
                    <ul className="mt-2 list-disc list-inside text-sm space-y-1">
                      {analysis.user_reported.map((v, i) => <li key={i}>{v}</li>)}
                    </ul>
                  </div>
                ) : null}
                {analysis.verified?.length ? (
                  <div>
                    <EvidenceLabel kind="verified" />
                    <ul className="mt-2 list-disc list-inside text-sm space-y-1">
                      {analysis.verified.map((v, i) => <li key={i}>{v}</li>)}
                    </ul>
                  </div>
                ) : (
                  <div>
                    <EvidenceLabel kind="unverified" />
                    <p className="mt-2 text-sm text-surface-500 dark:text-surface-400">
                      No external source has corroborated the report yet.
                    </p>
                  </div>
                )}
              </div>
            </Section>
          ) : null}

          <Section title="Possible explanations" icon={FlaskConical} count={hypotheses.length}>
            {hypotheses.length ? (
              <div className="space-y-4">
                {hypotheses.map((h, i) => <HypothesisCard key={i} h={h} index={i} />)}
                <p className="text-xs text-surface-400">
                  These are AI-generated hypotheses, not confirmed root causes. Each lists the evidence it rests on
                  and what would confirm or rule it out.
                </p>
              </div>
            ) : (
              <p className="text-sm text-surface-500 dark:text-surface-400">No hypotheses yet — run or re-run the investigation.</p>
            )}
          </Section>

          <div className="grid gap-6 lg:grid-cols-2">
            {priority ? (
              <Section title="Priority assessment" icon={ListChecks}>
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <span className={`badge ${priorityStyle(priority.suggested)}`}>{priority.suggested}</span>
                    <span className="text-xs text-surface-400">suggested — not automatic</span>
                  </div>
                  <p className="text-sm">{priority.reason}</p>
                  {priority.could_change_if?.length ? (
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-surface-400 mb-1">
                        Priority could change if
                      </p>
                      <ul className="list-disc list-inside text-sm space-y-0.5">
                        {priority.could_change_if.map((c, i) => <li key={i}>{c}</li>)}
                      </ul>
                    </div>
                  ) : null}
                </div>
              </Section>
            ) : null}

            {analysis?.next_steps?.length ? (
              <Section title="Recommended next steps" icon={ListChecks} count={analysis.next_steps.length}>
                <ol className="list-decimal list-inside text-sm space-y-1.5">
                  {analysis.next_steps.map((s, i) => <li key={i}>{s}</li>)}
                </ol>
              </Section>
            ) : null}
          </div>

          {showHistory ? (
            <Section title="Investigation history" icon={HistoryIcon} count={history.length}>
              {history.length ? (
                <ul className="space-y-2 text-sm">
                  {history.map((h) => (
                    <li key={h.id} className="flex items-center gap-3 rounded-lg border border-surface-200 dark:border-surface-800 p-3">
                      <span className="badge bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-300">{h.action}</span>
                      <span className="text-xs text-surface-400">{new Date(h.created_at).toLocaleString()}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-surface-500 dark:text-surface-400">
                  No history recorded yet. Every investigation run from now on is saved here.
                </p>
              )}
            </Section>
          ) : null}

          {candidates.length ? (
            <p className="text-xs text-surface-400">
              Compared against {candidates.length} similar historical reports: {candidates.map((c) => c.title).join('; ')}.
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

function analysis_mode_note(investigation: InvestigationResult) {
  return (
    <p className="mt-3 text-xs text-surface-400 flex items-center gap-1.5">
      <Search className="h-3.5 w-3.5" />
      Generated by Nebius with Tavily research at{' '}
      {investigation.investigatedAt ? new Date(investigation.investigatedAt).toLocaleString() : 'an earlier time'}.
    </p>
  );
}

function resultToPatch(result: InvestigationResult) {
  return {
    summary: result.analysis?.summary ?? null,
    category: result.analysis?.category ?? null,
    priority: result.analysis?.priority?.suggested ?? null,
    priority_reason: result.analysis?.priority?.reason ?? null,
    analysis: result,
    analysis_mode: 'live' as const,
  };
}
