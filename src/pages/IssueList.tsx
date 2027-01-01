import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, Search, Download } from 'lucide-react';
import type { Issue } from '@/types';
import { fetchIssues, downloadIssuesCsv } from '@/lib/api';
import { IssueCard } from '@/components/IssueCard';
import { ErrorBanner, PageHeader, EmptyState } from '@/components/ui';
import { Search as SearchIcon } from 'lucide-react';
import { CATEGORY_OPTIONS, STATUS_ORDER, statusLabel, PRIORITY_ORDER } from '@/lib/utils';

export function IssueList() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    try {
      await downloadIssuesCsv();
    } catch (e) {
      setExportError(e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setExporting(false);
    }
  };

  const status = params.get('status') ?? '';
  const priority = params.get('priority') ?? '';
  const technology = params.get('technology') ?? '';
  const category = params.get('category') ?? '';
  const query = params.get('q') ?? '';

  const load = () => {
    setLoading(true);
    setError(null);
    fetchIssues()
      .then(setIssues)
      .catch((e) => setError(e instanceof Error ? e.message : 'Unknown error'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const technologies = useMemo(() => {
    const set = new Set<string>();
    for (const i of issues) {
      if (i.technology) {
        const main = i.technology.split('(')[0].trim();
        if (main) set.add(main);
      }
    }
    return Array.from(set).sort();
  }, [issues]);

  const filtered = useMemo(
    () =>
      issues.filter((i) => {
        if (status && i.status !== status) return false;
        if (priority && i.priority !== priority) return false;
        if (category && i.category !== category) return false;
        if (technology && !(i.technology ?? '').toLowerCase().includes(technology.toLowerCase())) return false;
        if (query) {
          const hay = `${i.title} ${i.description ?? ''} ${i.error_message ?? ''}`.toLowerCase();
          if (!hay.includes(query.toLowerCase())) return false;
        }
        return true;
      }),
    [issues, status, priority, technology, category, query],
  );

  const setParam = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  return (
    <div>
      <PageHeader
        title="Issues"
        subtitle={`${filtered.length} of ${issues.length} reports shown.`}
        action={
          <button onClick={handleExport} disabled={exporting} className="btn-secondary">
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Export CSV
          </button>
        }
      />
      {exportError ? <ErrorBanner message={`Export failed: ${exportError}`} /> : null}
      {error ? <ErrorBanner message={error} onRetry={load} /> : null}
      <div className="card p-4 mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-surface-400" />
          <input
            className="input pl-9"
            placeholder="Search…"
            value={query}
            onChange={(e) => setParam('q', e.target.value)}
          />
        </div>
        <select className="input" value={status} onChange={(e) => setParam('status', e.target.value)}>
          <option value="">All statuses</option>
          {STATUS_ORDER.map((s) => (
            <option key={s} value={s}>{statusLabel(s)}</option>
          ))}
        </select>
        <select className="input" value={priority} onChange={(e) => setParam('priority', e.target.value)}>
          <option value="">All priorities</option>
          {PRIORITY_ORDER.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select className="input" value={technology} onChange={(e) => setParam('technology', e.target.value)}>
          <option value="">All technologies</option>
          {technologies.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select className="input" value={category} onChange={(e) => setParam('category', e.target.value)}>
          <option value="">All categories</option>
          {CATEGORY_OPTIONS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-surface-400" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<SearchIcon className="h-6 w-6" />}
          title="No issues match"
          description="Try clearing a filter, or submit a new report to get started."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((issue) => (
            <IssueCard key={issue.id} issue={issue} onOpen={(id) => navigate(`/issues/${id}`)} />
          ))}
        </div>
      )}
    </div>
  );
}
