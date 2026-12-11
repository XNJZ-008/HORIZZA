import React from 'react';
import { Bell, Check, Trash2 } from 'lucide-react';
import { INTERFACE_PRESETS } from '../lib/horizzaaLogic';
import type {
  AuthorizationLogEntry,
  InterfacePreset,
  LayoutDensity,
  PrivacySettings,
} from '../types/horizzaa';

interface SettingsPageProps {
  interfacePreset: InterfacePreset;
  onChangeInterface: (preset: InterfacePreset) => void;
  layoutDensity: LayoutDensity;
  onChangeLayoutDensity: (density: LayoutDensity) => void;
  privacy: PrivacySettings;
  onUpdatePrivacy: (patch: Partial<PrivacySettings>) => void;
  authLog: AuthorizationLogEntry[];
  onClearHistory: () => void;
}

export function SettingsPage({
  interfacePreset,
  onChangeInterface,
  layoutDensity,
  onChangeLayoutDensity,
  privacy,
  onUpdatePrivacy,
  authLog,
  onClearHistory,
}: SettingsPageProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 space-y-8">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--hz-text)]">
          Interfaces, Privacy & Notifications
        </h1>
        <p className="text-sm text-[var(--hz-text-secondary)]">
          Choose from {INTERFACE_PRESETS.length} changeable UI interfaces and configure authorization safeguards and notifications.
        </p>
      </div>

      {/* Changeable UI Interfaces (7 designs) */}
      <section className="space-y-4">
        <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
          UI Interface Designs ({INTERFACE_PRESETS.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {INTERFACE_PRESETS.map((preset) => {
            const active = interfacePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeInterface(preset.id)}
                aria-pressed={active}
                className={`text-left p-5 rounded-2xl border space-y-3 ${
                  active
                    ? 'border-[var(--hz-accent)] bg-[var(--hz-surface-elevated)]'
                    : 'border-[var(--hz-border)] bg-[var(--hz-surface)] hover:border-[var(--hz-border-strong)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-display text-base font-semibold text-[var(--hz-text)] block">
                      {preset.name}
                    </span>
                    <span className="text-[11px] uppercase tracking-wider text-[var(--hz-text-muted)]">
                      {preset.mode} interface
                    </span>
                  </div>
                  {active && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--hz-accent-strong)]">
                      <Check className="w-4 h-4" aria-hidden="true" />
                      <span>Active</span>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2" aria-hidden="true">
                  {preset.swatches.map((hex) => (
                    <span
                      key={hex}
                      className="w-7 h-7 rounded-lg border border-white/15"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>
                <p className="text-xs text-[var(--hz-text-secondary)] leading-relaxed">
                  {preset.subtitle}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Layout Mode */}
      <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-3">
        <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
          Workspace Layout Mode
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onChangeLayoutDensity('studio')}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold border ${
              layoutDensity === 'studio'
                ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] border-[var(--hz-accent)]'
                : 'border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
            }`}
          >
            Studio View (Thread Sidebar + Context Inspector)
          </button>
          <button
            type="button"
            onClick={() => onChangeLayoutDensity('focus')}
            className={`px-4 py-2.5 rounded-xl text-xs font-semibold border ${
              layoutDensity === 'focus'
                ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] border-[var(--hz-accent)]'
                : 'border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
            }`}
          >
            Focus View (Minimal Distraction-Free Canvas)
          </button>
        </div>
      </section>

      {/* Privacy, Notifications & External Authorization Gates */}
      <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-4">
        <div className="space-y-1">
          <h2 className="font-display text-base font-semibold text-[var(--hz-text)] flex items-center gap-2">
            <Bell className="w-4 h-4 text-[var(--hz-accent)]" aria-hidden="true" />
            <span>Privacy, Notifications & Authorization Gates</span>
          </h2>
          <p className="text-xs text-[var(--hz-text-secondary)]">
            Horizzaa asks for explicit approval before executing consequential actions outside the workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(
            [
              ['confirmBeforeSend', 'Authorize before sending messages or emails'],
              ['confirmBeforePublish', 'Authorize before publishing content publicly'],
              ['confirmBeforeSpend', 'Authorize before spending money or purchasing'],
              ['confirmBeforeExternalChange', 'Authorize before external system modifications'],
              ['saveLocalHistory', 'Keep conversation history in local browser storage'],
              ['notifyOnLongTasks', 'Show step-by-step progress updates during multi-step tasks'],
              ['notifyOnAuthRequests', 'Highlight pending external authorization requests'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] cursor-pointer hover:border-[var(--hz-border-strong)]"
            >
              <span className="text-xs font-medium text-[var(--hz-text)]">{label}</span>
              <input
                type="checkbox"
                checked={privacy[key]}
                onChange={(e) => onUpdatePrivacy({ [key]: e.target.checked })}
                className="w-4 h-4 accent-[var(--hz-accent)]"
              />
            </label>
          ))}
        </div>

        <div className="pt-2 border-t border-[var(--hz-border)] flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-[var(--hz-text-secondary)]">
            Clear locally stored conversations and start fresh.
          </span>
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--hz-border-strong)] text-[var(--hz-danger)] hover:bg-[var(--hz-surface-elevated)]"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear Local History</span>
          </button>
        </div>
      </section>

      {/* Authorization Log */}
      <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-3">
        <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
          Authorization Decision Log
        </h2>
        {authLog.length === 0 ? (
          <p className="text-xs text-[var(--hz-text-secondary)]">
            No external action authorizations have been requested yet.
          </p>
        ) : (
          <div className="divide-y divide-[var(--hz-border)]">
            {authLog.map((entry) => (
              <div key={entry.id} className="py-2.5 flex items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-medium text-[var(--hz-text)]">{entry.title}</div>
                  <div className="text-[var(--hz-text-muted)]">
                    {entry.actionType} · {entry.target}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div
                    className={`font-semibold capitalize ${
                      entry.decision === 'approved' ? 'text-[var(--hz-success)]' : 'text-[var(--hz-warning)]'
                    }`}
                  >
                    {entry.decision}
                  </div>
                  <div className="text-[11px] text-[var(--hz-text-muted)] tabular-nums">
                    {new Date(entry.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
