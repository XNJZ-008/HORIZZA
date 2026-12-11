import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AboutPage } from './components/AboutPage';
import { ChatHistoryPage } from './components/ChatHistoryPage';
import { ChatWorkspace } from './components/ChatWorkspace';
import { ExplorePage } from './components/ExplorePage';
import { FilesLabPage } from './components/FilesLabPage';
import { HelpPage } from './components/HelpPage';
import { HomePage } from './components/HomePage';
import { ModelsPage } from './components/ModelsPage';
import { ProfilePage } from './components/ProfilePage';
import { SearchPage } from './components/SearchPage';
import { SettingsPage } from './components/SettingsPage';
import { StudioPage } from './components/StudioPage';
import { TasksPage } from './components/TasksPage';
import { WorkspaceShell } from './components/WorkspaceShell';
import {
  APP_PAGES,
  buildUnconnectedModelNotice,
  createInitialModelConfigs,
  DEFAULT_CUSTOM_ASSISTANTS,
  getModelDefinition,
  resetModelConfig,
  resolvePageFromPath,
  updateModelConfig,
} from './lib/horizzaaLogic';
import type {
  AppPage,
  AuthorizationLogEntry,
  AuthorizationProposal,
  ChatAttachment,
  ChatMessage,
  ChatThread,
  CustomAssistant,
  ExploreWorkflow,
  InterfacePreset,
  LayoutDensity,
  ModelConfig,
  ModelId,
  PrivacySettings,
  ServerConnectionHealth,
  UserProfile,
  WorkspaceTaskItem,
} from './types/horizzaa';

const STORAGE_KEYS = {
  interfacePreset: 'horizzaa_interface_v1',
  layoutDensity: 'horizzaa_layout_v1',
  activeModelId: 'horizzaa_active_model_v1',
  modelConfigs: 'horizzaa_model_configs_v1',
  threads: 'horizzaa_threads_v1',
  privacy: 'horizzaa_privacy_v1',
  authLog: 'horizzaa_auth_log_v1',
  tasks: 'horizzaa_tasks_v1',
  assistants: 'horizzaa_assistants_v1',
  profile: 'horizzaa_profile_v1',
};

