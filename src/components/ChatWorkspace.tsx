import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  Bot,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  FileText,
  Globe,
  HelpCircle,
  Link2,
  PanelRight,
  Paperclip,
  PauseCircle,
  PlugZap,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Square,
  Wrench,
  X,
} from 'lucide-react';
import {
  formatBytes,
  getModelDefinition,
  MODEL_ORDER,
  TOOL_EXPLANATIONS,
  validateAttachmentInput,
} from '../lib/horizzaaLogic';
import type {
  AuthorizationProposal,
  ChatAttachment,
  ChatThread,
  LayoutDensity,
  ModelConfig,
  ModelId,
  ServerConnectionHealth,
} from '../types/horizzaa';
import { MarkdownRenderer } from './MarkdownRenderer';
import { RadialRingChart } from './RadialRingChart';

interface ChatWorkspaceProps {
  thread: ChatThread;
  activeModelId: ModelId;
  modelConfigs: Record<ModelId, ModelConfig>;
  onSelectModel: (modelId: ModelId) => void;
  onSendMessage: (
    prompt: string,
    attachments: ChatAttachment[],
    tools: { webSearch: boolean; urlContext: boolean; fileAnalysis: boolean; codeTools: boolean },
    overrideModelId?: ModelId,
  ) => void;
  isStreaming: boolean;
  onStopStreaming: () => void;
  onDecideAuthorization: (
    messageId: string,
    proposal: AuthorizationProposal,
    decision: 'approved' | 'declined',
  ) => void;
  onOpenModelsPage: () => void;
  onOpenSettingsPage: () => void;
  onOpenCodeInStudio: (code: string, language: string) => void;
  layoutDensity: LayoutDensity;
  composerDraft: string;
  onComposerDraftChange: (val: string) => void;
  toolOverrides: { webSearch: boolean; urlContext: boolean; fileAnalysis: boolean; codeTools: boolean };
  onToolOverridesChange: (next: {
    webSearch: boolean;
    urlContext: boolean;
    fileAnalysis: boolean;
    codeTools: boolean;
  }) => void;
  connectionHealth: ServerConnectionHealth;
  onRefreshHealth: () => void;
}

const STARTER_PROMPTS = [
  {
    title: 'Research this topic',
    subtitle: 'Verify current facts with source links',
    prompt: 'What are the latest TypeScript 7.0 compiler performance updates? Summarize with citations.',
  },
  {
    title: 'Summarize this file',
    subtitle: 'Analyze uploaded PDFs, docs, CSVs, or code',
    prompt: 'Summarize this file’s key takeaways, metrics, and potential risks.',
  },
  {
    title: 'Write & Edit Draft',
    subtitle: 'Refine clarity without losing tone',
    prompt:
      'Edit a concise product launch announcement for our engineering blog and explain the improvements made.',
  },
  {
    title: 'Authorized Action Check',
    subtitle: 'Test external confirmation gate',
    prompt:
      'Draft an update email to product-team@example.com summarizing our Q4 milestone progress and ask before sending.',
  },
];

const COMPOSER_EXAMPLES = [
  {
    label: 'Summarize this file',
    prompt: 'Summarize the attached file into key points, figures, and recommended next steps.',
  },
  {
    label: 'Research this topic',
    prompt: 'Research the latest verified updates on [topic] and include source citations.',
  },
  {
    label: 'Review & refactor code',
    prompt: 'Review this TypeScript snippet for bugs, edge cases, and cleaner structure:',
  },
  {
    label: 'Draft with approval gate',
    prompt: 'Draft a status email to [recipient] about [milestone] and request authorization before sending.',
  },
];

