import React, { useState } from 'react';
import { CheckCircle2, Circle, Loader2, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type { AuthorizationLogEntry, WorkspaceTaskItem } from '../types/horizzaa';

interface TasksPageProps {
  tasks: WorkspaceTaskItem[];
  onAddTasks: (items: { title: string; detail: string }[]) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  authLog: AuthorizationLogEntry[];
}

export function TasksPage({
  tasks,
  onAddTasks,
  onToggleTask,
  onDeleteTask,
  authLog,
}: TasksPageProps) {
  const [goalInput, setGoalInput] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const completedCount = tasks.filter((t) => t.completed).length;

  const handleAiBreakdown = async (e: React.FormEvent) => {
    e.preventDefault();
    const goal = goalInput.trim();
    if (!goal) return;
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/tasks/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not generate task plan.');
      } else if (Array.isArray(data.steps) && data.steps.length > 0) {
        onAddTasks(data.steps);
        setGoalInput('');
      }
    } catch {
      setError('Unable to reach task planner endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const title = manualTitle.trim();
    if (!title) return;
    onAddTasks([{ title, detail: 'Added manually' }]);
    setManualTitle('');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--hz-text)]">
            Task Planner & Authorizations
          </h1>
          <p className="text-sm text-[var(--hz-text-secondary)]">
            Break multi-step goals into trackable milestones and review authorization decisions.
          </p>
        </div>
        <div className="text-xs font-mono tabular-nums text-[var(--hz-text-secondary)]">
          {completedCount}/{tasks.length} completed
        </div>
      </div>

      {/* AI Goal Breakdown */}
      <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-3">
        <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
          Break Down a Multi-Step Goal
        </h2>
        <form onSubmit={handleAiBreakdown} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            placeholder="Describe a project or goal (e.g. 'Audit our API latency and ship caching')..."
            aria-label="Goal for Horizzaa task breakdown"
            className="flex-1 px-4 py-2.5 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] text-sm text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)] focus:outline-none focus:border-[var(--hz-accent)]"
          />
          <button
            type="submit"
            disabled={loading || !goalInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>Generate Steps</span>
          </button>
        </form>
        {error && <p className="text-xs text-[var(--hz-danger)]">{error}</p>}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Active Checklist */}
        <section className="lg:col-span-7 rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
              Workspace Milestones
            </h2>
          </div>

          <form onSubmit={handleAddManual} className="flex gap-2">
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="Add a custom task..."
              aria-label="New task title"
              className="flex-1 px-3.5 py-2 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface-elevated)] text-xs text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)] focus:outline-none focus:border-[var(--hz-accent)]"
            />
            <button
              type="submit"
              disabled={!manualTitle.trim()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] hover:border-[var(--hz-accent)] disabled:opacity-40 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add</span>
            </button>
          </form>

          {tasks.length === 0 ? (
            <p className="text-xs text-[var(--hz-text-muted)] py-4">
              No tasks yet. Generate steps above or add your first milestone.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--hz-border)]">
              {tasks.map((task) => (
                <li key={task.id} className="py-3 flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className="flex items-start gap-3 text-left flex-1 min-w-0"
                  >
                    {task.completed ? (
                      <CheckCircle2 className="w-4 h-4 text-[var(--hz-success)] shrink-0 mt-0.5" aria-hidden="true" />
                    ) : (
                      <Circle className="w-4 h-4 text-[var(--hz-text-muted)] shrink-0 mt-0.5" aria-hidden="true" />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium ${
                          task.completed
                            ? 'line-through text-[var(--hz-text-muted)]'
                            : 'text-[var(--hz-text)]'
                        }`}
                      >
                        {task.title}
                      </div>
                      {task.detail && (
                        <div className="text-xs text-[var(--hz-text-secondary)]">{task.detail}</div>
                      )}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(task.id)}
                    aria-label={`Delete task ${task.title}`}
                    className="p-1 text-[var(--hz-text-muted)] hover:text-[var(--hz-danger)] shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Authorization Audit */}
        <section className="lg:col-span-5 rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[var(--hz-accent)]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
              External Action History
            </h2>
          </div>
          <p className="text-xs text-[var(--hz-text-secondary)]">
            Horizzaa logs every external message, publish, or purchase authorization request here.
          </p>
          {authLog.length === 0 ? (
            <p className="text-xs text-[var(--hz-text-muted)] pt-2">
              No authorization decisions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-[var(--hz-border)]">
              {authLog.map((entry) => (
                <div key={entry.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-[var(--hz-text)] truncate">{entry.title}</div>
                    <div className="text-[11px] text-[var(--hz-text-muted)] truncate">
                      {entry.target}
                    </div>
                  </div>
                  <span
                    className={`capitalize font-medium shrink-0 ${
                      entry.decision === 'approved' ? 'text-[var(--hz-success)]' : 'text-[var(--hz-warning)]'
                    }`}
                  >
                    {entry.decision}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