function createStarterThread(extras?: Partial<ChatThread>): ChatThread {
  return {
    id: `thread_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: 'New Workspace Session',
    category: 'general',
    pinned: false,
    updatedAt: Date.now(),
    messages: [],
    ...extras,
  };
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>(() =>
    resolvePageFromPath(window.location.pathname),
  );
  const [interfacePreset, setInterfacePreset] = useState<InterfacePreset>(() =>
    readStorage<InterfacePreset>(STORAGE_KEYS.interfacePreset, 'obsidian'),
  );
  const [layoutDensity, setLayoutDensity] = useState<LayoutDensity>(() =>
    readStorage<LayoutDensity>(STORAGE_KEYS.layoutDensity, 'studio'),
  );
  const [profile, setProfile] = useState<UserProfile>(() => {
    const saved = readStorage<UserProfile>(STORAGE_KEYS.profile, {
      displayName: 'Workspace Member',
      email: '',
      roleTitle: 'Workspace Builder',
      workspaceGoal: 'Verified research, code architecture, and custom assistant workflows.',
      defaultModelId: 'horizzaa-live',
    });
    const hasPersonalName =
      typeof saved.displayName === 'string' && saved.displayName.toLowerCase().includes('sanjiv');
    const hasPersonalEmail =
      typeof saved.email === 'string' && saved.email.toLowerCase().includes('sanjiv15star');
    return {
      ...saved,
      displayName: hasPersonalName ? 'Workspace Member' : saved.displayName || 'Workspace Member',
      email: hasPersonalEmail ? '' : saved.email || '',
    };
  });
  const [activeModelId, setActiveModelId] = useState<ModelId>(() =>
    readStorage<ModelId>(STORAGE_KEYS.activeModelId, profile.defaultModelId || 'horizzaa-live'),
  );
  const [modelConfigs, setModelConfigs] = useState<Record<ModelId, ModelConfig>>(() => ({
    ...createInitialModelConfigs(),
    ...readStorage<Partial<Record<ModelId, ModelConfig>>>(STORAGE_KEYS.modelConfigs, {}),
  }));
  const [privacy, setPrivacy] = useState<PrivacySettings>(() => ({
    confirmBeforeSend: true,
    confirmBeforePublish: true,
    confirmBeforeSpend: true,
    confirmBeforeExternalChange: true,
    saveLocalHistory: true,
    notifyOnLongTasks: true,
    notifyOnAuthRequests: true,
    highContrastLabels: true,
    ...readStorage<Partial<PrivacySettings>>(STORAGE_KEYS.privacy, {}),
  }));
  const [threads, setThreads] = useState<ChatThread[]>(() => {
    const saved = readStorage<ChatThread[]>(STORAGE_KEYS.threads, []);
    return saved.length > 0 ? saved : [createStarterThread()];
  });
  const [activeThreadId, setActiveThreadId] = useState<string>(() => threads[0]?.id || '');
  const [assistants, setAssistants] = useState<CustomAssistant[]>(() => {
    const saved = readStorage<CustomAssistant[]>(STORAGE_KEYS.assistants, []);
    return saved.length > 0 ? saved : DEFAULT_CUSTOM_ASSISTANTS;
  });
  const [authLog, setAuthLog] = useState<AuthorizationLogEntry[]>(() =>
    readStorage<AuthorizationLogEntry[]>(STORAGE_KEYS.authLog, []),
  );
  const [tasks, setTasks] = useState<WorkspaceTaskItem[]>(() =>
    readStorage<WorkspaceTaskItem[]>(STORAGE_KEYS.tasks, [
      {
        id: 'task_seed_1',
        title: 'Run a live web-grounded brief on Search or Workspace',
        detail: 'Verify current information with direct source links',
        completed: false,
        createdAt: Date.now(),
      },
    ]),
  );
  const [connectionHealth, setConnectionHealth] = useState<ServerConnectionHealth>({
    ok: true,
    geminiConfigured: true,
    liveSearchReady: true,
    checkedAt: null,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [composerDraft, setComposerDraft] = useState('');
  const [toolOverrides, setToolOverrides] = useState({
    webSearch: true,
    urlContext: true,
    fileAnalysis: true,
    codeTools: true,
  });
  const [studioDraft, setStudioDraft] = useState({ content: '', language: 'typescript' });
  const [isStreaming, setIsStreaming] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  const refreshHealth = useCallback(async () => {
    const start = Date.now();
    try {
      const res = await fetch('/api/health');
      const latencyMs = Date.now() - start;
      if (!res.ok) {
        setConnectionHealth({
          ok: false,
          geminiConfigured: false,
          liveSearchReady: false,
          checkedAt: Date.now(),
          latencyMs,
          errorMessage: 'Server health endpoint returned non-200 status.',
        });
        return;
      }
      const data = await res.json();
      setConnectionHealth({
        ok: Boolean(data.ok),
        geminiConfigured: Boolean(data.geminiConfigured),
        liveSearchReady: Boolean(data.liveSearchReady),
        checkedAt: Date.now(),
        latencyMs,
      });
    } catch {
      setConnectionHealth({
        ok: false,
        geminiConfigured: false,
        liveSearchReady: false,
        checkedAt: Date.now(),
        errorMessage: 'Unable to reach local Horizzaa backend.',
      });
    }
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  useEffect(() => {
    document.documentElement.setAttribute('data-interface', interfacePreset);
    try {
      window.localStorage.setItem(STORAGE_KEYS.interfacePreset, JSON.stringify(interfacePreset));
    } catch {
      // Ignore storage quota errors
    }
  }, [interfacePreset]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.layoutDensity, JSON.stringify(layoutDensity));
      window.localStorage.setItem(STORAGE_KEYS.activeModelId, JSON.stringify(activeModelId));
      window.localStorage.setItem(STORAGE_KEYS.modelConfigs, JSON.stringify(modelConfigs));
      window.localStorage.setItem(STORAGE_KEYS.privacy, JSON.stringify(privacy));
      window.localStorage.setItem(STORAGE_KEYS.authLog, JSON.stringify(authLog));
      window.localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
      window.localStorage.setItem(STORAGE_KEYS.assistants, JSON.stringify(assistants));
      window.localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(profile));
      if (privacy.saveLocalHistory) {
        window.localStorage.setItem(STORAGE_KEYS.threads, JSON.stringify(threads));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.threads);
      }
    } catch {
      // Ignore storage errors
    }
  }, [
    layoutDensity,
    activeModelId,
    modelConfigs,
    privacy,
    authLog,
    tasks,
    threads,
    assistants,
    profile,
  ]);

  useEffect(() => {
    const onPopState = () => {
      setCurrentPage(resolvePageFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = (page: AppPage) => {
    setCurrentPage(page);
    const targetPath = APP_PAGES.find((p) => p.id === page)?.path ?? '/home';
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
  };

  const activeThread = threads.find((t) => t.id === activeThreadId) ?? threads[0];
  const activeModel = getModelDefinition(activeModelId);

  const handleSelectModel = (modelId: ModelId) => {
    setActiveModelId(modelId);
    const cfg = modelConfigs[modelId] ?? getModelDefinition(modelId).defaultConfig;
    setToolOverrides({
      webSearch: cfg.webSearchEnabled,
      urlContext: cfg.urlContextEnabled,
      fileAnalysis: cfg.fileAnalysisEnabled,
      codeTools: cfg.codeToolsEnabled,
    });
  };

  const handleNewThread = (extras?: Partial<ChatThread>) => {
    const created = createStarterThread(extras);
    setThreads((prev) => [created, ...prev]);
    setActiveThreadId(created.id);
    return created;
  };

  const handleRenameThread = (threadId: string, newTitle: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, title: newTitle, updatedAt: Date.now() } : t)),
    );
  };

  const handleTogglePinThread = (threadId: string) => {
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, pinned: !t.pinned } : t)),
    );
  };

  const handleUpdateThreadCategory = (threadId: string, category: ChatThread['category']) => {
    setThreads((prev) => prev.map((t) => (t.id === threadId ? { ...t, category } : t)));
  };

  const handleDeleteThread = (threadId: string) => {
    setThreads((prev) => {
      const remaining = prev.filter((t) => t.id !== threadId);
      if (remaining.length === 0) {
        const fresh = createStarterThread();
        setActiveThreadId(fresh.id);
        return [fresh];
      }
      if (activeThreadId === threadId) {
        setActiveThreadId(remaining[0].id);
      }
      return remaining;
    });
  };

  const updateThreadMessages = (
    threadId: string,
    updater: (messages: ChatMessage[]) => ChatMessage[],
    newTitle?: string,
  ) => {
    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          title: newTitle ?? t.title,
          updatedAt: Date.now(),
          messages: updater(t.messages),
        };
      }),
    );
  };

  const handleSendMessage = async (
    prompt: string,
    attachments: ChatAttachment[],
    tools: { webSearch: boolean; urlContext: boolean; fileAnalysis: boolean; codeTools: boolean },
    overrideModelId?: ModelId,
    explicitThreadId?: string,
  ) => {
    const targetModelId = overrideModelId ?? activeModelId;
    if (overrideModelId) {
      handleSelectModel(overrideModelId);
    }

    const modelDef = getModelDefinition(targetModelId);
    const baseCfg = modelConfigs[targetModelId] ?? modelDef.defaultConfig;

    const targetThread =
      threads.find((t) => t.id === (explicitThreadId ?? activeThread.id)) ?? activeThread;
    const activeAssistant = targetThread.assistantId
      ? assistants.find((a) => a.id === targetThread.assistantId)
      : undefined;

    const effectiveModelCfg: ModelConfig = activeAssistant
      ? {
          ...baseCfg,
          systemPrompt: [baseCfg.systemPrompt, `Custom Assistant (${activeAssistant.name}): ${activeAssistant.instructions}`]
            .filter(Boolean)
            .join('\n\n'),
        }
      : baseCfg;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: prompt,
      createdAt: Date.now(),
      modelId: targetModelId,
      modelName: modelDef.name,
      attachments: attachments.map((a) => ({
        ...a,
        base64Data: undefined,
      })),
    };

    const nextTitle =
      targetThread.messages.length === 0
        ? prompt.slice(0, 42) + (prompt.length > 42 ? '...' : '')
        : undefined;

    if (!modelDef.connected) {
      const notice = buildUnconnectedModelNotice(targetModelId);
      const assistantNoticeMsg: ChatMessage = {
        id: `msg_a_${Date.now() + 1}`,
        role: 'assistant',
        content: notice.body,
        createdAt: Date.now(),
        modelId: targetModelId,
        modelName: modelDef.name,
        attachments,
        unconnectedModelNotice: {
          requestedModelId: targetModelId,
          requestedModelName: modelDef.name,
          originalPrompt: prompt,
        },
      };
      updateThreadMessages(
        targetThread.id,
        (msgs) => [...msgs, userMsg, assistantNoticeMsg],
        nextTitle,
      );
      return;
    }

    const assistantId = `msg_a_${Date.now() + 1}`;
    const assistantStub: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
      modelId: targetModelId,
      modelName: modelDef.name,
      progressSteps: [],
    };

    const historySnapshot = [...targetThread.messages, userMsg];
    updateThreadMessages(
      targetThread.id,
      (msgs) => [...msgs, userMsg, assistantStub],
      nextTitle,
    );

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          modelId: targetModelId,
          modelConfig: effectiveModelCfg,
          tools,
          attachments,
          messages: historySnapshot.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok || !response.body) {
        const errBody = await response.json().catch(() => ({ error: 'Request failed.' }));
        updateThreadMessages(targetThread.id, (msgs) =>
          msgs.map((m) =>
            m.id === assistantId
              ? { ...m, error: errBody.error || 'Unable to complete response.' }
              : m,
          ),
        );
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const processFrame = (frame: string) => {
        const lines = frame.split(/\r?\n/);
        let eventType = 'message';
        let dataRaw = '';
        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventType = line.slice(6).trim();
          } else if (line.startsWith('data:')) {
            dataRaw += line.slice(5).trim();
          }
        }
        if (!dataRaw) return;
        const payload = JSON.parse(dataRaw);

        if (eventType === 'progress') {
          updateThreadMessages(targetThread.id, (msgs) =>
            msgs.map((m) =>
              m.id === assistantId
                ? { ...m, progressSteps: [...(m.progressSteps ?? []), payload] }
                : m,
            ),
          );
        } else if (eventType === 'delta') {
          updateThreadMessages(targetThread.id, (msgs) =>
            msgs.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + (payload.text || '') } : m,
            ),
          );
        } else if (eventType === 'sources') {
          updateThreadMessages(targetThread.id, (msgs) =>
            msgs.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    sources: payload.sources ?? [],
                    searchQueries: payload.searchQueries ?? [],
                  }
                : m,
            ),
          );
        } else if (eventType === 'task_plan') {
          updateThreadMessages(targetThread.id, (msgs) =>
            msgs.map((m) =>
              m.id === assistantId ? { ...m, taskPlan: payload.steps ?? [] } : m,
            ),
          );
        } else if (eventType === 'authorization_request') {
          updateThreadMessages(targetThread.id, (msgs) =>
            msgs.map((m) => (m.id === assistantId ? { ...m, authorization: payload } : m)),
          );
        } else if (eventType === 'error') {
          updateThreadMessages(targetThread.id, (msgs) =>
            msgs.map((m) =>
              m.id === assistantId ? { ...m, error: payload.error || 'Stream error.' } : m,
            ),
          );
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          buffer += decoder.decode();
          break;
        }
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split(/\r?\n\r?\n/);
        buffer = frames.pop() ?? '';

        for (const frame of frames) {
          processFrame(frame);
        }
      }

      if (buffer.trim()) {
        for (const frame of buffer.split(/\r?\n\r?\n/)) {
          if (frame.trim()) processFrame(frame);
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        updateThreadMessages(targetThread.id, (msgs) =>
          msgs.map((m) =>
            m.id === assistantId
              ? { ...m, error: 'Connection interrupted while streaming response.' }
              : m,
          ),
        );
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
  };

  const handleDecideAuthorization = (
    messageId: string,
    proposal: AuthorizationProposal,
    decision: 'approved' | 'declined',
  ) => {
    const decidedAt = new Date().toISOString();
    updateThreadMessages(activeThread.id, (msgs) => {
      const updated = msgs.map((m) =>
        m.id === messageId && m.authorization
          ? { ...m, authorization: { ...m.authorization, decision, decidedAt } }
          : m,
      );

      const followUp: ChatMessage = {
        id: `msg_auth_${Date.now()}`,
        role: 'assistant',
        modelId: activeModelId,
        modelName: activeModel.name,
        createdAt: Date.now(),
        content:
          decision === 'approved'
            ? `Authorization recorded for **${proposal.title}** (${proposal.target}). Note: No external email, publisher, or payment provider is linked to this local workspace yet, so your approved draft is ready to copy or dispatch via your connected tool.`
            : `Declined **${proposal.title}**. No external action was taken and nothing was sent or published.`,
      };
      return [...updated, followUp];
    });

    setAuthLog((prev) => [
      {
        id: `log_${Date.now()}`,
        title: proposal.title,
        actionType: proposal.actionType,
        target: proposal.target,
        decision,
        timestamp: Date.now(),
      },
      ...prev,
    ]);
  };

  const handleLaunchWorkflow = (workflow: ExploreWorkflow) => {
    handleNewThread({ category: workflow.category === 'planning' ? 'general' : workflow.category });
    setComposerDraft(workflow.promptTemplate);
    setToolOverrides(workflow.recommendedTools);
    navigate('chat');
  };

  const handleLaunchAssistant = (assistant: CustomAssistant) => {
    handleNewThread({
      title: `${assistant.name} Session`,
      assistantId: assistant.id,
      assistantName: assistant.name,
    });
    setActiveModelId(assistant.preferredModelId);
    setToolOverrides(assistant.tools);
    setComposerDraft(assistant.starterPrompt);
    navigate('chat');
  };

  const handleOpenCodeInStudio = (code: string, language: string) => {
    setStudioDraft({ content: code, language });
    navigate('studio');
  };

  return (
    <WorkspaceShell
      currentPage={currentPage}
      onNavigate={navigate}
      interfacePreset={interfacePreset}
      onChangeInterface={setInterfacePreset}
      layoutDensity={layoutDensity}
      onChangeLayoutDensity={setLayoutDensity}
      threads={threads}
      activeThreadId={activeThread.id}
      onSelectThread={setActiveThreadId}
      onNewThread={() => handleNewThread()}
      onRenameThread={handleRenameThread}
      onTogglePinThread={handleTogglePinThread}
      onDeleteThread={handleDeleteThread}
      activeModel={activeModel}
      connectionHealth={connectionHealth}
      searchQuery={searchQuery}
      onSearchQueryChange={setSearchQuery}
    >
      {currentPage === 'home' && (
        <HomePage
          activeModel={activeModel}
          connectionHealth={connectionHealth}
          onRefreshHealth={refreshHealth}
          interfacePreset={interfacePreset}
          onChangeInterface={setInterfacePreset}
          onSelectModel={handleSelectModel}
          onNavigate={navigate}
          onQuickAskInChat={(prompt) => {
            const created = handleNewThread();
            navigate('chat');
            handleSendMessage(prompt, [], toolOverrides, undefined, created.id);
          }}
        />
      )}

      {currentPage === 'chat' && (
        <ChatWorkspace
          thread={activeThread}
          activeModelId={activeModelId}
          modelConfigs={modelConfigs}
          onSelectModel={handleSelectModel}
          onSendMessage={handleSendMessage}
          isStreaming={isStreaming}
          onStopStreaming={handleStopStreaming}
          onDecideAuthorization={handleDecideAuthorization}
          onOpenModelsPage={() => navigate('models')}
          onOpenSettingsPage={() => navigate('settings')}
          onOpenCodeInStudio={handleOpenCodeInStudio}
          layoutDensity={layoutDensity}
          composerDraft={composerDraft}
          onComposerDraftChange={setComposerDraft}
          toolOverrides={toolOverrides}
          onToolOverridesChange={setToolOverrides}
          connectionHealth={connectionHealth}
          onRefreshHealth={refreshHealth}
        />
      )}

      {currentPage === 'history' && (
        <ChatHistoryPage
          threads={threads}
          activeThreadId={activeThread.id}
          onOpenThread={(id) => {
            setActiveThreadId(id);
            navigate('chat');
          }}
          onNewThread={() => {
            handleNewThread();
            navigate('chat');
          }}
          onRenameThread={handleRenameThread}
          onTogglePinThread={handleTogglePinThread}
          onUpdateThreadCategory={handleUpdateThreadCategory}
          onDeleteThread={handleDeleteThread}
        />
      )}

      {currentPage === 'search' && (
        <SearchPage
          onContinueInChat={(prompt) => {
            handleNewThread({ category: 'research' });
            setComposerDraft(prompt);
            navigate('chat');
          }}
        />
      )}

      {currentPage === 'files' && (
        <FilesLabPage
          onSendFileToChat={(attachment, prompt) => {
            const created = handleNewThread({ category: 'files' });
            navigate('chat');
            handleSendMessage(prompt, [attachment], toolOverrides, undefined, created.id);
          }}
        />
      )}

      {currentPage === 'explore' && (
        <ExplorePage
          onLaunchWorkflow={handleLaunchWorkflow}
          onOpenStudio={() => navigate('studio')}
        />
      )}

      {currentPage === 'models' && (
        <ModelsPage
          activeModelId={activeModelId}
          modelConfigs={modelConfigs}
          onSelectActiveModel={handleSelectModel}
          onUpdateModelConfig={(id, patch) =>
            setModelConfigs((prev) => updateModelConfig(prev, id, patch))
          }
          onResetModelConfig={(id) =>
            setModelConfigs((prev) => resetModelConfig(prev, id))
          }
          onOpenChat={() => navigate('chat')}
        />
      )}

      {currentPage === 'studio' && (
        <StudioPage
          initialContent={studioDraft.content}
          initialLanguage={studioDraft.language}
          onSendToChat={(prompt) => {
            setComposerDraft(prompt);
            navigate('chat');
          }}
          assistants={assistants}
          onSaveAssistant={(assistant) => setAssistants((prev) => [assistant, ...prev])}
          onDeleteAssistant={(id) => setAssistants((prev) => prev.filter((a) => a.id !== id))}
          onLaunchAssistant={handleLaunchAssistant}
        />
      )}

      {currentPage === 'tasks' && (
        <TasksPage
          tasks={tasks}
          onAddTasks={(items) =>
            setTasks((prev) => [
              ...items.map((item, idx) => ({
                id: `task_${Date.now()}_${idx}`,
                title: item.title,
                detail: item.detail,
                completed: false,
                createdAt: Date.now(),
              })),
              ...prev,
            ])
          }
          onToggleTask={(id) =>
            setTasks((prev) =>
              prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
            )
          }
          onDeleteTask={(id) => setTasks((prev) => prev.filter((t) => t.id !== id))}
          authLog={authLog}
        />
      )}

      {currentPage === 'profile' && (
        <ProfilePage
          profile={profile}
          onUpdateProfile={(patch) => {
            setProfile((prev) => ({ ...prev, ...patch }));
            if (patch.defaultModelId) {
              handleSelectModel(patch.defaultModelId);
            }
          }}
          interfacePreset={interfacePreset}
          onChangeInterface={setInterfacePreset}
          stats={{
            threadCount: threads.length,
            assistantCount: assistants.length,
            taskCount: tasks.length,
            authCount: authLog.length,
          }}
        />
      )}

      {currentPage === 'settings' && (
        <SettingsPage
          interfacePreset={interfacePreset}
          onChangeInterface={setInterfacePreset}
          layoutDensity={layoutDensity}
          onChangeLayoutDensity={setLayoutDensity}
          privacy={privacy}
          onUpdatePrivacy={(patch) => setPrivacy((prev) => ({ ...prev, ...patch }))}
          authLog={authLog}
          onClearHistory={() => {
            const fresh = createStarterThread();
            setThreads([fresh]);
            setActiveThreadId(fresh.id);
            setAuthLog([]);
            window.localStorage.removeItem(STORAGE_KEYS.threads);
            window.localStorage.removeItem(STORAGE_KEYS.authLog);
          }}
        />
      )}

      {currentPage === 'help' && (
        <HelpPage
          connectionHealth={connectionHealth}
          onRefreshHealth={refreshHealth}
          onNavigate={navigate}
        />
      )}

      {currentPage === 'about' && <AboutPage />}
    </WorkspaceShell>
  );
}
