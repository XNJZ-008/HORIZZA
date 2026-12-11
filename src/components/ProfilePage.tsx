import React, { useState } from 'react';
import { Check, User } from 'lucide-react';
import { INTERFACE_PRESETS, MODEL_ORDER, getModelDefinition } from '../lib/horizzaaLogic';
import type { InterfacePreset, ModelId, UserProfile } from '../types/horizzaa';

interface ProfilePageProps {
  profile: UserProfile;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  interfacePreset: InterfacePreset;
  onChangeInterface: (preset: InterfacePreset) => void;
  stats: {
    threadCount: number;
    assistantCount: number;
    taskCount: number;
    authCount: number;
  };
}

export function ProfilePage({
  profile,
  onUpdateProfile,
  interfacePreset,
  onChangeInterface,
  stats,
}: ProfilePageProps) {
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-8 py-6 space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--hz-text)]">
          Profile & Workspace Preferences
        </h1>
        <p className="text-sm text-[var(--hz-text-secondary)]">
          Manage your account details, default model, and workspace appearance preferences.
        </p>
      </div>

      {/* Account Summary Header */}
      <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <img
            src="/src/assets/images/horizzaa_avatar_user_1796964762902.jpg"
            alt={profile.displayName || 'Workspace member'}
            referrerPolicy="no-referrer"
            className="w-16 h-16 rounded-2xl object-cover border border-[var(--hz-border-strong)]"
          />
          <div className="space-y-0.5">
            <h2 className="font-display text-lg font-bold text-[var(--hz-text)]">
              {profile.displayName || 'Workspace Member'}
            </h2>
            <p className="text-xs text-[var(--hz-text-secondary)]">{profile.roleTitle}</p>
            <p className="text-xs text-[var(--hz-text-muted)]">
              {profile.email || 'Local workspace session'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 sm:pt-0 border-t sm:border-t-0 border-[var(--hz-border)] text-center">
          <div>
            <div className="font-display text-lg font-bold tabular-nums text-[var(--hz-text)]">
              {stats.threadCount}
            </div>
            <div className="text-[11px] text-[var(--hz-text-muted)]">Saved Chats</div>
          </div>
          <div>
            <div className="font-display text-lg font-bold tabular-nums text-[var(--hz-text)]">
              {stats.assistantCount}
            </div>
            <div className="text-[11px] text-[var(--hz-text-muted)]">Assistants</div>
          </div>
          <div>
            <div className="font-display text-lg font-bold tabular-nums text-[var(--hz-text)]">
              {stats.taskCount}
            </div>
            <div className="text-[11px] text-[var(--hz-text-muted)]">Tasks</div>
          </div>
          <div>
            <div className="font-display text-lg font-bold tabular-nums text-[var(--hz-text)]">
              {stats.authCount}
            </div>
            <div className="text-[11px] text-[var(--hz-text-muted)]">Auth Events</div>
          </div>
        </div>
      </section>

      {/* Account Form */}
      <form
        onSubmit={handleSaveSubmit}
        className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold text-[var(--hz-text)] flex items-center gap-2">
            <User className="w-4 h-4 text-[var(--hz-accent)]" aria-hidden="true" />
            <span>Account Details</span>
          </h2>
          {savedBanner && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--hz-success)]">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Preferences saved</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="profile-name" className="block text-xs font-semibold text-[var(--hz-text)]">
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={profile.displayName}
              onChange={(e) => onUpdateProfile({ displayName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-email" className="block text-xs font-semibold text-[var(--hz-text)]">
              Email Address
            </label>
            <input
              id="profile-email"
              type="email"
              value={profile.email}
              onChange={(e) => onUpdateProfile({ email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-role" className="block text-xs font-semibold text-[var(--hz-text)]">
              Role / Discipline
            </label>
            <input
              id="profile-role"
              type="text"
              value={profile.roleTitle}
              onChange={(e) => onUpdateProfile({ roleTitle: e.target.value })}
              placeholder="e.g. Product Engineer, Researcher"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="profile-default-model" className="block text-xs font-semibold text-[var(--hz-text)]">
              Default Startup Model
            </label>
            <select
              id="profile-default-model"
              value={profile.defaultModelId}
              onChange={(e) => onUpdateProfile({ defaultModelId: e.target.value as ModelId })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)]"
            >
              {MODEL_ORDER.map((id) => {
                const m = getModelDefinition(id);
                return (
                  <option key={id} value={id}>
                    {m.name} ({m.connectionStatusText})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="profile-goal" className="block text-xs font-semibold text-[var(--hz-text)]">
            Workspace Focus Note
          </label>
          <textarea
            id="profile-goal"
            rows={2}
            value={profile.workspaceGoal}
            onChange={(e) => onUpdateProfile({ workspaceGoal: e.target.value })}
            placeholder="Describe how you use Horizzaa most often..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)]"
          />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-[var(--hz-text)]">Preferred UI Interface</div>
          <div className="flex flex-wrap gap-2">
            {INTERFACE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeInterface(preset.id)}
                className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-medium ${
                  interfacePreset === preset.id
                    ? 'border-[var(--hz-accent)] bg-[var(--hz-accent-soft)] text-[var(--hz-text)]'
                    : 'border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] text-[var(--hz-text-secondary)]'
                }`}
              >
                <span
                  className="w-3 h-3 rounded-full border border-white/20"
                  style={{ backgroundColor: preset.swatches[2] }}
                  aria-hidden="true"
                />
                <span>{preset.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)]"
          >
            Save Profile Preferences
          </button>
        </div>
      </form>
    </div>
  );
}
