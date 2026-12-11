import React from 'react';
import {
  CheckCircle2,
  Cpu,
  HelpCircle,
  Keyboard,
  PlugZap,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { TOOL_EXPLANATIONS } from '../lib/horizzaaLogic';
import type { AppPage, ServerConnectionHealth } from '../types/horizzaa';

interface HelpPageProps {
  connectionHealth: ServerConnectionHealth;
  onRefreshHealth: () => void;
  onNavigate: (page: AppPage) => void;
}

const KEYBOARD_SHORTCUTS = [
  { keys: 'Enter', action: 'Send message in Workspace chat' },
  { keys: 'Shift + Enter', action: 'Insert a new line in the message box' },
  { keys: 'Escape', action: 'Close open dropdown menus or side drawers' },
  { keys: 'Tab / Shift + Tab', action: 'Navigate buttons, links, and toggles by keyboard' },
];

export function HelpPage({ connectionHealth, onRefreshHealth, onNavigate }: HelpPageProps) {
  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--hz-text)]">
            Help & Tips
          </h1>
          <p className="text-sm text-[var(--hz-text-secondary)]">
            How models, live web search, tools, and privacy safeguards work inside Horizzaa.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshHealth}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--hz-border-strong)] bg-[var(--hz-surface)] hover:border-[var(--hz-accent)] text-[var(--hz-text)]"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Test Server Connection</span>
        </button>
      </div>

      {/* Model Connection Guide */}
      <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[var(--hz-text)] flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[var(--hz-accent)]" aria-hidden="true" />
            <span>How Active Models Work</span>
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
              connectionHealth.ok && connectionHealth.geminiConfigured
                ? 'text-[var(--hz-success)]'
                : 'text-[var(--hz-warning)]'
            }`}
          >
            {connectionHealth.ok && connectionHealth.geminiConfigured ? (
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <PlugZap className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {connectionHealth.ok && connectionHealth.geminiConfigured
                ? `Connected (${connectionHealth.latencyMs ?? '--'} ms)`
                : 'Disconnected or API Key Missing'}
            </span>
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[var(--hz-text-secondary)] leading-relaxed">
          <div className="p-4 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] space-y-1.5">
            <div className="font-semibold text-[var(--hz-text)]">Active Workspace Engines</div>
            <p>
              Horizzaa Live, Vezza 0.8, Proxima 3.3, and Leoxa 7 all run on Horizzaa’s server-side runtime with their own independent instructions, reasoning depth, and tool safeguards.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] space-y-1.5">
            <div className="font-semibold text-[var(--hz-text)]">What Happens If Connection Drops?</div>
            <p>
              If the network drops temporarily, streaming stops safely, your draft and saved conversations stay preserved locally, and you can retry directly without losing progress.
            </p>
          </div>
        </div>
      </section>

      {/* Tools & Approval Gates */}
      <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-6 space-y-4">
        <h2 className="font-display text-base font-semibold text-[var(--hz-text)] flex items-center gap-2">
          <Wrench className="w-4 h-4 text-[var(--hz-accent)]" aria-hidden="true" />
          <span>Workspace Tools & Permissions</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {TOOL_EXPLANATIONS.map((tool) => (
            <div
              key={tool.key}
              className="p-4 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] space-y-1"
            >
              <div className="text-sm font-semibold text-[var(--hz-text)]">{tool.label}</div>
              <p className="text-xs text-[var(--hz-text-secondary)] leading-relaxed">
                {tool.description}
              </p>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[var(--hz-success)] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1 text-xs text-[var(--hz-text-secondary)] leading-relaxed">
            <div className="font-semibold text-[var(--hz-text)]">
              External Auth Gate: Required
            </div>
            <p>
              Before sending emails or messages, publishing content publicly, spending money, or modifying external systems, Horizzaa pauses and presents an interactive approval card with the exact draft and target. Nothing happens externally without your click.
            </p>
          </div>
        </div>
      </section>

      {/* Keyboard Shortcuts & Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--hz-text)] flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-[var(--hz-accent)]" aria-hidden="true" />
            <span>Keyboard Shortcuts</span>
          </h2>
          <div className="divide-y divide-[var(--hz-border)]">
            {KEYBOARD_SHORTCUTS.map((item) => (
              <div key={item.keys} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className="text-[var(--hz-text-secondary)]">{item.action}</span>
                <kbd className="px-2 py-1 rounded border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] font-mono text-[11px] text-[var(--hz-text)] shrink-0">
                  {item.keys}
                </kbd>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-[var(--hz-text)] flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-[var(--hz-accent)]" aria-hidden="true" />
            <span>About Horizzaa</span>
          </h2>
          <p className="text-xs text-[var(--hz-text-secondary)] leading-relaxed">
            Horizzaa is a multi-model, tool-augmented AI workspace built for transparent research, writing, coding, file analysis, and custom assistant workflows. Conversations and custom assistants are stored locally in your browser unless you clear them in Settings.
          </p>
          <div className="flex flex-wrap gap-2 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('models')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-[var(--hz-text)]"
            >
              Inspect Models
            </button>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-[var(--hz-text)]"
            >
              Privacy & Themes
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
