import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Compass,
  Cpu,
  FileCode2,
  FolderOpen,
  Globe,
  HelpCircle,
  History,
  Home,
  Info,
  Menu,
  MessageSquare,
  Palette,
  PanelLeft,
  Pencil,
  Pin,
  PlugZap,
  Plus,
  Search,
  Settings,
  SlidersHorizontal,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { APP_PAGES, INTERFACE_PRESETS, sortAndFilterThreads } from '../lib/horizzaaLogic';
import type {
  AppPage,
  ChatThread,
  InterfacePreset,
  LayoutDensity,
  ModelDefinition,
  ServerConnectionHealth,
} from '../types/horizzaa';

interface WorkspaceShellProps {
  currentPage: AppPage;
  onNavigate: (page: AppPage) => void;
  interfacePreset: InterfacePreset;
  onChangeInterface: (preset: InterfacePreset) => void;
  layoutDensity: LayoutDensity;
  onChangeLayoutDensity: (density: LayoutDensity) => void;
  threads: ChatThread[];
  activeThreadId: string;
  onSelectThread: (threadId: string) => void;
  onNewThread: () => void;
  onRenameThread: (threadId: string, newTitle: string) => void;
  onTogglePinThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  activeModel: ModelDefinition;
  connectionHealth: ServerConnectionHealth;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  children: React.ReactNode;
}

const PAGE_ICONS: Record<AppPage, React.ComponentType<{ className?: string }>> = {
  home: Home,
  chat: MessageSquare,
  history: History,
  search: Globe,
  files: FolderOpen,
  models: Cpu,
  studio: FileCode2,
  explore: Compass,
  tasks: CheckSquare,
  profile: User,
  settings: Settings,
  help: HelpCircle,
  about: Info,
};

const TOP_BAR_PRIMARY: AppPage[] = ['home', 'chat', 'history', 'search', 'files', 'models', 'studio'];
const TOP_BAR_MORE: AppPage[] = ['explore', 'tasks', 'profile', 'settings', 'help', 'about'];
const RAIL_PAGES: AppPage[] = ['home', 'chat', 'history', 'search', 'files', 'models', 'studio', 'explore', 'tasks'];