export function ChatWorkspace({
  thread,
  activeModelId,
  modelConfigs,
  onSelectModel,
  onSendMessage,
  isStreaming,
  onStopStreaming,
  onDecideAuthorization,
  onOpenModelsPage,
  onOpenSettingsPage,
  onOpenCodeInStudio,
  layoutDensity,
  composerDraft,
  onComposerDraftChange,
  toolOverrides,
  onToolOverridesChange,
  connectionHealth,
  onRefreshHealth,
}: ChatWorkspaceProps) {
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [statusExplainOpen, setStatusExplainOpen] = useState(false);
  const [toolsExplainOpen, setToolsExplainOpen] = useState(false);
  const [authExplainOpen, setAuthExplainOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const activeModel = getModelDefinition(activeModelId);
  const activeConfig = modelConfigs[activeModelId] ?? activeModel.defaultConfig;

  const isLiveReady =
    activeModel.connected && connectionHealth.ok && connectionHealth.geminiConfigured;

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [thread.messages.length, isStreaming]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModelMenuOpen(false);
        setStatusExplainOpen(false);
        setMobileInspectorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setAttachmentError(null);

    const next: ChatAttachment[] = [];
    for (const file of Array.from(files).slice(0, 5 - attachments.length)) {
      const check = validateAttachmentInput({
        name: file.name,
        mimeType: file.type,
        size: file.size,
      });
      if (!check.ok) {
        setAttachmentError(check.reason);
        continue;
      }

      if (check.kind === 'text') {
        const textContent = await file.text();
        next.push({
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type || 'text/plain',
          size: file.size,
          kind: 'text',
          textContent,
        });
      } else {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.readAsDataURL(file);
        });
        const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
        next.push({
          id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type,
          size: file.size,
          kind: check.kind,
          base64Data,
          previewUrl: check.kind === 'image' ? dataUrl : undefined,
        });
      }
    }

    if (next.length > 0) {
      setAttachments((prev) => [...prev, ...next].slice(0, 5));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isStreaming) return;
    const trimmed = composerDraft.trim();
    if (!trimmed && attachments.length === 0) return;

    onSendMessage(trimmed || 'Please analyze the attached file(s).', attachments, toolOverrides);
    onComposerDraftChange('');
    setAttachments([]);
    setAttachmentError(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  const applyPromptExample = (promptText: string) => {
    onComposerDraftChange(promptText);
    composerRef.current?.focus();
  };

  const enabledToolCount = [
    toolOverrides.webSearch,
    toolOverrides.urlContext,
    toolOverrides.fileAnalysis,
    toolOverrides.codeTools,
  ].filter(Boolean).length;

  const recentSources = thread.messages
    .flatMap((m) => m.sources ?? [])
    .filter((src, idx, arr) => arr.findIndex((s) => s.url === src.url) === idx)
    .slice(0, 8);

  const inspectorBody = (
    <>
      {/* Active Model Summary & Connection Clarity */}
      <section className="rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-[var(--hz-text)]">Active Model</h2>
          <span
            className={`inline-flex items-center gap-1 text-xs font-semibold ${
              isLiveReady ? 'text-[var(--hz-success)]' : 'text-[var(--hz-warning)]'
            }`}
          >
            {isLiveReady ? (
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <PlugZap className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>
              {activeModel.connected
                ? isLiveReady
                  ? 'Connected'
                  : 'Disconnected'
                : 'Not connected'}
            </span>
          </span>
        </div>

        <div className="space-y-1">
          <div className="font-display text-base font-bold text-[var(--hz-text)]">
            {activeModel.name}
          </div>
          <p className="text-xs text-[var(--hz-text-secondary)]">{activeModel.providerLabel}</p>
        </div>

        <button
          type="button"
          onClick={() => setStatusExplainOpen((o) => !o)}
          aria-expanded={statusExplainOpen}
          className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] text-xs text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)] hover:border-[var(--hz-border-strong)]"
        >
          <span className="inline-flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-[var(--hz-accent)]" aria-hidden="true" />
            <span>What does this status mean?</span>
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 transition-transform ${statusExplainOpen ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </button>

        {statusExplainOpen && (
          <div className="p-3 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] text-xs text-[var(--hz-text-secondary)] space-y-2 leading-relaxed">
            <p>
              <strong className="text-[var(--hz-text)]">{activeModel.name}</strong> ({activeModel.providerLabel}) routes requests securely through Horizzaa’s server-side runtime with smart live web search and file inspection.
            </p>
            <p>
              <strong className="text-[var(--hz-text)]">If it disconnects:</strong> streaming stops cleanly, your draft and chat history stay saved locally, and you can retry or switch models without losing progress.
            </p>
            <button
              type="button"
              onClick={onRefreshHealth}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--hz-accent-strong)] hover:underline"
            >
              <RefreshCw className="w-3 h-3" aria-hidden="true" />
              <span>
                Verify Connection ({connectionHealth.latencyMs ? `${connectionHealth.latencyMs}ms` : 'Check'})
              </span>
            </button>
          </div>
        )}

        <div className="pt-2 border-t border-[var(--hz-border)] space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-[var(--hz-text-secondary)]">Reasoning</span>
            <span className="capitalize font-medium text-[var(--hz-text)]">{activeConfig.reasoningDepth}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[var(--hz-text-secondary)]">Style</span>
            <span className="capitalize font-medium text-[var(--hz-text)]">{activeConfig.style}</span>
          </div>
          <button
            type="button"
            onClick={() => setAuthExplainOpen((o) => !o)}
            aria-expanded={authExplainOpen}
            className="w-full flex items-center justify-between gap-2 py-1 rounded text-left hover:text-[var(--hz-accent-strong)]"
          >
            <span className="text-[var(--hz-text-secondary)] underline decoration-dotted underline-offset-4">
              External Auth Gate
            </span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--hz-text)]">
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--hz-success)]" aria-hidden="true" />
              <span>{activeConfig.requireExternalAuth ? 'Required' : 'Off'}</span>
            </span>
          </button>

          {authExplainOpen && (
            <div className="p-3 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] text-xs text-[var(--hz-text-secondary)] space-y-2 leading-relaxed">
              <p>
                Horizzaa pauses and asks for your explicit click on an approval card before:
              </p>
              <ul className="list-disc pl-4 space-y-1">
                <li>Sending emails or external messages</li>
                <li>Publishing posts or public content</li>
                <li>Spending money or placing orders</li>
                <li>Making external system changes</li>
              </ul>
              <button
                type="button"
                onClick={onOpenSettingsPage}
                className="text-xs font-semibold text-[var(--hz-accent-strong)] hover:underline"
              >
                Adjust approval rules in Settings
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Interactive Tool Readiness & Explanation */}
      <section className="rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-[var(--hz-text)]">
            Tool Readiness
          </h2>
          <button
            type="button"
            onClick={() => setToolsExplainOpen((o) => !o)}
            aria-expanded={toolsExplainOpen}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--hz-accent-strong)] hover:underline"
          >
            <Wrench className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{enabledToolCount}/4 Tools active</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setToolsExplainOpen((o) => !o)}
          aria-expanded={toolsExplainOpen}
          aria-label={`Inspect and toggle ${enabledToolCount} of 4 active tools`}
          className="w-full text-left rounded-xl p-1 hover:bg-[var(--hz-surface-subtle)]"
        >
          <RadialRingChart
            connectedModelsCount={isLiveReady ? 4 : 0}
            totalModelsCount={4}
            activeToolsCount={enabledToolCount}
            totalToolsCount={4}
          />
          <div className="mt-2 text-center text-[11px] text-[var(--hz-accent-strong)] font-medium">
            {toolsExplainOpen ? 'Hide tool details' : 'Click to inspect & toggle tools'}
          </div>
        </button>

        {toolsExplainOpen && (
          <div className="pt-2 border-t border-[var(--hz-border)] space-y-2.5">
            {TOOL_EXPLANATIONS.map((tool) => {
              const active = toolOverrides[tool.key];
              return (
                <div
                  key={tool.key}
                  className="p-2.5 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--hz-text)]">{tool.label}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onToolOverridesChange({ ...toolOverrides, [tool.key]: !active })
                      }
                      aria-pressed={active}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                        active
                          ? 'border-[var(--hz-accent)] bg-[var(--hz-accent-soft)] text-[var(--hz-text)]'
                          : 'border-[var(--hz-border)] text-[var(--hz-text-secondary)]'
                      }`}
                    >
                      {active ? (
                        <CheckCircle2 className="w-3 h-3 text-[var(--hz-success)]" aria-hidden="true" />
                      ) : (
                        <PauseCircle className="w-3 h-3 text-[var(--hz-text-muted)]" aria-hidden="true" />
                      )}
                      <span>{active ? 'Active' : 'Paused'}</span>
                    </button>
                  </div>
                  <p className="text-[11px] text-[var(--hz-text-secondary)] leading-relaxed">
                    {tool.description}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Grounded Sources Collected in Thread */}
      <section className="rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-[var(--hz-text)]">
            Thread Citations
          </h2>
          {recentSources.length > 0 && (
            <span className="text-xs font-semibold tabular-nums text-[var(--hz-accent-strong)]">
              {recentSources.length} links
            </span>
          )}
        </div>
        {recentSources.length === 0 ? (
          <p className="text-xs text-[var(--hz-text-secondary)]">
            Source links retrieved during research replies will appear here for quick access.
          </p>
        ) : (
          <ul className="space-y-2">
            {recentSources.map((src, idx) => (
              <li key={src.url}>
                <a
                  href={src.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2 text-xs hover:text-[var(--hz-accent-strong)] p-1.5 -mx-1.5 rounded-lg hover:bg-[var(--hz-surface-subtle)]"
                >
                  <span className="font-mono text-[11px] font-semibold text-[var(--hz-accent)] shrink-0">
                    [{idx + 1}]
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-[var(--hz-text)] truncate">{src.title}</div>
                    <div className="text-[11px] text-[var(--hz-text-muted)] truncate">{src.domain}</div>
                  </div>
                  <ExternalLink className="w-3 h-3 text-[var(--hz-text-muted)] shrink-0 mt-0.5" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );

  return (
    <div className="h-full flex overflow-hidden relative">
      {/* Primary Chat Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Active Model & Workspace Strip */}
        <div className="shrink-0 px-4 md:px-6 py-2.5 border-b border-[var(--hz-border)] bg-[var(--hz-surface)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="relative min-w-0">
              <button
                type="button"
                onClick={() => setModelMenuOpen((o) => !o)}
                aria-expanded={modelMenuOpen}
                aria-label={`Select AI model (active: ${activeModel.name})`}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] hover:border-[var(--hz-accent)] text-left max-w-full"
              >
                {isLiveReady ? (
                  <CheckCircle2 className="w-4 h-4 text-[var(--hz-success)] shrink-0" aria-hidden="true" />
                ) : (
                  <PlugZap className="w-4 h-4 text-[var(--hz-warning)] shrink-0" aria-hidden="true" />
                )}
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-display text-xs sm:text-sm font-semibold text-[var(--hz-text)] truncate">
                    {activeModel.name}
                  </span>
                  <span className="hidden sm:inline text-xs text-[var(--hz-text-secondary)] whitespace-nowrap shrink-0">
                    ·{' '}
                    {activeModel.connected
                      ? isLiveReady
                        ? 'Connected'
                        : 'Disconnected'
                      : activeModel.connectionStatusText}
                  </span>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[var(--hz-text-secondary)] shrink-0" aria-hidden="true" />
              </button>

              {modelMenuOpen && (
                <div
                  role="menu"
                  aria-label="Selectable AI models"
                  className="absolute left-0 top-full mt-2 w-[340px] max-w-[calc(100vw-2rem)] z-30 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface)] p-2 shadow-xl space-y-1"
                >
                  {MODEL_ORDER.map((id) => {
                    const m = getModelDefinition(id);
                    const isSelected = id === activeModelId;
                    const cfg = modelConfigs[id];
                    return (
                      <button
                        key={id}
                        type="button"
                        role="menuitemradio"
                        aria-checked={isSelected}
                        onClick={() => {
                          onSelectModel(id);
                          setModelMenuOpen(false);
                        }}
                        className={`w-full text-left p-2.5 rounded-lg border ${
                          isSelected
                            ? 'bg-[var(--hz-accent-soft)] border-[var(--hz-accent)]'
                            : 'border-transparent hover:bg-[var(--hz-surface-elevated)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-[var(--hz-text)]">
                            {m.name}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap ${
                              m.connected ? 'text-[var(--hz-success)]' : 'text-[var(--hz-warning)]'
                            }`}
                          >
                            {m.connected ? (
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <PlugZap className="w-3 h-3" aria-hidden="true" />
                            )}
                            <span>{m.connected ? 'Connected' : 'Connect later'}</span>
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[var(--hz-text-secondary)] line-clamp-2">
                          {m.tagline}
                        </p>
                        <div className="mt-1.5 text-[11px] text-[var(--hz-text-muted)]">
                          Reasoning: {cfg.reasoningDepth} · Style: {cfg.style}
                        </div>
                      </button>
                    );
                  })}
                  <div className="pt-1 border-t border-[var(--hz-border)]">
                    <button
                      type="button"
                      onClick={() => {
                        setModelMenuOpen(false);
                        onOpenModelsPage();
                      }}
                      className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold text-[var(--hz-accent-strong)] hover:bg-[var(--hz-surface-elevated)]"
                    >
                      <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Configure Each Model</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {thread.assistantName && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-[var(--hz-accent-strong)] truncate">
                <Bot className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{thread.assistantName}</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[var(--hz-text-secondary)] shrink-0">
            <button
              type="button"
              onClick={() => setMobileInspectorOpen((v) => !v)}
              aria-expanded={mobileInspectorOpen}
              aria-label="Toggle tools and citations inspector"
              className="xl:hidden inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-[var(--hz-text)] hover:border-[var(--hz-accent)] whitespace-nowrap shrink-0"
            >
              <PanelRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Tools ({enabledToolCount}/4)</span>
            </button>
            <button
              type="button"
              onClick={onOpenModelsPage}
              aria-label="Model configuration"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[var(--hz-border)] hover:border-[var(--hz-border-strong)] text-[var(--hz-text)] whitespace-nowrap shrink-0"
            >
              <Sliders className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Model Config</span>
            </button>
          </div>
        </div>

        {/* Disconnected API Warning Banner */}
        {activeModel.connected && !isLiveReady && (
          <div className="shrink-0 px-4 md:px-6 py-2.5 border-b border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[var(--hz-text-secondary)]">
              <AlertTriangle className="w-4 h-4 text-[var(--hz-warning)] shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-[var(--hz-text)]">Horizzaa Live appears disconnected.</strong> Your draft and conversation history remain saved locally. Check server connectivity or API configuration before sending.
              </span>
            </div>
            <button
              type="button"
              onClick={onRefreshHealth}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-[var(--hz-text)] hover:border-[var(--hz-accent)]"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry Connection</span>
            </button>
          </div>
        )}

        {/* Unconnected External Model Slot Banner */}
        {!activeModel.connected && (
          <div className="shrink-0 px-4 md:px-6 py-2.5 border-b border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[var(--hz-text-secondary)]">
              <AlertTriangle className="w-4 h-4 text-[var(--hz-warning)] shrink-0" aria-hidden="true" />
              <span>
                <strong className="text-[var(--hz-text)]">{activeModel.name}</strong> is selected as a pre-configured slot and is not connected to a live API yet.
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSelectModel('horizzaa-live')}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] whitespace-nowrap shrink-0"
            >
              Switch to Horizzaa Live
            </button>
          </div>
        )}

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-6">
          <div className="max-w-3xl mx-auto space-y-6">
            {thread.messages.length === 0 ? (
              <div className="py-4 space-y-6">
                <div className="space-y-2">
                  <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-[var(--hz-text)]">
                    {thread.assistantName
                      ? `${thread.assistantName} is ready`
                      : 'How can Horizzaa help today?'}
                  </h1>
                  <p className="text-sm md:text-base text-[var(--hz-text-secondary)] max-w-2xl">
                    Pick a starter prompt below, attach files for inspection, or ask a question with live web sources and explicit approval gates.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.title}
                      type="button"
                      onClick={() => applyPromptExample(item.prompt)}
                      className="text-left p-4 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface)] hover:border-[var(--hz-accent)] space-y-1"
                    >
                      <div className="font-display text-sm font-semibold text-[var(--hz-text)]">
                        {item.title}
                      </div>
                      <div className="text-xs text-[var(--hz-text-secondary)]">{item.subtitle}</div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              thread.messages.map((msg) => {
                const sourcesAnchorId = `sources_${msg.id}`;
                return (
                  <article
                    key={msg.id}
                    className={`rounded-2xl p-4 md:p-5 border ${
                      msg.role === 'user'
                        ? 'bg-[var(--hz-surface-elevated)] border-[var(--hz-border-strong)] ml-auto max-w-[92%]'
                        : 'bg-[var(--hz-surface)] border-[var(--hz-border)]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 text-xs text-[var(--hz-text-muted)]">
                      <span className="font-semibold text-[var(--hz-text-secondary)]">
                        {msg.role === 'user' ? 'You' : `Horizzaa · ${msg.modelName}`}
                      </span>
                      <div className="flex items-center gap-3">
                        {msg.sources && msg.sources.length > 0 && (
                          <a
                            href={`#${sourcesAnchorId}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--hz-accent-strong)] hover:underline"
                          >
                            <Globe className="w-3 h-3" aria-hidden="true" />
                            <span>{msg.sources.length} Sources</span>
                          </a>
                        )}
                        <span className="tabular-nums">
                          {new Date(msg.createdAt).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>

                    {/* Attached Files on Message */}
                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 mb-3">
                        {msg.attachments.map((att) => (
                          <div
                            key={att.id}
                            className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] text-xs"
                          >
                            <FileText className="w-3.5 h-3.5 text-[var(--hz-accent)] shrink-0" aria-hidden="true" />
                            <span className="truncate max-w-[180px] text-[var(--hz-text)]">{att.name}</span>
                            <span className="text-[var(--hz-text-muted)] tabular-nums">
                              {formatBytes(att.size)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Progress Steps */}
                    {msg.progressSteps && msg.progressSteps.length > 0 && (
                      <div className="mb-3 pb-3 border-b border-[var(--hz-border)] space-y-1">
                        {msg.progressSteps.map((step, sIdx) => (
                          <div
                            key={`${step.step}_${sIdx}`}
                            className="flex items-center gap-2 text-xs text-[var(--hz-text-secondary)]"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-[var(--hz-accent)] shrink-0" aria-hidden="true" />
                            <span>{step.label}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Multi-Step Task Plan */}
                    {msg.taskPlan && msg.taskPlan.length > 0 && (
                      <div className="mb-4 p-3.5 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] space-y-2">
                        <div className="text-xs font-semibold text-[var(--hz-text)]">Task Plan</div>
                        <ol className="space-y-1.5 text-xs text-[var(--hz-text-secondary)]">
                          {msg.taskPlan.map((step, idx) => (
                            <li key={step.id} className="flex items-start gap-2">
                              <span className="font-mono tabular-nums text-[var(--hz-accent)]">
                                {idx + 1}.
                              </span>
                              <div>
                                <span className="text-[var(--hz-text)] font-medium">{step.title}</span>
                                {step.detail && (
                                  <span className="block text-[var(--hz-text-secondary)]">{step.detail}</span>
                                )}
                              </div>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {/* Message Body */}
                    {msg.content && (
                      <MarkdownRenderer
                        content={msg.content}
                        onOpenCodeInStudio={onOpenCodeInStudio}
                      />
                    )}

                    {/* Unconnected Model Notice */}
                    {msg.unconnectedModelNotice && (
                      <div className="mt-3 p-3.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-subtle)] space-y-3">
                        <div className="flex items-start gap-2.5">
                          <PlugZap className="w-4 h-4 text-[var(--hz-warning)] shrink-0 mt-0.5" aria-hidden="true" />
                          <div className="text-xs text-[var(--hz-text-secondary)] space-y-1">
                            <p className="font-semibold text-[var(--hz-text)]">
                              {msg.unconnectedModelNotice.requestedModelName} is not connected yet
                            </p>
                            <p>
                              You can keep configuring {msg.unconnectedModelNotice.requestedModelName} for future integration, or run this prompt now using the connected Horizzaa Live engine.
                            </p>
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              onSendMessage(
                                msg.unconnectedModelNotice!.originalPrompt,
                                msg.attachments ?? [],
                                toolOverrides,
                                'horizzaa-live',
                              )
                            }
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)]"
                          >
                            Run with Horizzaa Live (Connected)
                          </button>
                          <button
                            type="button"
                            onClick={onOpenModelsPage}
                            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--hz-border)] text-[var(--hz-text)] hover:border-[var(--hz-border-strong)]"
                          >
                            Inspect Model Status
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Error Display */}
                    {msg.error && (
                      <div className="mt-3 p-3 rounded-xl border border-[var(--hz-danger)] bg-[var(--hz-surface-subtle)] text-xs text-[var(--hz-danger)]">
                        {msg.error}
                      </div>
                    )}

                    {/* Explicit Authorization Gate Card */}
                    {msg.authorization && (
                      <div className="mt-4 p-4 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-subtle)] space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2">
                            {msg.authorization.decision === 'approved' ? (
                              <ShieldCheck className="w-4 h-4 text-[var(--hz-success)] shrink-0" aria-hidden="true" />
                            ) : (
                              <ShieldAlert className="w-4 h-4 text-[var(--hz-warning)] shrink-0" aria-hidden="true" />
                            )}
                            <div>
                              <div className="font-display text-sm font-semibold text-[var(--hz-text)]">
                                {msg.authorization.title}
                              </div>
                              <div className="text-xs text-[var(--hz-text-secondary)]">
                                Target: {msg.authorization.target} · Impact: {msg.authorization.estimatedImpact}
                              </div>
                            </div>
                          </div>
                          <span className="text-xs font-semibold capitalize text-[var(--hz-text)]">
                            {msg.authorization.decision}
                          </span>
                        </div>

                        <p className="text-xs text-[var(--hz-text-secondary)]">
                          {msg.authorization.summary}
                        </p>

                        {msg.authorization.draftContent && (
                          <pre className="p-3 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-code-bg)] text-xs font-mono whitespace-pre-wrap text-[var(--hz-text)]">
                            {msg.authorization.draftContent}
                          </pre>
                        )}

                        {msg.authorization.decision === 'pending' && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                onDecideAuthorization(msg.id, msg.authorization!, 'approved')
                              }
                              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)]"
                            >
                              Authorize Action
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onDecideAuthorization(msg.id, msg.authorization!, 'declined')
                              }
                              className="px-3.5 py-2 rounded-lg text-xs font-medium border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]"
                            >
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Prominent Citations & Source Links Area */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div
                        id={sourcesAnchorId}
                        className="mt-4 p-3.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-subtle)] space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--hz-text)]">
                            <Globe className="w-3.5 h-3.5 text-[var(--hz-accent)]" aria-hidden="true" />
                            <span>Citations & Verified Sources ({msg.sources.length})</span>
                          </div>
                          <span className="text-[11px] text-[var(--hz-text-secondary)]">
                            Click any link to verify
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {msg.sources.map((src, idx) => (
                            <a
                              key={src.url}
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface)] hover:border-[var(--hz-accent)] text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-mono text-[11px] font-semibold text-[var(--hz-accent-strong)] shrink-0">
                                  [{idx + 1}]
                                </span>
                                <div className="min-w-0">
                                  <div className="font-medium text-[var(--hz-text)] truncate">
                                    {src.title}
                                  </div>
                                  <div className="text-[11px] text-[var(--hz-text-muted)] truncate">
                                    {src.domain}
                                  </div>
                                </div>
                              </div>
                              <ExternalLink className="w-3.5 h-3.5 text-[var(--hz-text-secondary)] shrink-0" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })
            )}
            <div ref={scrollEndRef} />
          </div>
        </div>

        {/* Composer with Visible Example Prompts */}
        <div className="shrink-0 px-4 md:px-8 pb-4 pt-2 border-t border-[var(--hz-border)] bg-[var(--hz-canvas)]">
          <form onSubmit={handleSubmit} className="max-w-3xl mx-auto space-y-2.5">
            {/* Quick Next-Step Example Prompts Above Message Box */}
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5" aria-label="Example prompts">
              <span className="text-[11px] font-semibold text-[var(--hz-text-secondary)] whitespace-nowrap shrink-0">
                Try:
              </span>
              {COMPOSER_EXAMPLES.map((example) => (
                <button
                  key={example.label}
                  type="button"
                  onClick={() => applyPromptExample(example.prompt)}
                  className="px-2.5 py-1 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface)] hover:border-[var(--hz-accent)] text-[11px] font-medium text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)] whitespace-nowrap shrink-0"
                >
                  {example.label}
                </button>
              ))}
            </div>

            {attachmentError && (
              <div className="text-xs text-[var(--hz-danger)] px-1">{attachmentError}</div>
            )}

            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--hz-border-strong)] bg-[var(--hz-surface)] text-xs"
                  >
                    <FileText className="w-3.5 h-3.5 text-[var(--hz-accent)] shrink-0" aria-hidden="true" />
                    <span className="truncate max-w-[160px]">{att.name}</span>
                    <button
                      type="button"
                      onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== att.id))}
                      aria-label={`Remove ${att.name}`}
                      className="text-[var(--hz-text-secondary)] hover:text-[var(--hz-danger)]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-2xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface)] p-3 space-y-2.5 focus-within:border-[var(--hz-accent)]">
              <textarea
                ref={composerRef}
                rows={2}
                value={composerDraft}
                onChange={(e) => onComposerDraftChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={`Try "Summarize this file", "Research this topic", or paste a URL for ${activeModel.name}...`}
                aria-label="Message Horizzaa"
                className="w-full resize-none bg-transparent text-sm text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)] focus:outline-none"
              />

              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--hz-border)]">
                {/* Tool Toggles */}
                <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".txt,.md,.csv,.json,.ts,.tsx,.js,.jsx,.py,.html,.css,.pdf,image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) => {
                      handleFilesSelected(e.target.files);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    aria-label="Attach files for analysis"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)] hover:border-[var(--hz-border-strong)] whitespace-nowrap shrink-0"
                  >
                    <Paperclip className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Attach</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onToolOverridesChange({ ...toolOverrides, webSearch: !toolOverrides.webSearch })
                    }
                    aria-pressed={toolOverrides.webSearch}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                      toolOverrides.webSearch
                        ? 'bg-[var(--hz-accent-soft)] border-[var(--hz-accent)] text-[var(--hz-text)]'
                        : 'border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Web Search</span>
                    <span className="sm:hidden">Search</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onToolOverridesChange({ ...toolOverrides, urlContext: !toolOverrides.urlContext })
                    }
                    aria-pressed={toolOverrides.urlContext}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                      toolOverrides.urlContext
                        ? 'bg-[var(--hz-accent-soft)] border-[var(--hz-accent)] text-[var(--hz-text)]'
                        : 'border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
                    }`}
                  >
                    <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">URL Reader</span>
                    <span className="sm:hidden">URL</span>
                  </button>
                </div>

                {/* Submit / Stop */}
                <div className="flex items-center gap-2 shrink-0">
                  {isStreaming ? (
                    <button
                      type="button"
                      onClick={onStopStreaming}
                      aria-label="Stop response"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--hz-surface-elevated)] border border-[var(--hz-border-strong)] text-[var(--hz-text)] hover:border-[var(--hz-danger)]"
                    >
                      <Square className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Stop</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={!composerDraft.trim() && attachments.length === 0}
                      aria-label="Send message"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] disabled:opacity-40 disabled:pointer-events-none"
                    >
                      <span>Send</span>
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Right Context Inspector (Studio Layout on XL Screens) */}
      {layoutDensity === 'studio' && (
        <aside
          aria-label="Workspace context inspector"
          className="hidden xl:flex flex-col w-[300px] shrink-0 border-l border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] p-4 overflow-y-auto space-y-5"
        >
          {inspectorBody}
        </aside>
      )}

      {/* Collapsible Slide-Over Context Inspector for Mobile & Tablet */}
      {mobileInspectorOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tools, Model Status & Citations Inspector"
          className="xl:hidden fixed inset-0 z-40 flex justify-end bg-black/55"
          onClick={() => setMobileInspectorOpen(false)}
        >
          <aside
            className="w-full max-w-[330px] h-full bg-[var(--hz-surface-subtle)] border-l border-[var(--hz-border-strong)] p-4 overflow-y-auto space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--hz-border)]">
              <span className="font-display text-sm font-semibold text-[var(--hz-text)]">
                Tools & Context Inspector
              </span>
              <button
                type="button"
                onClick={() => setMobileInspectorOpen(false)}
                aria-label="Close inspector panel"
                className="p-1.5 rounded-lg border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {inspectorBody}
          </aside>
        </div>
      )}
    </div>
  );
}
