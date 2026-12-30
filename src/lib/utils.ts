import type { Issue, IssueInput, IssueStatus, Priority } from '@/types';

export const STATUS_LABELS: Record<IssueStatus, string> = {
  new: 'New',
  needs_info: 'Needs Info',
  investigating: 'Investigating',
  ready: 'Ready for Investigation',
  resolved: 'Resolved',
};

export const STATUS_ORDER: IssueStatus[] = ['new', 'needs_info', 'investigating', 'ready', 'resolved'];

export const STATUS_STYLES: Record<IssueStatus, string> = {
  new: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  needs_info: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  investigating: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
  ready: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  resolved: 'bg-surface-200 text-surface-700 dark:bg-surface-800 dark:text-surface-300',
};

export const PRIORITY_STYLES: Record<Priority, string> = {
  low: 'bg-surface-200 text-surface-700 dark:bg-surface-800 dark:text-surface-300',
  medium: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
  urgent: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
};

export const PRIORITY_ORDER: Priority[] = ['low', 'medium', 'high', 'urgent'];

export const CATEGORY_OPTIONS = [
  'bug',
  'crash',
  'performance',
  'security',
  'configuration',
  'types',
  'documentation',
  'data-integrity',
  'other',
];

export function statusLabel(status: string): string {
  return STATUS_LABELS[status as IssueStatus] ?? status;
}

export function statusStyle(status: string): string {
  return STATUS_STYLES[status as IssueStatus] ?? STATUS_STYLES.new;
}

export function priorityStyle(priority: string | null): string {
  if (!priority) return 'bg-surface-200 text-surface-600 dark:bg-surface-800 dark:text-surface-400';
  return PRIORITY_STYLES[priority as Priority] ?? PRIORITY_STYLES.low;
}

export function timeAgo(dateIso: string): string {
  const seconds = Math.floor((Date.now() - new Date(dateIso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(dateIso).toLocaleDateString();
}

export function issueToInput(issue: Issue): IssueInput {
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
    reporter_name: issue.reporter_name ?? '',
  };
}

/** Apply answered follow-up questions back onto the issue fields. */
export function applyAnswers(input: IssueInput, answers: Array<{ question: string; answer: string; field: string }>): IssueInput {
  const next = { ...input };
  for (const { answer, field } of answers) {
    if (!answer.trim()) continue;
    const allowed: Array<keyof IssueInput> = [
      'description', 'expected_behaviour', 'actual_behaviour', 'technology', 'version',
      'os', 'error_message', 'steps_to_reproduce', 'logs',
    ];
    if (!allowed.includes(field as keyof IssueInput)) {
      next.description = `${next.description}\n${answer}`.trim();
    } else {
      const key = field as keyof IssueInput;
      next[key] = next[key] ? `${next[key]}\n${answer}` : answer;
    }
  }
  return next;
}

/**
 * Keyword-overlap similarity used to shortlist candidate issues for AI comparison.
 * This is a cheap pre-filter; the semantic judgment happens in the Nebius step.
 */
export type SimilarCandidate = Pick<Issue, 'id' | 'title' | 'description' | 'technology' | 'category' | 'error_message' | 'status' | 'priority'>;

export function shortlistSimilar(issue: IssueInput, candidates: SimilarCandidate[], limit = 4): SimilarCandidate[] {
  const text = `${issue.title} ${issue.description} ${issue.error_message} ${issue.technology} ${issue.language}`.toLowerCase();
  const words = text.split(/\W+/).filter((w) => w.length > 3);
  const scored = candidates.map((c) => {
    const other = `${c.title} ${c.description ?? ''} ${c.error_message ?? ''} ${c.technology ?? ''} ${c.category ?? ''}`.toLowerCase();
    const otherWords = new Set(other.split(/\W+/).filter((w) => w.length > 3));
    let overlap = 0;
    for (const w of new Set(words)) {
      if (otherWords.has(w)) overlap++;
    }
    const techBonus = issue.technology && c.technology && issue.technology.toLowerCase().includes(c.technology.toLowerCase().split(' ')[0]) ? 5 : 0;
    return { issue: c, score: overlap + techBonus };
  });
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .filter((s) => s.score > 2)
    .map((s) => s.issue);
}
