import { Link } from 'react-router-dom';
import { Bot, FileSearch, MessageCircleQuestion, GitCompare, BarChart3, ShieldCheck, ArrowRight, Sparkles, Globe, BrainCircuit } from 'lucide-react';

const FEATURES = [
  {
    icon: FileSearch,
    title: 'Intelligent Report Analyzer',
    description: 'Submit incomplete reports — the analyzer extracts what is there, flags what is missing, and structures the rest.',
  },
  {
    icon: MessageCircleQuestion,
    title: 'Dynamic Follow-up Questions',
    description: 'Instead of one static template, every report gets targeted questions based on the actual described bug.',
  },
  {
    icon: GitCompare,
    title: 'Explainable Duplicate Detection',
    description: 'Similar issues are compared with shared signs and differences — not just a similarity score.',
  },
  {
    icon: Globe,
    title: 'Evidence from Live Sources',
    description: 'Relevant documentation and error explanations are pulled from the web, every claim with a source link.',
  },
  {
    icon: BarChart3,
    title: 'Evidence & Confidence Dashboard',
    description: 'User-reported facts, verified evidence, hypotheses and gaps are kept strictly separated.',
  },
  {
    icon: ShieldCheck,
    title: 'Safe by Design',
    description: 'Submitted code, logs and attachments are treated as untrusted text — nothing is ever executed.',
  },
];

const STEPS = [
  { title: 'Submit the report', body: 'Contributors can submit as much or as little as they have.' },
  { title: 'AI analysis', body: 'Nebius extracts technical details, categorizes the report and identifies gaps.' },
  { title: 'Targeted questions', body: 'Dynamic follow-ups ask for exactly the missing evidence.' },
  { title: 'Collect evidence', body: 'Tavily searches documentation and known issues on the open web.' },
  { title: 'Compare history', body: 'The report is compared against similar past issues with explanations.' },
  { title: 'Investigate', body: 'The maintainer gets an evidence dashboard with labelled hypotheses and next steps.' },
];

export function Landing() {
  return (
    <div className="min-h-screen bg-surface-50 dark:bg-surface-950">
      <header className="sticky top-0 z-40 border-b border-surface-200 dark:border-surface-800 bg-white/90 dark:bg-surface-950/90 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-lg tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Bot className="h-5 w-5" />
            </span>
            IssueMate
          </div>
          <Link to="/dashboard" className="btn-primary">
            Get Started <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 py-20 text-center">
        <span className="badge bg-brand-50 text-brand-700 dark:bg-brand-950 dark:text-brand-300 mx-auto">
          <Sparkles className="h-3 w-3" /> Hackathon Challenge 3: Works on My Machine
        </span>
        <h1 className="mt-6 text-4xl sm:text-6xl font-bold tracking-tight max-w-3xl mx-auto leading-tight">
          Turn vague bug reports into{' '}
          <span className="text-brand-600 dark:text-brand-400">evidence-backed investigations</span>
        </h1>
        <p className="mt-6 text-lg text-surface-600 dark:text-surface-400 max-w-2xl mx-auto leading-relaxed">
          IssueMate helps open-source maintainers spend less time decoding incomplete reports and more time
          investigating real problems. It structures the report, asks the right questions, finds similar issues,
          gathers documentation, and separates verified evidence from AI hypotheses.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/submit" className="btn-primary px-6 py-3 text-base">
            Submit a Bug Report <ArrowRight className="h-5 w-5" />
          </Link>
          <Link to="/dashboard" className="btn-secondary px-6 py-3 text-base">
            Open the Dashboard
          </Link>
        </div>
        <p className="mt-4 text-xs text-surface-400 dark:text-surface-500">
          Built with Nebius AI for reasoning and Tavily for live technical research.
        </p>
      </section>

      <section className="border-t border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight text-center">What IssueMate does</h2>
          <p className="mt-3 text-center text-surface-500 dark:text-surface-400 max-w-2xl mx-auto">
            Existing tools stop at templates and keyword matching. IssueMate runs the full investigation workflow —
            with every conclusion traceable to its source.
          </p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="card p-6">
                <div className="mb-4 inline-flex rounded-lg bg-brand-50 dark:bg-brand-950 p-2.5 text-brand-600 dark:text-brand-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-semibold">{title}</h3>
                <p className="mt-2 text-sm text-surface-500 dark:text-surface-400 leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <h2 className="text-3xl font-bold tracking-tight text-center">How it works</h2>
          <ol className="mt-12 space-y-6">
            {STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-4 items-start">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white text-sm font-semibold">
                  {i + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="text-sm text-surface-500 dark:text-surface-400 mt-0.5">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-surface-200 dark:border-surface-800 bg-white dark:bg-surface-900 py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 text-center">
          <div className="inline-flex rounded-lg bg-amber-100 dark:bg-amber-950 p-3 text-amber-600 dark:text-amber-400 mb-6">
            <BrainCircuit className="h-6 w-6" />
          </div>
          <h2 className="text-3xl font-bold tracking-tight">AI suggests. Humans decide.</h2>
          <p className="mt-4 text-surface-500 dark:text-surface-400 leading-relaxed max-w-2xl mx-auto">
            IssueMate never claims a bug is confirmed or a root cause is certain. Every hypothesis is labelled with
            its evidence, contradictions, gaps and a plain-language confidence level — so maintainers can judge for
            themselves. Similar reports are never auto-closed. Priorities come with reasons, not just labels.
          </p>
          <Link to="/submit" className="btn-primary mt-8 px-6 py-3 text-base">
            Try the Demo <ArrowRight className="h-5 w-5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
