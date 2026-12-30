import { supabase } from './supabase';
import type { Issue, IssueInput, IssueStatus, InvestigationResult, IssueAnalysis, Priority } from '@/types';
import { applyAnswers, type SimilarCandidate } from './utils';

function functionsUrl(): string {
  const base = import.meta.env.VITE_SUPABASE_URL as string;
  return `${base}/functions/v1/analyze`;
}

async function callAnalyze(payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  let response: Response;
  try {
    response = await fetch(functionsUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY as string}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Could not reach the analysis service. Check your connection and try again.');
  }
  let data: Record<string, unknown>;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Analysis service returned an invalid response (${response.status}).`);
  }
  if (!response.ok || data.error) {
    throw new Error(String(data.error ?? `Analysis request failed (${response.status}).`));
  }
  return data;
}

export async function fetchIssues(): Promise<Issue[]> {
  const { data, error } = await supabase
    .from('issues')
    .select('*')
    .order('created_at', { ascending: false })
    .range(0, 999);
  if (error) throw new Error(`Could not load issues: ${error.message}`);
  return (data ?? []) as Issue[];
}

export async function createIssue(input: IssueInput): Promise<Issue> {
  const { data, error } = await supabase
    .from('issues')
    .insert({
      title: input.title.trim(),
      description: input.description || null,
      expected_behaviour: input.expected_behaviour || null,
      actual_behaviour: input.actual_behaviour || null,
      language: input.language || null,
      technology: input.technology || null,
      version: input.version || null,
      os: input.os || null,
      error_message: input.error_message || null,
      steps_to_reproduce: input.steps_to_reproduce || null,
      logs: input.logs || null,
      reporter_name: input.reporter_name || null,
      status: 'new',
    })
    .select()
    .single();
  if (error) throw new Error(`Could not save the issue: ${error.message}`);
  return data as Issue;
}

export async function updateIssue(id: string, patch: Partial<Issue>): Promise<void> {
  const { error } = await supabase
    .from('issues')
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(`Could not update the issue: ${error.message}`);
}

export async function deleteIssue(id: string): Promise<void> {
  const { error } = await supabase.from('issues').delete().eq('id', id);
  if (error) throw new Error(`Could not delete the issue: ${error.message}`);
}

/** Save answers into the stored issue fields, so the report improves over time. */
export async function saveAnswers(issue: Issue, answers: Array<{ question: string; answer: string; field: string }>): Promise<Issue> {
  const merged = applyAnswers(
    {
      title: issue.title ?? '',
      description: issue.description ?? '',
      expected_behaviour: issue.expected_behaviour ?? '',
      actual_behaviour: issue.actual_behaviour ?? '',
      language: issue.language ?? '',
      technology: issue.technology ?? '',
      version: issue.version ?? '',
      os: issue.os ?? '',
      error_message: issue.error_message ?? '',
      steps_to_reproduce: issue.steps_to_reproduce ?? '',
      logs: issue.logs ?? '',
      reporter_name: issue.reporter_name ?? '',
    },
    answers,
  );
  const { data, error } = await supabase
    .from('issues')
    .update({
      description: merged.description || null,
      expected_behaviour: merged.expected_behaviour || null,
      actual_behaviour: merged.actual_behaviour || null,
      language: merged.language || null,
      technology: merged.technology || null,
      version: merged.version || null,
      os: merged.os || null,
      error_message: merged.error_message || null,
      steps_to_reproduce: merged.steps_to_reproduce || null,
      logs: merged.logs || null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', issue.id)
    .select()
    .single();
  if (error) throw new Error(`Could not save the answers: ${error.message}`);
  return data as Issue;
}

function issueToInput(issue: Issue): Record<string, unknown> {
  return {
    title: issue.title ?? '',
    description: issue.description ?? '',
    expected_behaviour: issue.expected_behaviour ?? '',
    actual_behaviour: issue.actual_behaviour ?? '',
    language: issue.language ?? '',
    technology: issue.technology ?? '',
    version: issue.version ?? '',
    os: issue.os ?? '',
    error_message: issue.error_message ?? '',
    steps_to_reproduce: issue.steps_to_reproduce ?? '',
    logs: issue.logs ?? '',
  };
}

/**
 * Full investigation pipeline: Nebius analysis + Tavily research + Nebius comparison
 * against similar historical issues. Every step is live; failures throw.
 */
export async function runInvestigation(issue: Issue, candidates: SimilarCandidate[]): Promise<InvestigationResult> {
  const payload = { action: 'analyze', issue: issueToInput(issue) };
  const data = await callAnalyze(payload);

  const analysis = (data.analysis ?? {}) as Record<string, unknown>;
  const research = Array.isArray(data.research) ? (data.research as Array<Record<string, unknown>>) : [];
  const researchError = typeof data.researchError === 'string' && data.researchError ? data.researchError : null;

  // Map research results to a "why this matters" judgment via a short Nebius pass is
  // skipped for the MVP; the relation is rendered generically with the source snippet.
  const researchTyped = research.map((r) => ({
    title: String(r.title ?? 'Untitled result'),
    url: String(r.url ?? ''),
    content: String(r.content ?? ''),
  }));

  const comparisons = await compareIssues(issue, candidates);

  return {
    analysis: analysis as InvestigationResult['analysis'],
    research: researchTyped,
    researchError,
    comparisons,
    mode: 'live',
    investigatedAt: new Date().toISOString(),
  };
}

export async function generateMoreQuestions(issue: Issue, investigation: InvestigationResult): Promise<InvestigationResult> {
  const data = await callAnalyze({
    action: 'questions',
    issue: issueToInput(issue),
    previousAnalysis: investigation.analysis ?? null,
  });
  const questions = (data.questions ?? {}) as Record<string, unknown>;
  const merged: InvestigationResult = { ...investigation };
  if (Array.isArray(questions.questions)) {
    const prevAnswers = investigation.answers ?? [];
    const fresh = (questions.questions as Array<Record<string, unknown>>).map((q) => ({
      question: String(q.question ?? ''),
      why: String(q.why ?? ''),
      field: String(q.field ?? 'other'),
    }));
    merged.analysis = {
      ...merged.analysis,
      follow_up_questions: fresh,
    };
    merged.answers = prevAnswers;
  }
  return merged;
}

export async function compareIssues(issue: Issue, candidates: SimilarCandidate[]): Promise<InvestigationResult['comparisons']> {
  if (!candidates.length) return [];
  const data = await callAnalyze({
    action: 'compare',
    issue: issueToInput(issue),
    similarIssues: candidates.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      technology: c.technology,
      category: c.category,
      error_message: c.error_message,
      status: c.status,
      priority: c.priority,
    })),
  });
  const comparison = (data.comparison ?? {}) as Record<string, unknown>;
  if (!Array.isArray(comparison.comparisons)) return [];
  const byId = new Map(candidates.map((c) => [c.id, c]));
  return (comparison.comparisons as Array<Record<string, unknown>>)
    .map((c) => ({
      id: String(c.id ?? ''),
      title: byId.get(String(c.id ?? ''))?.title ?? 'Unknown issue',
      similarity: typeof c.similarity === 'number' ? c.similarity : Number(c.similarity) || 0,
      shared_signs: Array.isArray(c.shared_signs) ? c.shared_signs.map(String) : [],
      differences: Array.isArray(c.differences) ? c.differences.map(String) : [],
      assessment: typeof c.assessment === 'string' ? c.assessment : '',
    }))
    .filter((c) => c.id && byId.has(c.id));
}

export async function reEvaluateEvidence(issue: Issue, candidates: SimilarCandidate[]): Promise<InvestigationResult> {
  const investigation = issue.analysis ?? {};
  const research = investigation.research ?? [];
  const data = await callAnalyze({
    action: 'evaluate',
    issue: issueToInput(issue),
    similarIssues: candidates.map((c) => ({
      id: c.id,
      title: c.title,
      description: c.description,
      technology: c.technology,
      category: c.category,
      error_message: c.error_message,
    })),
    research: research.map((r) => ({ title: r.title, url: r.url, content: r.content })),
  });
  const evaluation = (data.evaluation ?? {}) as Record<string, unknown>;
  const existing = investigation.analysis ?? {};
  return {
    ...investigation,
    analysis: {
      ...existing,
      summary: typeof evaluation.summary === 'string' ? evaluation.summary : existing.summary,
      user_reported: Array.isArray(evaluation.user_reported) ? evaluation.user_reported.map(String) : existing.user_reported,
      verified: Array.isArray(evaluation.verified) ? evaluation.verified.map(String) : existing.verified,
      hypotheses: Array.isArray(evaluation.hypotheses) ? (evaluation.hypotheses as IssueAnalysis['hypotheses']) : existing.hypotheses,
      next_steps: Array.isArray(evaluation.next_steps) ? evaluation.next_steps.map(String) : existing.next_steps,
    },
    mode: 'live',
    investigatedAt: new Date().toISOString(),
  };
}

export async function updateStatus(id: string, status: IssueStatus): Promise<void> {
  await updateIssue(id, { status });
}

export async function updatePriority(id: string, priority: Priority | null, reason: string | null): Promise<void> {
  await updateIssue(id, { priority, priority_reason: reason });
}
