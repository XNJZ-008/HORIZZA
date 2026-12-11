import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Compass,
  Cpu,
  FileCode2,
  FolderOpen,
  Globe,
  History,
  MessageSquare,
  Palette,
  PlugZap,
  RefreshCw,
} from 'lucide-react';
import { getModelDefinition, INTERFACE_PRESETS, MODEL_ORDER } from '../lib/horizzaaLogic';
import type {
  AppPage,
  InterfacePreset,
  ModelDefinition,
  ModelId,
  ServerConnectionHealth,
} from '../types/horizzaa';

interface HomePageProps {
  activeModel: ModelDefinition;
  connectionHealth: ServerConnectionHealth;
  onRefreshHealth: () => void;
  interfacePreset: InterfacePreset;
  onChangeInterface: (preset: InterfacePreset) => void;
  onSelectModel: (modelId: ModelId) => void;
  onNavigate: (page: AppPage) => void;
  onQuickAskInChat: (prompt: string) => void;
}

const TOOL_HUBS: {
  page: AppPage;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    page: 'chat',
    title: 'Workspace',
    description: 'Interactive multi-turn chat with live answers, citations, and approval gates.',
    icon: MessageSquare,
  },
  {
    page: 'search',
    title: 'Web Search',
    description: 'Query live web, news, tech, and reference sources with direct links.',
    icon: Globe,
  },
  {
    page: 'files',
    title: 'File Lab',
    description: 'Upload PDFs, images, CSVs, and code files for inspection.',
    icon: FolderOpen,
  },
  {
    page: 'studio',
    title: 'Studio',
    description: 'Polish prose, refactor code, and configure custom assistants.',
    icon: FileCode2,
  },
  {
    page: 'models',
    title: 'Models',
    description: 'Switch engines and customize per-model instructions and reasoning.',
    icon: Cpu,
  },
  {
    page: 'history',
    title: 'Chat History',
    description: 'Browse, search, pin, rename, and organize saved threads.',
    icon: History,
  },
];

export function HomePage({
  activeModel,
  connectionHealth,
  onRefreshHealth,
  interfacePreset,
  onChangeInterface,
  onSelectModel,
  onNavigate,
  onQuickAskInChat,
}: HomePageProps) {
  const [quickPrompt, setQuickPrompt] = useState('');

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickPrompt.trim();
    if (!trimmed) return;
    setQuickPrompt('');
    onQuickAskInChat(trimmed);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-8">
      {/* Command Launchpad */}
      <section className="rounded-2xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface)] p-6 md:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[var(--hz-text-secondary)]">
            {activeModel.connected && connectionHealth.geminiConfigured ? (
              <CheckCircle2 className="w-4 h-4 text-[var(--hz-success)] shrink-0" aria-hidden="true" />
            ) : (
              <PlugZap className="w-4 h-4 text-[var(--hz-warning)] shrink-0" aria-hidden="true" />
            )}
            <span>
              Runtime: <strong className="text-[var(--hz-text)]">{activeModel.name}</strong> ·{' '}
              {activeModel.connected
                ? connectionHealth.geminiConfigured
                  ? 'Connected & Ready'
                  : 'Disconnected'
                : 'Connect later'}
            </span>
          </div>

          <button
            type="button"
            onClick={onRefreshHealth}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--hz-accent-strong)] hover:underline"
          >
            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              Verify Status{connectionHealth.latencyMs ? ` (${connectionHealth.latencyMs}ms)` : ''}
            </span>
          </button>
        </div>

        <div className="space-y-2 max-w-3xl">
          <h1 className="font-display text-2xl md:text-4xl font-bold tracking-tight text-[var(--hz-text)]">
            Horizzaa AI Workspace
          </h1>
          <p className="text-sm md:text-base text-[var(--hz-text-secondary)] leading-relaxed">
            Fast answers, grounded web research, document inspection, and modular UI interfaces in one workspace.
          </p>
        </div>

        <form onSubmit={handleQuickSubmit} className="max-w-3xl">
          <div className="flex flex-col sm:flex-row gap-2.5 p-2 rounded-2xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] focus-within:border-[var(--hz-accent)]">
            <input
              type="text"
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="Ask anything to start an instant chat session..."
              aria-label="Quick ask Horizzaa"
              className="flex-1 px-3 py-2 bg-transparent text-sm text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!quickPrompt.trim()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] disabled:opacity-40 whitespace-nowrap shrink-0"
            >
              <span>Ask Now</span>
              <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </form>
      </section>

      {/* Workspace Pages Directory */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
            Workspace Modules
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--hz-accent-strong)] hover:underline"
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Explore Workflows</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {TOOL_HUBS.map((hub) => {
            const Icon = hub.icon;
            return (
              <button
                key={hub.page}
                type="button"
                onClick={() => onNavigate(hub.page)}
                className="text-left p-5 rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] hover:border-[var(--hz-accent)] flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="w-9 h-9 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface-elevated)] flex items-center justify-center text-[var(--hz-accent)]">
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="font-display text-base font-semibold text-[var(--hz-text)]">
                    {hub.title}
                  </div>
                  <p className="text-xs text-[var(--hz-text-secondary)] leading-relaxed">
                    {hub.description}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--hz-accent-strong)]">
                  <span>Open {hub.title}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Models + Interface Switcher Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
              Selectable AI Models
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('models')}
              className="text-xs font-medium text-[var(--hz-accent-strong)] hover:underline"
            >
              Configure All
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {MODEL_ORDER.map((id) => {
              const m = getModelDefinition(id);
              const selected = activeModel.id === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    onSelectModel(id);
                    onNavigate('chat');
                  }}
                  className={`text-left p-3.5 rounded-xl border space-y-1.5 ${
                    selected
                      ? 'border-[var(--hz-accent)] bg-[var(--hz-accent-soft)]'
                      : 'border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] hover:border-[var(--hz-border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-[var(--hz-text)]">
                      {m.name}
                    </span>
                    <span
                      className={`text-[11px] font-semibold ${
                        m.connected ? 'text-[var(--hz-success)]' : 'text-[var(--hz-warning)]'
                      }`}
                    >
                      {m.connectionStatusText}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--hz-text-secondary)] line-clamp-2">
                    {m.tagline}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-display text-base font-semibold text-[var(--hz-text)]">
              <Palette className="w-4 h-4 text-[var(--hz-accent)]" aria-hidden="true" />
              <span>UI Interfaces ({INTERFACE_PRESETS.length})</span>
            </span>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="text-xs text-[var(--hz-accent-strong)] hover:underline"
            >
              Customize
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {INTERFACE_PRESETS.map((preset) => {
              const active = interfacePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChangeInterface(preset.id)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-left text-xs ${
                    active
                      ? 'border-[var(--hz-accent)] bg-[var(--hz-surface-elevated)] text-[var(--hz-text)] font-semibold'
                      : 'border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] text-[var(--hz-text-secondary)] hover:border-[var(--hz-border-strong)]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                    style={{ backgroundColor: preset.swatches[2] }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{preset.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
