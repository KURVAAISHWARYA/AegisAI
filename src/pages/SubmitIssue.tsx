import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus2, Info } from 'lucide-react';
import { createIssue } from '@/lib/api';
import { emptyIssueInput, type IssueInput } from '@/types';
import { PageHeader, ErrorBanner } from '@/components/ui';
import { shortlistSimilar } from '@/lib/utils';
import type { Issue } from '@/types';
import { fetchIssues } from '@/lib/api';

const OPTIONAL_HINT =
  'Every field except the title is optional — incomplete reports are welcome. The analyzer identifies what is missing.';

export function SubmitIssue() {
  const [form, setForm] = useState<IssueInput>(emptyIssueInput);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const set = (key: keyof IssueInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const canSubmit = form.title.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError(null);
    try {
      const existing = await fetchIssues();
      const candidates = shortlistSimilar(form, existing, 4);
      const issue = await createIssue(form);
      navigate(`/issues/${issue.id}`, {
        state: { autoInvestigate: true, precomputedCandidates: candidates.map((c) => c.id) },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title="Submit Issue" subtitle="Describe the bug as well as you can." />
      <div className="mb-6 flex items-start gap-2 rounded-lg border border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950/40 p-4 text-sm text-blue-800 dark:text-blue-300">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <p>{OPTIONAL_HINT}</p>
      </div>
      {error ? <div className="mb-6"><ErrorBanner message={error} /></div> : null}
      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        <div>
          <label className="label" htmlFor="title">Issue title *</label>
          <input id="title" className="input" value={form.title} onChange={set('title')} placeholder="Crash when connecting to the database after update" required />
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" className="input min-h-24" value={form.description} onChange={set('description')} placeholder="What happens, and what did you expect to happen?" />
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="expected">Expected behaviour</label>
            <textarea id="expected" className="input min-h-20" value={form.expected_behaviour} onChange={set('expected_behaviour')} />
          </div>
          <div>
            <label className="label" htmlFor="actual">Actual behaviour</label>
            <textarea id="actual" className="input min-h-20" value={form.actual_behaviour} onChange={set('actual_behaviour')} />
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="language">Programming language</label>
            <input id="language" className="input" value={form.language} onChange={set('language')} placeholder="TypeScript" />
          </div>
          <div>
            <label className="label" htmlFor="technology">Framework / technology</label>
            <input id="technology" className="input" value={form.technology} onChange={set('technology')} placeholder="node-postgres (pg)" />
          </div>
          <div>
            <label className="label" htmlFor="version">Software version</label>
            <input id="version" className="input" value={form.version} onChange={set('version')} placeholder="1.4.0" />
          </div>
          <div>
            <label className="label" htmlFor="os">Operating system</label>
            <input id="os" className="input" value={form.os} onChange={set('os')} placeholder="Ubuntu 22.04" />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="error">Error message</label>
          <textarea id="error" className="input min-h-20 font-mono text-xs" value={form.error_message} onChange={set('error_message')} placeholder="Paste the full error text if available" />
        </div>
        <div>
          <label className="label" htmlFor="steps">Steps to reproduce</label>
          <textarea id="steps" className="input min-h-20" value={form.steps_to_reproduce} onChange={set('steps_to_reproduce')} placeholder="1. …&#10;2. …" />
        </div>
        <div>
          <label className="label" htmlFor="logs">Logs / screenshots (optional)</label>
          <textarea id="logs" className="input min-h-24 font-mono text-xs" value={form.logs} onChange={set('logs')} placeholder="Log output or a description of screenshots. Treated as untrusted text — nothing is executed." />
        </div>
        <div>
          <label className="label" htmlFor="reporter">Your name (optional)</label>
          <input id="reporter" className="input" value={form.reporter_name} onChange={set('reporter_name')} />
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={!canSubmit || submitting} className="btn-primary px-6">
            <FilePlus2 className="h-4 w-4" />
            {submitting ? 'Submitting…' : 'Submit and analyze'}
          </button>
        </div>
      </form>
    </div>
  );
}
