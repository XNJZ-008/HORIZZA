import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  MessageSquare,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { sortAndFilterThreads } from '../lib/horizzaaLogic';
import type { ChatThread } from '../types/horizzaa';

interface ChatHistoryPageProps {
  threads: ChatThread[];
  activeThreadId: string;
  onOpenThread: (threadId: string) => void;
  onNewThread: () => void;
  onRenameThread: (threadId: string, newTitle: string) => void;
  onTogglePinThread: (threadId: string) => void;
  onUpdateThreadCategory: (threadId: string, category: ChatThread['category']) => void;
  onDeleteThread: (threadId: string) => void;
}

const CATEGORIES: Array<{ id: 'all' | ChatThread['category']; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'general', label: 'General' },
  { id: 'research', label: 'Research' },
  { id: 'writing', label: 'Writing' },
  { id: 'coding', label: 'Coding' },
  { id: 'files', label: 'Files' },
];

export function ChatHistoryPage({
  threads,
  activeThreadId,
  onOpenThread,
  onNewThread,
  onRenameThread,
  onTogglePinThread,
  onUpdateThreadCategory,
  onDeleteThread,
}: ChatHistoryPageProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | ChatThread['category']>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');

  const visibleThreads = sortAndFilterThreads(threads, query, categoryFilter);

  const startRename = (thread: ChatThread) => {
    setEditingId(thread.id);
    setEditTitle(thread.title);
  };

  const commitRename = (threadId: string) => {
    const trimmed = editTitle.trim();
    if (trimmed) {
      onRenameThread(threadId, trimmed);
    }
    setEditingId(null);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--hz-text)]">
            Saved Chat History
          </h1>
          <p className="text-sm text-[var(--hz-text-secondary)]">
            Search across titles and message contents, pin important threads, rename topics, or organize by category.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewThread}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)]"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Conversation</span>
        </button>
      </div>

      {/* Search & Category Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface)] flex-1 max-w-md">
          <Search className="w-4 h-4 text-[var(--hz-text-muted)] shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search titles or message text..."
            aria-label="Search saved conversations"
            className="w-full bg-transparent text-sm text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                categoryFilter === cat.id
                  ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] border-[var(--hz-accent)]'
                  : 'bg-[var(--hz-surface)] text-[var(--hz-text-secondary)] border-[var(--hz-border)] hover:text-[var(--hz-text)]'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Thread List */}
      {visibleThreads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--hz-border-strong)] bg-[var(--hz-surface)] p-10 text-center space-y-3">
          <MessageSquare className="w-8 h-8 text-[var(--hz-accent)] mx-auto" aria-hidden="true" />
          <div className="font-display text-base font-semibold text-[var(--hz-text)]">
            {query || categoryFilter !== 'all'
              ? 'No conversations match your current filter'
              : 'No saved conversations yet'}
          </div>
          <p className="text-xs text-[var(--hz-text-secondary)] max-w-md mx-auto">
            {query || categoryFilter !== 'all'
              ? 'Try clearing your search terms or switching back to All categories.'
              : 'Start a conversation in Workspace to research topics, analyze files, or draft code.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {(query || categoryFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategoryFilter('all');
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-[var(--hz-text)]"
              >
                Reset Filters
              </button>
            )}
            <button
              type="button"
              onClick={onNewThread}
              className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)]"
            >
              Start New Conversation
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {visibleThreads.map((thread) => {
            const isActive = thread.id === activeThreadId;
            const lastMessage = thread.messages[thread.messages.length - 1];
            const isEditing = editingId === thread.id;

            return (
              <article
                key={thread.id}
                className={`rounded-2xl border p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isActive
                    ? 'border-[var(--hz-accent)] bg-[var(--hz-surface-elevated)]'
                    : 'border-[var(--hz-border)] bg-[var(--hz-surface)]'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  {isEditing ? (
                    <div className="flex items-center gap-2 max-w-md">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(thread.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        aria-label="Rename conversation title"
                        autoFocus
                        className="flex-1 px-3 py-1.5 rounded-lg border border-[var(--hz-accent)] bg-[var(--hz-surface)] text-sm text-[var(--hz-text)]"
                      />
                      <button
                        type="button"
                        onClick={() => commitRename(thread.id)}
                        aria-label="Save conversation name"
                        className="p-2 rounded-lg bg-[var(--hz-accent)] text-[var(--hz-accent-fg)]"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label="Cancel rename"
                        className="p-2 rounded-lg border border-[var(--hz-border)] text-[var(--hz-text-secondary)]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {thread.pinned && (
                        <Pin className="w-3.5 h-3.5 text-[var(--hz-accent)] shrink-0" aria-label="Pinned" />
                      )}
                      <h2 className="font-display text-base font-semibold text-[var(--hz-text)] truncate">
                        {thread.title}
                      </h2>
                      {isActive && (
                        <span className="text-[11px] font-semibold text-[var(--hz-accent-strong)]">
                          · Current
                        </span>
                      )}
                      {thread.assistantName && (
                        <span className="text-[11px] text-[var(--hz-text-secondary)]">
                          · Assistant: {thread.assistantName}
                        </span>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-[var(--hz-text-secondary)] line-clamp-1">
                    {lastMessage
                      ? `${lastMessage.role === 'user' ? 'You' : lastMessage.modelName}: ${lastMessage.content}`
                      : 'Empty thread — ready for your first prompt.'}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--hz-text-muted)] tabular-nums">
                    <span>{thread.messages.length} messages</span>
                    <span>
                      Updated {new Date(thread.updatedAt).toLocaleDateString()} at{' '}
                      {new Date(thread.updatedAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                </div>

                {/* Organize & Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={thread.category}
                    onChange={(e) =>
                      onUpdateThreadCategory(thread.id, e.target.value as ChatThread['category'])
                    }
                    aria-label={`Category for ${thread.title}`}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] text-xs text-[var(--hz-text)]"
                  >
                    <option value="general">General</option>
                    <option value="research">Research</option>
                    <option value="writing">Writing</option>
                    <option value="coding">Coding</option>
                    <option value="files">Files</option>
                  </select>

                  <button
                    type="button"
                    onClick={() => onTogglePinThread(thread.id)}
                    aria-pressed={Boolean(thread.pinned)}
                    aria-label={thread.pinned ? `Unpin ${thread.title}` : `Pin ${thread.title}`}
                    title={thread.pinned ? 'Unpin conversation' : 'Pin conversation'}
                    className={`p-2 rounded-lg border text-xs ${
                      thread.pinned
                        ? 'border-[var(--hz-accent)] bg-[var(--hz-accent-soft)] text-[var(--hz-accent-strong)]'
                        : 'border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
                    }`}
                  >
                    <Pin className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => startRename(thread)}
                    aria-label={`Rename ${thread.title}`}
                    title="Rename conversation"
                    className="p-2 rounded-lg border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  {threads.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteThread(thread.id)}
                      aria-label={`Delete ${thread.title}`}
                      title="Delete conversation"
                      className="p-2 rounded-lg border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-danger)]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenThread(thread.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)]"
                  >
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
