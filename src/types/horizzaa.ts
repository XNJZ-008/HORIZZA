export type InterfacePreset =
  | 'obsidian'
  | 'crimson'
  | 'alabaster'
  | 'nordic'
  | 'amber'
  | 'emerald'
  | 'sandstone';

export type LayoutDensity = 'studio' | 'focus';

export type AppPage =
  | 'home'
  | 'chat'
  | 'history'
  | 'search'
  | 'files'
  | 'explore'
  | 'models'
  | 'studio'
  | 'tasks'
  | 'profile'
  | 'settings'
  | 'help'
  | 'about';

export type ModelId = 'horizzaa-live' | 'vezza-0.8' | 'proxima-3.3' | 'leoxa-7';

export type ReasoningDepth = 'low' | 'medium' | 'high';

export type ResponseStyle = 'concise' | 'balanced' | 'analytical' | 'editorial';

export type ResponseLength = 'concise' | 'standard' | 'detailed';

export interface ModelConfig {
  reasoningDepth: ReasoningDepth;
  style: ResponseStyle;
  maxResponseLength: ResponseLength;
  systemPrompt: string;
  webSearchEnabled: boolean;
  urlContextEnabled: boolean;
  fileAnalysisEnabled: boolean;
  codeToolsEnabled: boolean;
  askClarifyingQuestions: boolean;
  requireExternalAuth: boolean;
}

export interface ModelDefinition {
  id: ModelId;
  name: string;
  shortLabel: string;
  tagline: string;
  providerLabel: string;
  connected: boolean;
  connectionStatusText: string;
  backendModel?: string;
  contextWindowLabel: string;
  strengths: string[];
  unavailableReason?: string;
  defaultConfig: ModelConfig;
}

export interface ChatAttachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  kind: 'text' | 'image' | 'pdf';
  textContent?: string;
  base64Data?: string;
  previewUrl?: string;
}

export interface GroundingSource {
  title: string;
  url: string;
  domain: string;
}

export interface TaskStep {
  id: string;
  title: string;
  detail?: string;
  status: 'pending' | 'active' | 'completed';
}

export interface AuthorizationProposal {
  id: string;
  actionType: 'send_message' | 'publish_content' | 'spend_money' | 'external_change';
  title: string;
  summary: string;
  target: string;
  estimatedImpact: string;
  draftContent: string;
  decision: 'pending' | 'approved' | 'declined';
  decidedAt?: string;
}

export interface ProgressEventItem {
  step: string;
  label: string;
  timestamp: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: number;
  modelId: ModelId;
  modelName: string;
  attachments?: ChatAttachment[];
  sources?: GroundingSource[];
  searchQueries?: string[];
  taskPlan?: TaskStep[];
  authorization?: AuthorizationProposal;
  progressSteps?: ProgressEventItem[];
  unconnectedModelNotice?: {
    requestedModelId: ModelId;
    requestedModelName: string;
    originalPrompt: string;
  };
  error?: string;
}

export interface ChatThread {
  id: string;
  title: string;
  category: 'general' | 'research' | 'writing' | 'coding' | 'files';
  pinned?: boolean;
  assistantId?: string;
  assistantName?: string;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface CustomAssistant {
  id: string;
  name: string;
  role: string;
  instructions: string;
  preferredModelId: ModelId;
  tools: {
    webSearch: boolean;
    urlContext: boolean;
    fileAnalysis: boolean;
    codeTools: boolean;
  };
  starterPrompt: string;
  createdAt: number;
}

export interface UserProfile {
  displayName: string;
  email: string;
  roleTitle: string;
  workspaceGoal: string;
  defaultModelId: ModelId;
}

export interface PrivacySettings {
  confirmBeforeSend: boolean;
  confirmBeforePublish: boolean;
  confirmBeforeSpend: boolean;
  confirmBeforeExternalChange: boolean;
  saveLocalHistory: boolean;
  notifyOnLongTasks: boolean;
  notifyOnAuthRequests: boolean;
  highContrastLabels: boolean;
}

export interface AuthorizationLogEntry {
  id: string;
  title: string;
  actionType: AuthorizationProposal['actionType'];
  target: string;
  decision: 'approved' | 'declined';
  timestamp: number;
}

export interface ExploreWorkflow {
  id: string;
  title: string;
  category: 'research' | 'writing' | 'coding' | 'files' | 'planning';
  summary: string;
  promptTemplate: string;
  recommendedTools: {
    webSearch: boolean;
    urlContext: boolean;
    fileAnalysis: boolean;
    codeTools: boolean;
  };
  durationHint: string;
  imagePath?: string;
}

export interface WebSearchResult {
  id: string;
  title: string;
  url: string;
  domain: string;
  snippet: string;
  sourceEngine: 'News' | 'Wikipedia' | 'Web' | 'Tech';
  publishedAt?: string;
}

export interface WorkspaceTaskItem {
  id: string;
  title: string;
  detail: string;
  completed: boolean;
  createdAt: number;
}

export interface ServerConnectionHealth {
  ok: boolean;
  geminiConfigured: boolean;
  liveSearchReady: boolean;
  checkedAt: number | null;
  latencyMs?: number;
  errorMessage?: string;
}
