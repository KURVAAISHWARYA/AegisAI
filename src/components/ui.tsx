import { Loader2, AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-8 text-surface-500 dark:text-surface-400">
      <Loader2 className="h-5 w-5 animate-spin" />
      {label ? <span className="text-sm">{label}</span> : null}
    </div>
  );
}

export function ErrorBanner({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40 p-4 text-sm text-red-800 dark:text-red-300">
      <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
      <div className="flex-1">
        <p>{message}</p>
        {onRetry ? (
          <button onClick={onRetry} className="mt-2 text-sm font-medium underline hover:no-underline">
            Try again
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-surface-500 dark:text-surface-400">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-3 p-12 text-center">
      <div className="rounded-full bg-surface-100 dark:bg-surface-800 p-3 text-surface-500 dark:text-surface-400">{icon}</div>
      <h3 className="text-lg font-medium">{title}</h3>
      <p className="max-w-md text-sm text-surface-500 dark:text-surface-400">{description}</p>
      {action}
    </div>
  );
}

export function StatusBadge({ status, label, style }: { status: string; label: string; style: string }) {
  return (
    <span className={`badge ${style}`} data-status={status}>
      {label}
    </span>
  );
}
