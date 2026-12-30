import { useState } from 'react';
import type { Issue } from '@/types';
import { statusLabel, statusStyle, priorityStyle, timeAgo, STATUS_ORDER } from '@/lib/utils';
import { updateStatus, updatePriority } from '@/lib/api';
import { ChevronDown } from 'lucide-react';

export function IssueCard({ issue, onOpen }: { issue: Issue; onOpen: (id: string) => void }) {
  return (
    <button
      onClick={() => onOpen(issue.id)}
      className="card w-full text-left p-4 hover:shadow-lifted hover:border-brand-400 dark:hover:border-brand-700 transition-all"
    >
      <div className="flex flex-wrap items-center gap-2 mb-2">
        <span className={`badge ${statusStyle(issue.status)}`}>{statusLabel(issue.status)}</span>
        {issue.priority ? <span className={`badge ${priorityStyle(issue.priority)}`}>{issue.priority}</span> : null}
        {issue.category ? (
          <span className="badge bg-surface-100 text-surface-600 dark:bg-surface-800 dark:text-surface-300">{issue.category}</span>
        ) : null}
        {issue.is_demo ? (
          <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">demo data</span>
        ) : null}
        {issue.analysis_mode === 'live' ? (
          <span className="badge bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">AI analyzed</span>
        ) : null}
      </div>
      <h3 className="font-medium text-surface-900 dark:text-surface-100 line-clamp-1">{issue.title}</h3>
      <p className="mt-1 text-sm text-surface-500 dark:text-surface-400 line-clamp-2">
        {issue.description || 'No description provided.'}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-surface-400 dark:text-surface-500">
        {issue.technology ? <span>{issue.technology}</span> : null}
        {issue.language ? <span>{issue.language}</span> : null}
        <span>{timeAgo(issue.created_at)}</span>
      </div>
    </button>
  );
}

export function StatusSelect({ issue, onChange }: { issue: Issue; onChange: (status: Issue['status']) => void }) {
  const [saving, setSaving] = useState(false);
  return (
    <div className="relative inline-flex items-center">
      <select
        value={issue.status}
        disabled={saving}
        onChange={async (e) => {
          const next = e.target.value as Issue['status'];
          setSaving(true);
          try {
            await updateStatus(issue.id, next);
            onChange(next);
          } finally {
            setSaving(false);
          }
        }}
        className="input pr-8 appearance-none cursor-pointer py-1.5 text-sm w-auto"
      >
        {STATUS_ORDER.map((s) => (
          <option key={s} value={s}>
            {statusLabel(s)}
          </option>
        ))}
      </select>
      <ChevronDown className="absolute right-2 h-4 w-4 pointer-events-none text-surface-400" />
    </div>
  );
}

export function PrioritySelect({ issue, onChange }: { issue: Issue; onChange: (p: { priority: string | null; reason: string | null }) => void }) {
  const [saving, setSaving] = useState(false);
  return (
    <div className="relative inline-flex items-center">
      <select
        value={issue.priority ?? ''}
        disabled={saving}
        onChange={async (e) => {
          const next = (e.target.value || null) as Issue['priority'];
          setSaving(true);
          try {
            await updatePriority(issue.id, next, issue.priority_reason);
            onChange({ priority: next, reason: issue.priority_reason });
          } finally {
            setSaving(false);
          }
        }}
        className="input pr-8 appearance-none cursor-pointer py-1.5 text-sm w-auto"
      >
        <option value="">No priority</option>
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
        <option value="urgent">Urgent</option>
      </select>
      <ChevronDown className="absolute right-2 h-4 w-4 pointer-events-none text-surface-400" />
    </div>
  );
}
