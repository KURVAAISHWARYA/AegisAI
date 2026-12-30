import { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, Loader2, Bot, Globe } from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';
import { PageHeader } from '@/components/ui';

interface CheckState {
  status: 'idle' | 'checking' | 'ok' | 'fail';
  detail?: string;
}

export function Settings() {
  const [nebius, setNebius] = useState<CheckState>({ status: 'idle' });
  const [tavily, setTavily] = useState<CheckState>({ status: 'idle' });
  const [edge, setEdge] = useState<CheckState>({ status: 'idle' });

  const check = async () => {
    setNebius({ status: 'checking' });
    setTavily({ status: 'checking' });
    setEdge({ status: 'checking' });
    try {
      const url = `${import.meta.env.VITE_SUPABASE_URL as string}/functions/v1/analyze`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY as string}`,
        },
        body: JSON.stringify({ action: 'analyze', issue: { title: 'connection test' } }),
      });
      const data = await res.json().catch(() => ({}));
      setEdge({ status: 'ok' });
      const msg = String(data.error ?? '');
      const nebiusMissing = /NEBIUS_API_KEY/i.test(msg);
      const tavilyMissing = /TAVILY_API_KEY/i.test(msg);
      setNebius(nebiusMissing ? { status: 'fail', detail: 'API key not configured on the server.' } : { status: 'ok' });
      setTavily(tavilyMissing ? { status: 'fail', detail: 'API key not configured on the server.' } : { status: 'ok' });
    } catch {
      setEdge({ status: 'fail', detail: 'Analysis service unreachable.' });
      setNebius({ status: 'fail', detail: 'Could not verify.' });
      setTavily({ status: 'fail', detail: 'Could not verify.' });
    }
  };

  useEffect(() => {
    check();
  }, []);

  const Row = ({ icon: Icon, name, description, state }: { icon: typeof Bot; name: string; description: string; state: CheckState }) => (
    <div className="flex items-center justify-between py-4">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-surface-100 dark:bg-surface-800 p-2">
          <Icon className="h-5 w-5 text-surface-600 dark:text-surface-300" />
        </div>
        <div>
          <p className="font-medium">{name}</p>
          <p className="text-sm text-surface-500 dark:text-surface-400">{description}</p>
          {state.status === 'fail' && state.detail ? (
            <p className="text-sm text-red-600 dark:text-red-400 mt-1">{state.detail}</p>
          ) : null}
        </div>
      </div>
      {state.status === 'checking' ? (
        <Loader2 className="h-5 w-5 animate-spin text-surface-400" />
      ) : state.status === 'ok' ? (
        <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
      )}
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title="Settings" subtitle="Integration status and appearance." />
      <div className="card divide-y divide-surface-200 dark:divide-surface-800">
        <Row icon={Bot} name="Nebius AI" description="Powers report analysis, follow-up questions, comparison and evidence evaluation." state={nebius} />
        <Row icon={Globe} name="Tavily Search" description="Retrieves live documentation and known-issue research for the investigation." state={tavily} />
        <Row icon={CheckCircle2} name="Analysis service" description="Server-side API layer that keeps both API keys off the client." state={edge} />
      </div>
      <div className="card p-6 mt-6 flex items-center justify-between">
        <div>
          <p className="font-medium">Theme</p>
          <p className="text-sm text-surface-500 dark:text-surface-400">Switch between light and dark appearance.</p>
        </div>
        <ThemeToggle />
      </div>
      <p className="mt-4 text-xs text-surface-400 dark:text-surface-500">
        API keys are stored server-side and are never exposed to the browser.
      </p>
    </div>
  );
}
