import React, { useState } from 'react';
import { CheckCircle2, PlugZap, RotateCcw } from 'lucide-react';
import { getModelDefinition, MODEL_ORDER } from '../lib/horizzaaLogic';
import type {
  ModelConfig,
  ModelId,
  ReasoningDepth,
  ResponseLength,
  ResponseStyle,
} from '../types/horizzaa';

interface ModelsPageProps {
  activeModelId: ModelId;
  modelConfigs: Record<ModelId, ModelConfig>;
  onSelectActiveModel: (id: ModelId) => void;
  onUpdateModelConfig: (id: ModelId, patch: Partial<ModelConfig>) => void;
  onResetModelConfig: (id: ModelId) => void;
  onOpenChat: () => void;
}

export function ModelsPage({
  activeModelId,
  modelConfigs,
  onSelectActiveModel,
  onUpdateModelConfig,
  onResetModelConfig,
  onOpenChat,
}: ModelsPageProps) {
  const [inspectingId, setInspectingId] = useState<ModelId>(activeModelId);
  const inspectedModel = getModelDefinition(inspectingId);
  const config = modelConfigs[inspectingId] ?? inspectedModel.defaultConfig;

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--hz-text)]">
            AI Models & Configurations
          </h1>
          <p className="text-sm text-[var(--hz-text-secondary)]">
            Every model keeps its own independent instructions, reasoning profile, and tool permissions.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenChat}
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] transition-colors whitespace-nowrap shrink-0"
        >
          Return to Chat
        </button>
      </div>

      {/* Model Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {MODEL_ORDER.map((id) => {
          const model = getModelDefinition(id);
          const isInspecting = inspectingId === id;
          const isActiveInChat = activeModelId === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setInspectingId(id)}
              className={`text-left p-4 rounded-2xl border transition-colors flex flex-col justify-between gap-4 ${
                isInspecting
                  ? 'border-[var(--hz-accent)] bg-[var(--hz-surface-elevated)]'
                  : 'border-[var(--hz-border)] bg-[var(--hz-surface)] hover:border-[var(--hz-border-strong)]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-semibold text-[var(--hz-text)]">
                    {model.name}
                  </span>
                  {model.connected ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--hz-success)] shrink-0" aria-hidden="true" />
                  ) : (
                    <PlugZap className="w-4 h-4 text-[var(--hz-warning)] shrink-0" aria-hidden="true" />
                  )}
                </div>
                <div className="text-xs text-[var(--hz-text-muted)]">
                  {model.connectionStatusText} · {model.contextWindowLabel}
                </div>
                <p className="text-xs text-[var(--hz-text-secondary)] leading-relaxed">
                  {model.tagline}
                </p>
              </div>

              <div className="pt-2 border-t border-[var(--hz-border)] flex items-center justify-between text-xs">
                <span className="text-[var(--hz-text-muted)]">
                  {isActiveInChat ? 'Active in chat' : 'Click to configure'}
                </span>
                <span className="font-medium text-[var(--hz-accent-strong)]">
                  {isInspecting ? 'Editing' : 'Open'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Dedicated Per-Model Configuration Panel */}
      <section
        aria-label={`Configuration for ${inspectedModel.name}`}
        className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-6 space-y-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--hz-border)]">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-xl font-bold text-[var(--hz-text)]">
                {inspectedModel.name} Configuration
              </h2>
              <span
                className={`text-xs font-medium ${
                  inspectedModel.connected ? 'text-[var(--hz-success)]' : 'text-[var(--hz-warning)]'
                }`}
              >
                {inspectedModel.providerLabel}
              </span>
            </div>
            <p className="text-xs text-[var(--hz-text-secondary)] max-w-2xl">
              {inspectedModel.unavailableReason ??
                'Connected and active in Horizzaa’s server-side runtime with smart live search grounding, file inspection, and independent settings.'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onResetModelConfig(inspectingId)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset Defaults</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectActiveModel(inspectingId)}
              disabled={activeModelId === inspectingId}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] disabled:opacity-50 transition-colors"
            >
              {activeModelId === inspectingId ? 'Currently Active' : `Use ${inspectedModel.name} in Chat`}
            </button>
          </div>
        </div>

        {/* Settings Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <label
              htmlFor="model-reasoning-depth"
              className="block text-xs font-semibold text-[var(--hz-text)]"
            >
              Reasoning Depth
            </label>
            <select
              id="model-reasoning-depth"
              value={config.reasoningDepth}
              onChange={(e) =>
                onUpdateModelConfig(inspectingId, {
                  reasoningDepth: e.target.value as ReasoningDepth,
                })
              }
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)] focus:outline-none focus:border-[var(--hz-accent)]"
            >
              <option value="low">Low (Fastest latency)</option>
              <option value="medium">Medium (Balanced)</option>
              <option value="high">High (Deep multi-step reasoning)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="model-response-style"
              className="block text-xs font-semibold text-[var(--hz-text)]"
            >
              Communication Style
            </label>
            <select
              id="model-response-style"
              value={config.style}
              onChange={(e) =>
                onUpdateModelConfig(inspectingId, {
                  style: e.target.value as ResponseStyle,
                })
              }
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)] focus:outline-none focus:border-[var(--hz-accent)]"
            >
              <option value="concise">Concise</option>
              <option value="balanced">Balanced & Friendly</option>
              <option value="analytical">Analytical</option>
              <option value="editorial">Editorial</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="model-response-length"
              className="block text-xs font-semibold text-[var(--hz-text)]"
            >
              Response Scope
            </label>
            <select
              id="model-response-length"
              value={config.maxResponseLength}
              onChange={(e) =>
                onUpdateModelConfig(inspectingId, {
                  maxResponseLength: e.target.value as ResponseLength,
                })
              }
              className="w-full px-3 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)] focus:outline-none focus:border-[var(--hz-accent)]"
            >
              <option value="concise">Short & Direct</option>
              <option value="standard">Standard</option>
              <option value="detailed">Comprehensive</option>
            </select>
          </div>
        </div>

        {/* Model-Specific System Instructions */}
        <div className="space-y-1.5">
          <label
            htmlFor="model-system-prompt"
            className="block text-xs font-semibold text-[var(--hz-text)]"
          >
            System Instructions for {inspectedModel.name}
          </label>
          <textarea
            id="model-system-prompt"
            rows={3}
            value={config.systemPrompt}
            onChange={(e) =>
              onUpdateModelConfig(inspectingId, { systemPrompt: e.target.value })
            }
            placeholder={`Add custom instructions specific to ${inspectedModel.name}...`}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)] focus:outline-none focus:border-[var(--hz-accent)]"
          />
        </div>

        {/* Per-Model Tool Permissions */}
        <div className="space-y-3">
          <h3 className="text-xs font-semibold text-[var(--hz-text)]">
            Tool Permissions & Safeguards ({inspectedModel.name})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(
              [
                ['webSearchEnabled', 'Web Search & Source Links'],
                ['urlContextEnabled', 'URL Page Inspection'],
                ['fileAnalysisEnabled', 'File & Image Analysis'],
                ['codeToolsEnabled', 'Coding & Studio Tools'],
                ['askClarifyingQuestions', 'Ask Clarifying Questions When Needed'],
                ['requireExternalAuth', 'Require Auth Before External Actions'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] cursor-pointer hover:border-[var(--hz-border-strong)]"
              >
                <span className="text-xs font-medium text-[var(--hz-text)]">{label}</span>
                <input
                  type="checkbox"
                  checked={config[key]}
                  onChange={(e) =>
                    onUpdateModelConfig(inspectingId, { [key]: e.target.checked })
                  }
                  className="w-4 h-4 accent-[var(--hz-accent)]"
                />
              </label>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
