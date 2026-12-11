import React, { useRef, useState } from 'react';
import { ArrowRight, FileText, Loader2, Trash2, Upload } from 'lucide-react';
import { formatBytes, validateAttachmentInput } from '../lib/horizzaaLogic';
import type { ChatAttachment } from '../types/horizzaa';
import { MarkdownRenderer } from './MarkdownRenderer';

interface FilesLabPageProps {
  onSendFileToChat: (attachment: ChatAttachment, prompt: string) => void;
}

const FILE_PRESETS = [
  { id: 'summary', label: 'Summarize Key Findings', prompt: 'Summarize the core purpose, structure, and key findings in this file.' },
  { id: 'metrics', label: 'Extract Data & Entities', prompt: 'Extract all concrete numbers, dates, entities, and structured facts from this file into a clean table.' },
  { id: 'audit', label: 'Find Gaps or Errors', prompt: 'Review this file for inconsistencies, missing details, errors, or edge cases.' },
];

export function FilesLabPage({ onSendFileToChat }: FilesLabPageProps) {
  const [files, setFiles] = useState<ChatAttachment[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [analysis, setAnalysis] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const selectedFile = files.find((f) => f.id === selectedId) ?? files[0] ?? null;

  const handleUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setError(null);

    const added: ChatAttachment[] = [];
    for (const file of Array.from(fileList)) {
      const check = validateAttachmentInput({
        name: file.name,
        mimeType: file.type,
        size: file.size,
      });
      if (!check.ok) {
        setError(check.reason);
        continue;
      }

      if (check.kind === 'text') {
        const textContent = await file.text();
        added.push({
          id: `lab_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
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
        added.push({
          id: `lab_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType: file.type,
          size: file.size,
          kind: check.kind,
          base64Data,
          previewUrl: check.kind === 'image' ? dataUrl : undefined,
        });
      }
    }

    if (added.length > 0) {
      setFiles((prev) => [...added, ...prev]);
      setSelectedId(added[0].id);
      setAnalysis('');
    }
  };

  const runAnalysis = async (promptText: string) => {
    if (!selectedFile) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/files/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          attachment: selectedFile,
          prompt: promptText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'File analysis failed.');
      } else {
        setAnalysis(data.result || '');
      }
    } catch {
      setError('Unable to reach file analysis endpoint.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--hz-text)]">
            File Lab & Document Analysis
          </h1>
          <p className="text-sm text-[var(--hz-text-secondary)]">
            Upload images, PDFs, spreadsheets, logs, or source code for structured inspection.
          </p>
        </div>

        <div>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept=".txt,.md,.csv,.json,.ts,.tsx,.js,.jsx,.py,.html,.css,.pdf,image/png,image/jpeg,image/webp,image/gif"
            onChange={(e) => {
              handleUpload(e.target.files);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] transition-colors"
          >
            <Upload className="w-4 h-4" aria-hidden="true" />
            <span>Upload Files</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl border border-[var(--hz-danger)] bg-[var(--hz-surface)] text-xs text-[var(--hz-danger)]">
          {error}
        </div>
      )}

      {files.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--hz-border-strong)] bg-[var(--hz-surface)] p-10 text-center space-y-3">
          <FileText className="w-8 h-8 text-[var(--hz-accent)] mx-auto" aria-hidden="true" />
          <div className="font-display text-base font-semibold text-[var(--hz-text)]">
            No files loaded in File Lab yet
          </div>
          <p className="text-xs text-[var(--hz-text-secondary)] max-w-md mx-auto">
            Upload PNG/JPG/WEBP images, PDFs, CSV datasets, JSON configs, Markdown notes, or code files up to 6 MB each.
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] hover:border-[var(--hz-accent)] transition-colors"
          >
            Select File to Inspect
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* File Queue */}
          <aside className="lg:col-span-3 space-y-2">
            <h2 className="font-display text-sm font-semibold text-[var(--hz-text)]">
              Loaded Files ({files.length})
            </h2>
            <div className="space-y-2">
              {files.map((file) => {
                const active = selectedFile?.id === file.id;
                return (
                  <div
                    key={file.id}
                    className={`flex items-center justify-between gap-2 p-3 rounded-xl border transition-colors ${
                      active
                        ? 'border-[var(--hz-accent)] bg-[var(--hz-surface-elevated)]'
                        : 'border-[var(--hz-border)] bg-[var(--hz-surface)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedId(file.id);
                        setAnalysis('');
                      }}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="text-xs font-semibold text-[var(--hz-text)] truncate">
                        {file.name}
                      </div>
                      <div className="text-[11px] text-[var(--hz-text-muted)] tabular-nums">
                        {file.kind.toUpperCase()} · {formatBytes(file.size)}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFiles((prev) => prev.filter((f) => f.id !== file.id));
                        if (selectedFile?.id === file.id) setAnalysis('');
                      }}
                      aria-label={`Remove ${file.name}`}
                      className="p-1 text-[var(--hz-text-muted)] hover:text-[var(--hz-danger)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* Preview + Analysis */}
          {selectedFile && (
            <div className="lg:col-span-9 space-y-5">
              <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
                      {selectedFile.name}
                    </h2>
                    <p className="text-xs text-[var(--hz-text-muted)] tabular-nums">
                      {selectedFile.mimeType} · {formatBytes(selectedFile.size)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onSendFileToChat(
                        selectedFile,
                        `Analyze the attached file "${selectedFile.name}" and help me with next steps.`,
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] hover:border-[var(--hz-accent)] transition-colors"
                  >
                    <span>Send to Chat</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                {selectedFile.previewUrl && (
                  <img
                    src={selectedFile.previewUrl}
                    alt={selectedFile.name}
                    className="max-h-64 rounded-xl border border-[var(--hz-border)] object-contain bg-[var(--hz-code-bg)]"
                  />
                )}

                {selectedFile.textContent && (
                  <pre className="p-3.5 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-code-bg)] text-xs font-mono max-h-52 overflow-auto text-[var(--hz-text-secondary)]">
                    {selectedFile.textContent.slice(0, 6000)}
                  </pre>
                )}

                {/* Quick AI Actions */}
                <div className="flex flex-wrap gap-2">
                  {FILE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={loading}
                      onClick={() => runAnalysis(preset.prompt)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] hover:border-[var(--hz-accent)] text-[var(--hz-text)] transition-colors"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (customPrompt.trim()) runAnalysis(customPrompt.trim());
                  }}
                  className="flex flex-col sm:flex-row gap-2"
                >
                  <input
                    type="text"
                    value={customPrompt}
                    onChange={(e) => setCustomPrompt(e.target.value)}
                    placeholder="Ask a specific question about this file..."
                    aria-label="Custom question about uploaded file"
                    className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-xs text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)] focus:outline-none focus:border-[var(--hz-accent)]"
                  />
                  <button
                    type="submit"
                    disabled={loading || !customPrompt.trim()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] disabled:opacity-50 transition-colors"
                  >
                    {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                    <span>Analyze File</span>
                  </button>
                </form>
              </section>

              {(loading || analysis) && (
                <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-3">
                  <h3 className="font-display text-sm font-semibold text-[var(--hz-text)]">
                    Analysis Output
                  </h3>
                  {loading ? (
                    <p className="text-xs text-[var(--hz-text-secondary)]">
                      Inspecting {selectedFile.name} with Horizzaa Live...
                    </p>
                  ) : (
                    <MarkdownRenderer content={analysis} />
                  )}
                </section>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
