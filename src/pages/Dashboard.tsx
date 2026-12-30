import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FilePlus2, AlertTriangle, GitCompare, SearchCheck, Flame, Clock, Loader2 } from 'lucide-react';
import type { Issue } from '@/types';
import { fetchIssues } from '@/lib/api';
import { IssueCard } from '@/components/IssueCard';
import { ErrorBanner, PageHeader } from '@/components/ui';

interface Stats {
  total: number;
  needsInfo: number;
  duplicates: number;
  ready: number;
  highPriority: number;
}

function StatCard({ label, value, icon: Icon, to, tone }: { label: string; value: number; icon: typeof AlertTriangle; to: string; tone: string }) {
  return (
    <Link
      to={to}
      className="card p-5 flex items-center gap-4 hover:shadow-lifted transition-shadow"
    >
      <div className={`rounded-lg p-2.5 ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-semibold">{value}</p>
        <p className="text-sm text-surface-500 dark:text-surface-400">{label}</p>
      </div>
    </Link>
  );
}

export function Dashboard() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const load = () => {
    setLoading(true);
    setError(null);
    fetchIssues()
      .then(setIssues)
      .catch((e) => setError(e instanceof Error ? e.message : 'Unknown error'))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const stats: Stats = {
    total: issues.length,
    needsInfo: issues.filter((i) => i.status === 'needs_info').length,
    duplicates: issues.filter((i) => i.analysis?.comparisons?.some((c) => (c.similarity ?? 0) >= 70)).length,
    ready: issues.filter((i) => i.status === 'ready' || i.status === 'investigating').length,
    highPriority: issues.filter((i) => i.priority === 'high' || i.priority === 'urgent').length,
  };

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of incoming reports and their investigation state."
        action={
          <Link to="/submit" className="btn-primary">
            <FilePlus2 className="h-4 w-4" /> Submit Issue
          </Link>
        }
      />
      {error ? <ErrorBanner message={error} onRetry={load} /> : null}
      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-surface-400" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <StatCard label="Total issues" value={stats.total} icon={FilePlus2} to="/issues" tone="bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300" />
            <StatCard label="Needs more info" value={stats.needsInfo} icon={AlertTriangle} to="/issues?status=needs_info" tone="bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" />
            <StatCard label="Potential duplicates" value={stats.duplicates} icon={GitCompare} to="/issues" tone="bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300" />
            <StatCard label="Ready for investigation" value={stats.ready} icon={SearchCheck} to="/issues?status=ready" tone="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" />
            <StatCard label="High priority" value={stats.highPriority} icon={Flame} to="/issues?priority=high" tone="bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300" />
          </div>

          <div className="mt-8">
            <h2 className="flex items-center gap-2 text-lg font-semibold mb-4">
              <Clock className="h-5 w-5 text-surface-400" /> Recently submitted
            </h2>
            {issues.length === 0 ? (
              <div className="card p-10 text-center text-sm text-surface-500 dark:text-surface-400">
                No issues yet. <Link to="/submit" className="text-brand-600 dark:text-brand-400 font-medium">Submit the first report</Link>.
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {issues.slice(0, 6).map((issue) => (
                  <IssueCard key={issue.id} issue={issue} onOpen={(id) => navigate(`/issues/${id}`)} />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
