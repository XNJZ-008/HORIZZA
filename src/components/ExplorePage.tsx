import React, { useState } from 'react';
import { ArrowRight, Code2, FileSearch, Globe, PenLine, ShieldCheck } from 'lucide-react';
import { EXPLORE_WORKFLOWS } from '../lib/horizzaaLogic';
import type { ExploreWorkflow } from '../types/horizzaa';

interface ExplorePageProps {
  onLaunchWorkflow: (workflow: ExploreWorkflow) => void;
  onOpenStudio: () => void;
}

const CATEGORIES: { id: 'all' | ExploreWorkflow['category']; label: string }[] = [
  { id: 'all', label: 'All Workflows' },
  { id: 'research', label: 'Web Research' },
  { id: 'writing', label: 'Writing & Editing' },
  { id: 'coding', label: 'Coding' },
  { id: 'files', label: 'File Analysis' },
  { id: 'planning', label: 'Guarded Actions' },
];

const CATEGORY_ICONS: Record<ExploreWorkflow['category'], React.ComponentType<{ className?: string }>> = {
  research: Globe,
  writing: PenLine,
  coding: Code2,
  files: FileSearch,
  planning: ShieldCheck,
};

export function ExplorePage({ onLaunchWorkflow, onOpenStudio }: ExplorePageProps) {
  const [filter, setFilter] = useState<'all' | ExploreWorkflow['category']>('all');

  const visibleWorkflows =
    filter === 'all'
      ? EXPLORE_WORKFLOWS
      : EXPLORE_WORKFLOWS.filter((wf) => wf.category === filter);

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 space-y-8">
      {/* Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[var(--hz-border)] min-h-[220px] flex items-end bg-[var(--hz-surface)]">
        <img
          src="/src/assets/images/horizzaa_explore_banner_1796964762601.jpg"
          alt="Refracted architectural light across smoked glass"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/50 to-black/20"
          aria-hidden="true"
        />
        <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6 w-full">
          <div className="space-y-2 max-w-xl">
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white">
              Explore Horizzaa Workflows
            </h1>
            <p className="text-sm text-white/85 leading-relaxed">
              Launch multi-step research, writing, code debugging, and file analysis templates with transparent tool permissions.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenStudio}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-white text-neutral-950 hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>Open Writing & Code Studio</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* Filter Bar */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-[var(--hz-text)]">
            Workflow Templates
          </h2>
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface)]">
            {CATEGORIES.map((cat) => {
              const active = filter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)]'
                      : 'text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {visibleWorkflows.map((wf) => {
            const Icon = CATEGORY_ICONS[wf.category];
            return (
              <article
                key={wf.id}
                className="flex flex-col rounded-2xl overflow-hidden border border-[var(--hz-border)] bg-[var(--hz-surface)] hover:border-[var(--hz-accent)] transition-colors"
              >
                {wf.imagePath ? (
                  <div className="relative h-40 w-full overflow-hidden bg-[var(--hz-surface-elevated)]">
                    <img
                      src={wf.imagePath}
                      alt={wf.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"
                      aria-hidden="true"
                    />
                  </div>
                ) : (
                  <div
                    className="relative h-40 w-full overflow-hidden bg-[var(--hz-surface-elevated)] border-b border-[var(--hz-border)] flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <svg viewBox="0 0 320 140" className="w-full h-full opacity-90">
                      <defs>
                        <linearGradient id={`grad_${wf.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="var(--hz-accent)" stopOpacity="0.18" />
                          <stop offset="100%" stopColor="var(--hz-surface)" stopOpacity="0.05" />
                        </linearGradient>
                      </defs>
                      <rect width="320" height="140" fill={`url(#grad_${wf.id})`} />
                      <circle cx="248" cy="70" r="56" fill="none" stroke="var(--hz-border-strong)" strokeWidth="1" />
                      <circle cx="248" cy="70" r="36" fill="none" stroke="var(--hz-accent)" strokeWidth="1.2" strokeDasharray="4 4" />
                      <path d="M28 96 H172 M28 76 H142 M28 56 H112" stroke="var(--hz-border-strong)" strokeWidth="1.5" strokeLinecap="round" />
                      <circle cx="248" cy="70" r="6" fill="var(--hz-accent)" />
                    </svg>
                  </div>
                )}

                <div className="flex-1 p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="text-xs text-[var(--hz-text-muted)] capitalize">
                      {wf.category} · {wf.durationHint}
                    </div>
                    <h3 className="font-display text-base font-semibold text-[var(--hz-text)] flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[var(--hz-accent)] shrink-0" aria-hidden="true" />
                      <span>{wf.title}</span>
                    </h3>
                    <p className="text-sm text-[var(--hz-text-secondary)] leading-relaxed">
                      {wf.summary}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onLaunchWorkflow(wf)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] hover:bg-[var(--hz-accent)] hover:text-[var(--hz-accent-fg)] hover:border-[var(--hz-accent)] transition-colors"
                  >
                    <span>Load in Workspace</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Transparency & Capability Reference */}
      <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
          Transparency & Safety Commitments
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm text-[var(--hz-text-secondary)]">
          <div className="space-y-1">
            <h3 className="font-display text-sm font-semibold text-[var(--hz-text)]">
              Verified Sources Only
            </h3>
            <p className="text-xs leading-relaxed">
              Live web searches attach direct source links returned by search grounding rather than guessed URLs.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-sm font-semibold text-[var(--hz-text)]">
              Dedicated Model Profiles
            </h3>
            <p className="text-xs leading-relaxed">
              Horizzaa Live, Vezza 0.8, Proxima 3.3, and Leoxa 7 are active and keep independent reasoning, style, and tool settings.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="font-display text-sm font-semibold text-[var(--hz-text)]">
              Explicit Authorization Gate
            </h3>
            <p className="text-xs leading-relaxed">
              Horizzaa prepares drafts first and requires your explicit approval before sending messages, publishing, or spending money.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