export function WorkspaceShell({
  currentPage,
  onNavigate,
  interfacePreset,
  onChangeInterface,
  layoutDensity,
  onChangeLayoutDensity,
  threads,
  activeThreadId,
  onSelectThread,
  onNewThread,
  onRenameThread,
  onTogglePinThread,
  onDeleteThread,
  activeModel,
  connectionHealth,
  searchQuery,
  onSearchQueryChange,
  children,
}: WorkspaceShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [mobileThreadsOpen, setMobileThreadsOpen] = useState(false);
  const [editingThreadId, setEditingThreadId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const filteredThreads = sortAndFilterThreads(threads, searchQuery, 'all');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setMoreMenuOpen(false);
        setMobileThreadsOpen(false);
        setEditingThreadId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const cycleInterface = () => {
    const ids = INTERFACE_PRESETS.map((p) => p.id);
    const next = ids[(ids.indexOf(interfacePreset) + 1) % ids.length];
    onChangeInterface(next);
  };

  const isLiveReady =
    activeModel.connected && connectionHealth.ok && connectionHealth.geminiConfigured;

  const commitRename = (threadId: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onRenameThread(threadId, trimmed);
    }
    setEditingThreadId(null);
  };

  const renderSidebarContent = (onCloseAfterSelect?: () => void) => (
    <>
      <div className="p-4 border-b border-[var(--hz-border)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="font-display text-sm font-semibold text-[var(--hz-text)]">
            Conversations ({threads.length})
          </span>
          <button
            type="button"
            onClick={() => {
              onNewThread();
              onNavigate('chat');
              onCloseAfterSelect?.();
            }}
            aria-label="Start new conversation"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--hz-surface-elevated)] border border-[var(--hz-border-strong)] hover:border-[var(--hz-accent)] text-[var(--hz-text)] whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New</span>
          </button>
        </div>

        <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface)]">
          <Search className="w-3.5 h-3.5 text-[var(--hz-text-muted)] shrink-0" aria-hidden="true" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Search chats..."
            aria-label="Search sidebar conversations"
            className="w-full bg-transparent text-xs text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)] focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
        {filteredThreads.length === 0 ? (
          <div className="p-4 rounded-xl border border-dashed border-[var(--hz-border)] text-center space-y-2">
            <p className="text-xs text-[var(--hz-text-secondary)]">
              {searchQuery
                ? 'No conversations match that search.'
                : 'No conversations yet. Start a fresh thread below.'}
            </p>
            {searchQuery ? (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                className="text-xs font-semibold text-[var(--hz-accent-strong)] hover:underline"
              >
                Clear search
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onNewThread();
                  onNavigate('chat');
                  onCloseAfterSelect?.();
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)]"
              >
                New Chat
              </button>
            )}
          </div>
        ) : (
          filteredThreads.map((thread) => {
            const isSelected = thread.id === activeThreadId && currentPage === 'chat';
            const isEditing = editingThreadId === thread.id;

            return (
              <div
                key={thread.id}
                className={`group rounded-lg px-2.5 py-2 border ${
                  isSelected
                    ? 'bg-[var(--hz-surface-elevated)] border-[var(--hz-border-strong)] text-[var(--hz-text)]'
                    : 'border-transparent hover:bg-[var(--hz-surface-subtle)] text-[var(--hz-text-secondary)]'
                }`}
              >
                {isEditing ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') commitRename(thread.id);
                        if (e.key === 'Escape') setEditingThreadId(null);
                      }}
                      aria-label="Rename conversation"
                      autoFocus
                      className="flex-1 min-w-0 px-2 py-1 rounded border border-[var(--hz-accent)] bg-[var(--hz-surface)] text-xs text-[var(--hz-text)]"
                    />
                    <button
                      type="button"
                      onClick={() => commitRename(thread.id)}
                      aria-label="Save title"
                      className="p-1 text-[var(--hz-success)]"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectThread(thread.id);
                        onNavigate('chat');
                        onCloseAfterSelect?.();
                      }}
                      className="flex-1 text-left min-w-0"
                    >
                      <div className="flex items-center gap-1">
                        {thread.pinned && (
                          <Pin className="w-3 h-3 text-[var(--hz-accent)] shrink-0" aria-label="Pinned" />
                        )}
                        <span className="text-[13px] font-medium truncate">{thread.title}</span>
                      </div>
                      <div className="text-[11px] text-[var(--hz-text-muted)] tabular-nums truncate">
                        {thread.messages.length} msgs · {thread.category}
                      </div>
                    </button>

                    <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 focus-within:opacity-100 shrink-0">
                      <button
                        type="button"
                        onClick={() => onTogglePinThread(thread.id)}
                        aria-label={thread.pinned ? `Unpin ${thread.title}` : `Pin ${thread.title}`}
                        title={thread.pinned ? 'Unpin' : 'Pin'}
                        className={`p-1 rounded ${
                          thread.pinned ? 'text-[var(--hz-accent)]' : 'hover:text-[var(--hz-text)]'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingThreadId(thread.id);
                          setEditingTitle(thread.title);
                        }}
                        aria-label={`Rename ${thread.title}`}
                        title="Rename"
                        className="p-1 rounded hover:text-[var(--hz-text)]"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      {threads.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteThread(thread.id)}
                          aria-label={`Delete ${thread.title}`}
                          title="Delete"
                          className="p-1 rounded hover:text-[var(--hz-danger)]"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Bottom Strip: Active Model with Explicit Icon + Text Status */}
      <div className="p-3.5 border-t border-[var(--hz-border)] bg-[var(--hz-rail)] space-y-2.5">
        {interfacePreset === 'crimson' && (
          <div
            className="flex items-center justify-between gap-1 h-7 px-2.5 rounded-md bg-[var(--hz-surface-subtle)] border border-[var(--hz-border)]"
            aria-hidden="true"
          >
            {[38, 65, 92, 48, 84, 70, 36, 90, 58, 76, 44, 80, 52, 68].map((h, idx) => (
              <span
                key={idx}
                className="w-1 rounded-full bg-[var(--hz-accent)] opacity-85"
                style={{ height: `${Math.max(25, Math.min(92, h))}%` }}
              />
            ))}
          </div>
        )}
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="text-[var(--hz-text)] font-medium truncate">{activeModel.name}</span>
          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap shrink-0 ${
              isLiveReady ? 'text-[var(--hz-success)]' : 'text-[var(--hz-warning)]'
            }`}
          >
            {isLiveReady ? (
              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
            ) : (
              <PlugZap className="w-3 h-3" aria-hidden="true" />
            )}
            <span>
              {activeModel.connected
                ? isLiveReady
                  ? 'Connected'
                  : 'Disconnected'
                : activeModel.connectionStatusText}
            </span>
          </span>
        </div>
      </div>
    </>
  );

  return (
    <div className="h-screen w-full flex flex-col md:flex-row overflow-hidden bg-[var(--hz-canvas)] text-[var(--hz-text)]">
      {/* Slim Left Icon Navigation Rail (Desktop) */}
      <aside
        aria-label="Primary navigation rail"
        className="hidden md:flex flex-col items-center justify-between w-[70px] shrink-0 py-3 px-2 border-r border-[var(--hz-border)] bg-[var(--hz-rail)] overflow-y-auto"
      >
        <div className="flex flex-col items-center gap-3 w-full">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            aria-label="Horizzaa Home"
            title="Horizzaa Home"
            className="w-10 h-10 rounded-full flex items-center justify-center border border-[var(--hz-border-strong)] bg-[var(--hz-surface-elevated)] hover:border-[var(--hz-accent)] shrink-0"
          >
            <svg viewBox="0 0 32 32" className="w-5 h-5" aria-hidden="true">
              <circle cx="16" cy="16" r="11" fill="none" stroke="var(--hz-accent)" strokeWidth="1.8" />
              <path d="M10 16h12M16 10v12" stroke="var(--hz-text)" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>

          <nav className="flex flex-col items-center gap-2 w-full" aria-label="Workspace pages">
            {RAIL_PAGES.map((pageId) => {
              const page = APP_PAGES.find((p) => p.id === pageId)!;
              const Icon = PAGE_ICONS[page.id];
              const isActive = currentPage === page.id;
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => onNavigate(page.id)}
                  aria-label={page.label}
                  aria-current={isActive ? 'page' : undefined}
                  title={page.label}
                  className={`w-10 h-10 rounded-full flex items-center justify-center border shrink-0 ${
                    isActive
                      ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] border-[var(--hz-accent)]'
                      : 'bg-transparent text-[var(--hz-text-secondary)] border-[var(--hz-border)] hover:text-[var(--hz-text)] hover:border-[var(--hz-border-strong)]'
                  }`}
                >
                  <Icon className="w-[17px] h-[17px]" />
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2 pt-3">
          <button
            type="button"
            onClick={() => onNavigate('about')}
            aria-label="About"
            aria-current={currentPage === 'about' ? 'page' : undefined}
            title="About"
            className={`w-9 h-9 rounded-full flex items-center justify-center border ${
              currentPage === 'about'
                ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] border-[var(--hz-accent)]'
                : 'border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
            }`}
          >
            <Info className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('help')}
            aria-label="Help & Tips"
            aria-current={currentPage === 'help' ? 'page' : undefined}
            title="Help & Tips"
            className={`w-9 h-9 rounded-full flex items-center justify-center border ${
              currentPage === 'help'
                ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] border-[var(--hz-accent)]'
                : 'border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
            }`}
          >
            <HelpCircle className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            aria-label="Settings"
            aria-current={currentPage === 'settings' ? 'page' : undefined}
            title="Settings"
            className={`w-9 h-9 rounded-full flex items-center justify-center border ${
              currentPage === 'settings'
                ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] border-[var(--hz-accent)]'
                : 'border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
            }`}
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={cycleInterface}
            aria-label={`Cycle UI interface (current: ${interfacePreset})`}
            title="Cycle UI Interface"
            className="w-9 h-9 rounded-full flex items-center justify-center border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)] hover:border-[var(--hz-accent)]"
          >
            <Palette className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            aria-label="Profile & Account"
            aria-current={currentPage === 'profile' ? 'page' : undefined}
            title="Profile & Account"
            className={`w-9 h-9 rounded-full overflow-hidden border ${
              currentPage === 'profile'
                ? 'border-[var(--hz-accent)] ring-2 ring-[var(--hz-accent)]'
                : 'border-[var(--hz-border-strong)] hover:border-[var(--hz-accent)]'
            }`}
          >
            <img
              src="/src/assets/images/horizzaa_avatar_user_1796964762902.jpg"
              alt="Workspace profile"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </button>
        </div>
      </aside>

      {/* Collapsible Secondary Sidebar: Conversations & Quick Search (Desktop) */}
      {layoutDensity === 'studio' && desktopSidebarOpen && (
        <aside
          aria-label="Conversation history sidebar"
          className="hidden lg:flex flex-col w-[256px] shrink-0 border-r border-[var(--hz-border)] bg-[var(--hz-sidebar)]"
        >
          {renderSidebarContent()}
        </aside>
      )}

      {/* Slide-over Conversations Drawer for Phones & Tablets */}
      {mobileThreadsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Saved Conversations"
          className="lg:hidden fixed inset-0 z-40 flex bg-black/55"
          onClick={() => setMobileThreadsOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full flex flex-col border-r border-[var(--hz-border-strong)] bg-[var(--hz-sidebar)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 pt-3 pb-1 flex items-center justify-between border-b border-[var(--hz-border)]">
              <span className="text-xs font-semibold text-[var(--hz-text-secondary)]">
                Thread Switcher
              </span>
              <button
                type="button"
                onClick={() => setMobileThreadsOpen(false)}
                aria-label="Close conversation list"
                className="p-1.5 rounded-lg text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderSidebarContent(() => setMobileThreadsOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Strict 3-Zone Top Navigation Bar */}
        <header className="h-14 shrink-0 px-3 md:px-6 border-b border-[var(--hz-border)] bg-[var(--hz-canvas)] flex items-center justify-between gap-3 md:gap-6">
          {/* Zone 1: Menu / Sidebar Toggle + Brand Wordmark */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="md:hidden w-9 h-9 rounded-lg flex items-center justify-center border border-[var(--hz-border)] text-[var(--hz-text)]"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMobileThreadsOpen(true)}
              aria-label="Open saved conversations drawer"
              className="lg:hidden w-9 h-9 rounded-lg flex items-center justify-center border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]"
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            {layoutDensity === 'studio' && (
              <button
                type="button"
                onClick={() => setDesktopSidebarOpen((v) => !v)}
                aria-pressed={desktopSidebarOpen}
                aria-label={desktopSidebarOpen ? 'Collapse conversations panel' : 'Expand conversations panel'}
                title={desktopSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                className="hidden lg:flex w-8 h-8 rounded-lg items-center justify-center border border-[var(--hz-border)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)] hover:border-[var(--hz-border-strong)]"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="font-display text-lg font-bold tracking-tight text-[var(--hz-text)] whitespace-nowrap shrink-0"
            >
              Horizzaa
            </button>
          </div>

          {/* Zone 2: Clean Single-Line Multipage Nav Links + More Menu */}
          <nav className="hidden md:flex items-center gap-4 lg:gap-5 text-[13px] font-medium" aria-label="Main navigation">
            {TOP_BAR_PRIMARY.map((pageId) => {
              const page = APP_PAGES.find((p) => p.id === pageId)!;
              const isActive = currentPage === page.id;
              return (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => onNavigate(page.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 ${
                    isActive
                      ? 'text-[var(--hz-text)] border-[var(--hz-accent)] font-semibold'
                      : 'text-[var(--hz-text-secondary)] border-transparent hover:text-[var(--hz-text)]'
                  }`}
                >
                  {page.label}
                </button>
              );
            })}

            <div className="relative">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((v) => !v)}
                aria-expanded={moreMenuOpen}
                className={`inline-flex items-center gap-1 py-1 whitespace-nowrap shrink-0 border-b-2 ${
                  TOP_BAR_MORE.includes(currentPage)
                    ? 'text-[var(--hz-text)] border-[var(--hz-accent)] font-semibold'
                    : 'text-[var(--hz-text-secondary)] border-transparent hover:text-[var(--hz-text)]'
                }`}
              >
                <span>More</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>

              {moreMenuOpen && (
                <div
                  role="menu"
                  aria-label="Additional Horizzaa pages"
                  className="absolute left-0 top-full mt-2 w-48 z-30 rounded-xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface)] p-1.5 shadow-xl space-y-0.5"
                >
                  {TOP_BAR_MORE.map((pageId) => {
                    const page = APP_PAGES.find((p) => p.id === pageId)!;
                    const Icon = PAGE_ICONS[page.id];
                    const active = currentPage === page.id;
                    return (
                      <button
                        key={page.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onNavigate(page.id);
                          setMoreMenuOpen(false);
                        }}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium ${
                          active
                            ? 'bg-[var(--hz-accent-soft)] text-[var(--hz-text)] font-semibold'
                            : 'text-[var(--hz-text-secondary)] hover:bg-[var(--hz-surface-elevated)] hover:text-[var(--hz-text)]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{page.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>

          {/* Zone 3: Quick New Chat CTA */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onNewThread();
                onNavigate('chat');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New Chat</span>
            </button>
          </div>
        </header>

        {/* Sub-toolbar: 7 Changeable UI Interfaces + Layout Density */}
        <div className="shrink-0 px-4 md:px-6 py-2 border-b border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] flex items-center justify-between gap-4 overflow-x-auto">
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-medium text-[var(--hz-text-secondary)] whitespace-nowrap">
              UI Design:
            </span>
            <div className="flex items-center gap-1 p-0.5 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface)]">
              {INTERFACE_PRESETS.map((preset) => {
                const active = interfacePreset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onChangeInterface(preset.id)}
                    aria-pressed={active}
                    title={preset.name}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] font-semibold'
                        : 'text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full border border-white/25 shrink-0"
                      style={{ backgroundColor: preset.swatches[2] }}
                      aria-hidden="true"
                    />
                    <span>{preset.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-1 p-0.5 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface)] shrink-0">
            <button
              type="button"
              onClick={() => onChangeLayoutDensity('studio')}
              aria-pressed={layoutDensity === 'studio'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                layoutDensity === 'studio'
                  ? 'bg-[var(--hz-surface-elevated)] text-[var(--hz-text)] font-semibold'
                  : 'text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" aria-hidden="true" />
              <span>Studio View</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLayoutDensity('focus')}
              aria-pressed={layoutDensity === 'focus'}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
                layoutDensity === 'focus'
                  ? 'bg-[var(--hz-surface-elevated)] text-[var(--hz-text)] font-semibold'
                  : 'text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
              }`}
            >
              Focus View
            </button>
          </div>
        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-[var(--hz-border)] bg-[var(--hz-surface)] px-4 py-3 space-y-2 shrink-0 max-h-[60vh] overflow-y-auto">
            <nav className="grid grid-cols-2 gap-2" aria-label="Mobile pages">
              {APP_PAGES.map((page) => {
                const Icon = PAGE_ICONS[page.id];
                const isActive = currentPage === page.id;
                return (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => {
                      onNavigate(page.id);
                      setMobileMenuOpen(false);
                    }}
                    aria-current={isActive ? 'page' : undefined}
                    className={`min-h-[44px] flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium border ${
                      isActive
                        ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] border-[var(--hz-accent)] font-semibold'
                        : 'bg-[var(--hz-surface-subtle)] text-[var(--hz-text-secondary)] border-[var(--hz-border)]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{page.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Active Page Viewport */}
        <main className="flex-1 min-h-0 overflow-y-auto">{children}</main>
      </div>
    </div>
  );
}
