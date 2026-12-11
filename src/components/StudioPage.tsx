import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  Check,
  Copy,
  FileCode2,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { getModelDefinition, MODEL_ORDER } from '../lib/horizzaaLogic';
import type { CustomAssistant, ModelId } from '../types/horizzaa';
import { MarkdownRenderer } from './MarkdownRenderer';

interface StudioPageProps {
  initialContent: string;
  initialLanguage: string;
  onSendToChat: (prompt: string) => void;
  assistants: CustomAssistant[];
  onSaveAssistant: (assistant: CustomAssistant) => void;
  onDeleteAssistant: (id: string) => void;
  onLaunchAssistant: (assistant: CustomAssistant) => void;
}

const STUDIO_ACTIONS = [
  { id: 'polish', label: 'Polish Prose' },
  { id: 'concise', label: 'Tighten Draft' },
  { id: 'explain', label: 'Explain Code' },
  { id: 'refactor', label: 'Refactor Code' },
  { id: 'tests', label: 'Generate Tests' },
] as const;

export function StudioPage({
  initialContent,
  initialLanguage,
  onSendToChat,
  assistants,
  onSaveAssistant,
  onDeleteAssistant,
  onLaunchAssistant,
}: StudioPageProps) {
  const [activeTab, setActiveTab] = useState<'assistants' | 'workbench'>(
    initialContent ? 'workbench' : 'assistants',
  );

  // Custom Assistant Builder State
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [instructions, setInstructions] = useState('');
  const [preferredModelId, setPreferredModelId] = useState<ModelId>('horizzaa-live');
  const [starterPrompt, setStarterPrompt] = useState('');
  const [assistantTools, setAssistantTools] = useState({
    webSearch: true,
    urlContext: true,
    fileAnalysis: true,
    codeTools: false,
  });
  const [builderNotice, setBuilderNotice] = useState<string | null>(null);

  // Writing & Code Workbench State
  const [editorText, setEditorText] = useState(
    initialContent ||
      `// Paste text, markdown, or source code here to edit or review with Horizzaa Studio.\nexport function summarizeStatus(items: { done: boolean }[]) {\n  const completed = items.filter((item) => item.done).length;\n  return \`\${completed} of \${items.length} completed\`;\n}`,
  );
  const [selectedAction, setSelectedAction] = useState<string>('polish');
  const [customInstruction, setCustomInstruction] = useState('');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCreateAssistant = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !instructions.trim()) return;

    const created: CustomAssistant = {
      id: `asst_${Date.now()}`,
      name: name.trim(),
      role: role.trim() || 'Custom Workspace Assistant',
      instructions: instructions.trim(),
      preferredModelId,
      tools: assistantTools,
      starterPrompt:
        starterPrompt.trim() || `Help me with a task using your ${name.trim()} workflow.`,
      createdAt: Date.now(),
    };

    onSaveAssistant(created);
    setName('');
    setRole('');
    setInstructions('');
    setStarterPrompt('');
    setBuilderNotice(`Created "${created.name}". Click Launch on its card to chat with it.`);
    setTimeout(() => setBuilderNotice(null), 4000);
  };

  const handleRunAssist = async (actionId?: string) => {
    const activeAction = actionId ?? selectedAction;
    setSelectedAction(activeAction);
    setError(null);
    setLoading(true);
    try {
      const response = await fetch('/api/studio/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: editorText,
          action: activeAction,
          customInstruction,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Studio request failed.');
      } else {
        setOutput(data.result || '');
      }
    } catch {
      setError('Network error reaching Horizzaa Studio endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadFile = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      setError('Studio editor supports text/code files up to 1 MB.');
      return;
    }
    const text = await file.text();
    setEditorText(text);
    setError(null);
  };

  const handleCopyOutput = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--hz-text)]">
            Horizzaa Studio
          </h1>
          <p className="text-sm text-[var(--hz-text-secondary)]">
            Build custom AI assistants with reusable instructions and tools, or edit writing and code directly.
          </p>
        </div>

        {/* Sub-view Switcher */}
        <div
          role="tablist"
          aria-label="Studio workspace modes"
          className="inline-flex items-center gap-1 p-1 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface)]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'assistants'}
            onClick={() => setActiveTab('assistants')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold ${
              activeTab === 'assistants'
                ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)]'
                : 'text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
            }`}
          >
            <Bot className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Custom Assistants ({assistants.length})</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'workbench'}
            onClick={() => setActiveTab('workbench')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold ${
              activeTab === 'workbench'
                ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)]'
                : 'text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Writing & Code Workbench</span>
          </button>
        </div>
      </div>

      {activeTab === 'assistants' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Create Assistant Form */}
          <form
            onSubmit={handleCreateAssistant}
            className="lg:col-span-5 rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-4 h-fit"
          >
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
                Create Custom Assistant
              </h2>
              <p className="text-xs text-[var(--hz-text-secondary)]">
                Define system instructions, preferred model, and allowed tools for a repeatable workflow.
              </p>
            </div>

            {builderNotice && (
              <div className="p-3 rounded-xl border border-[var(--hz-accent)] bg-[var(--hz-accent-soft)] text-xs text-[var(--hz-text)]">
                {builderNotice}
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="asst-name" className="block text-xs font-semibold text-[var(--hz-text)]">
                Assistant Name
              </label>
              <input
                id="asst-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Release Notes Editor"
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)]"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="asst-role" className="block text-xs font-semibold text-[var(--hz-text)]">
                  Focus / Role
                </label>
                <input
                  id="asst-role"
                  type="text"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  placeholder="e.g. Product docs & changelogs"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-xs text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="asst-model" className="block text-xs font-semibold text-[var(--hz-text)]">
                  Preferred Model
                </label>
                <select
                  id="asst-model"
                  value={preferredModelId}
                  onChange={(e) => setPreferredModelId(e.target.value as ModelId)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-xs text-[var(--hz-text)]"
                >
                  {MODEL_ORDER.map((id) => {
                    const m = getModelDefinition(id);
                    return (
                      <option key={id} value={id}>
                        {m.name} ({m.connected ? 'Connected' : 'Connect later'})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="asst-instructions" className="block text-xs font-semibold text-[var(--hz-text)]">
                Behavior & Instructions
              </label>
              <textarea
                id="asst-instructions"
                rows={4}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Tell this assistant how to respond, cite sources, or format answers..."
                className="w-full px-3.5 py-2 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-xs text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)]"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="asst-starter" className="block text-xs font-semibold text-[var(--hz-text)]">
                Starter Prompt (Optional)
              </label>
              <input
                id="asst-starter"
                type="text"
                value={starterPrompt}
                onChange={(e) => setStarterPrompt(e.target.value)}
                placeholder="e.g. Summarize these commit logs into customer-facing notes"
                className="w-full px-3 py-2 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-xs text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)]"
              />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-[var(--hz-text)]">Enabled Tools</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['webSearch', 'Web Search'],
                    ['urlContext', 'URL Reader'],
                    ['fileAnalysis', 'File Analysis'],
                    ['codeTools', 'Code Tools'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] text-xs text-[var(--hz-text)] cursor-pointer"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={assistantTools[key]}
                      onChange={(e) =>
                        setAssistantTools((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                      className="w-3.5 h-3.5 accent-[var(--hz-accent)]"
                    />
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!name.trim() || !instructions.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] disabled:opacity-50"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Save Custom Assistant</span>
            </button>
          </form>

          {/* Saved Assistants Grid */}
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
              Saved Assistants ({assistants.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {assistants.map((assistant) => {
                const model = getModelDefinition(assistant.preferredModelId);
                const enabledCount = Object.values(assistant.tools).filter(Boolean).length;
                return (
                  <article
                    key={assistant.id}
                    className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-display text-base font-semibold text-[var(--hz-text)]">
                            {assistant.name}
                          </h3>
                          <p className="text-xs text-[var(--hz-text-secondary)]">
                            {assistant.role}
                          </p>
                        </div>
                        {assistants.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteAssistant(assistant.id)}
                            aria-label={`Delete assistant ${assistant.name}`}
                            className="p-1.5 rounded-lg text-[var(--hz-text-muted)] hover:text-[var(--hz-danger)]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <p className="text-xs text-[var(--hz-text-secondary)] leading-relaxed line-clamp-3">
                        {assistant.instructions}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-[var(--hz-border)] flex items-center justify-between gap-2">
                      <div className="text-[11px] text-[var(--hz-text-muted)] tabular-nums">
                        {model.shortLabel} · {enabledCount}/4 tools
                      </div>
                      <button
                        type="button"
                        onClick={() => onLaunchAssistant(assistant)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)]"
                      >
                        <span>Launch</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Writing & Code Workbench */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {STUDIO_ACTIONS.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  disabled={loading}
                  onClick={() => handleRunAssist(action.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                    selectedAction === action.id
                      ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] border-[var(--hz-accent)]'
                      : 'bg-[var(--hz-surface)] text-[var(--hz-text-secondary)] border-[var(--hz-border)] hover:text-[var(--hz-text)]'
                  }`}
                >
                  {action.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,.md,.ts,.tsx,.js,.jsx,.py,.json,.css,.html,.sql"
                onChange={(e) => {
                  handleLoadFile(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--hz-border-strong)] bg-[var(--hz-surface)] hover:border-[var(--hz-accent)]"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Load File ({initialLanguage || 'text'})</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onSendToChat(
                    `Review and continue working on this content:\n\n\`\`\`\n${editorText}\n\`\`\``,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)]"
              >
                <span>Continue in Chat</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between text-xs text-[var(--hz-text-muted)]">
                <span className="font-semibold text-[var(--hz-text)]">Draft / Source</span>
                <span className="tabular-nums">{editorText.length} chars</span>
              </div>
              <textarea
                value={editorText}
                onChange={(e) => setEditorText(e.target.value)}
                rows={15}
                aria-label="Studio source editor"
                className="w-full flex-1 p-3.5 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-code-bg)] font-mono text-[13px] leading-6 text-[var(--hz-text)] resize-y"
              />
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={customInstruction}
                  onChange={(e) => setCustomInstruction(e.target.value)}
                  placeholder="Optional custom instruction (e.g. 'Convert to strict TypeScript')..."
                  aria-label="Custom Studio instruction"
                  className="flex-1 px-3 py-2 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-xs text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)]"
                />
                <button
                  type="button"
                  disabled={loading || !editorText.trim()}
                  onClick={() => handleRunAssist()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                  <span>Run Studio Assist</span>
                </button>
              </div>
            </section>

            <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-4 flex flex-col gap-3 min-h-[420px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--hz-text)]">Horizzaa Output</span>
                <div className="flex items-center gap-2">
                  {output && (
                    <>
                      <button
                        type="button"
                        onClick={() => setEditorText(output)}
                        className="px-2.5 py-1 rounded-lg text-xs font-medium border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]"
                      >
                        Replace Draft
                      </button>
                      <button
                        type="button"
                        onClick={handleCopyOutput}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]"
                      >
                        {copied ? (
                          <Check className="w-3.5 h-3.5 text-[var(--hz-success)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copied ? 'Copied' : 'Copy'}</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {error && (
                <div className="p-3 rounded-xl border border-[var(--hz-danger)] text-xs text-[var(--hz-danger)]">
                  {error}
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-3.5 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)]">
                {loading ? (
                  <div className="text-sm text-[var(--hz-text-secondary)]">
                    Working on your draft with Horizzaa Live...
                  </div>
                ) : output ? (
                  <MarkdownRenderer content={output} />
                ) : (
                  <div className="text-sm text-[var(--hz-text-muted)]">
                    Choose an action above or enter a custom instruction to inspect or edit your draft.
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
