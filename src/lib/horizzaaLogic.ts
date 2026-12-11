import type {
  AppPage,
  ChatAttachment,
  ChatThread,
  CustomAssistant,
  ExploreWorkflow,
  GroundingSource,
  InterfacePreset,
  ModelConfig,
  ModelDefinition,
  ModelId,
} from '../types/horizzaa.ts';

export const APP_PAGES: { id: AppPage; path: string; label: string; group: 'primary' | 'workspace' | 'account' }[] = [
  { id: 'home', path: '/home', label: 'Home', group: 'primary' },
  { id: 'chat', path: '/chat', label: 'Workspace', group: 'primary' },
  { id: 'history', path: '/history', label: 'Chat History', group: 'primary' },
  { id: 'search', path: '/search', label: 'Web Search', group: 'primary' },
  { id: 'files', path: '/files', label: 'File Lab', group: 'primary' },
  { id: 'models', path: '/models', label: 'Models', group: 'workspace' },
  { id: 'studio', path: '/studio', label: 'Studio', group: 'workspace' },
  { id: 'explore', path: '/explore', label: 'Explore', group: 'workspace' },
  { id: 'tasks', path: '/tasks', label: 'Tasks', group: 'workspace' },
  { id: 'profile', path: '/profile', label: 'Profile', group: 'account' },
  { id: 'settings', path: '/settings', label: 'Settings', group: 'account' },
  { id: 'help', path: '/help', label: 'Help & Tips', group: 'account' },
  { id: 'about', path: '/about', label: 'About', group: 'account' },
];

export const INTERFACE_PRESETS: {
  id: InterfacePreset;
  name: string;
  shortName: string;
  mode: 'dark' | 'light';
  subtitle: string;
  swatches: [string, string, string];
}[] = [
  {
    id: 'obsidian',
    name: 'Obsidian Atelier',
    shortName: 'Obsidian',
    mode: 'dark',
    subtitle: 'Matte carbon surfaces, olive-sage accents, analytical bento structure.',
    swatches: ['#0B0C0B', '#161816', '#9FB07F'],
  },
  {
    id: 'crimson',
    name: 'Crimson Salon',
    shortName: 'Crimson',
    mode: 'dark',
    subtitle: 'Deep burgundy stage, plum-slate navigation rail, rose-coral focus.',
    swatches: ['#240514', '#352639', '#F43F5E'],
  },
  {
    id: 'alabaster',
    name: 'Alabaster Studio',
    shortName: 'Alabaster',
    mode: 'light',
    subtitle: 'Bright gallery paper canvas, crisp ink typography, high-contrast cobalt.',
    swatches: ['#F5F5F1', '#FFFFFF', '#1D4ED8'],
  },
  {
    id: 'nordic',
    name: 'Nordic Slate',
    shortName: 'Nordic',
    mode: 'dark',
    subtitle: 'Midnight slate navy surfaces paired with crisp glacier cyan highlights.',
    swatches: ['#0C121E', '#151F33', '#38BDF8'],
  },
  {
    id: 'amber',
    name: 'Amber Monograph',
    shortName: 'Amber',
    mode: 'dark',
    subtitle: 'Warm espresso dark study accented by burnished amber gold.',
    swatches: ['#130F0B', '#201913', '#F59E0B'],
  },
  {
    id: 'emerald',
    name: 'Emerald Terminal',
    shortName: 'Emerald',
    mode: 'dark',
    subtitle: 'Deep forest charcoal paired with crisp mint-jade engineering accents.',
    swatches: ['#07120E', '#10231B', '#34D399'],
  },
  {
    id: 'sandstone',
    name: 'Sandstone Daylight',
    shortName: 'Sandstone',
    mode: 'light',
    subtitle: 'Warm sunlit linen canvas with editorial terracotta clay accents.',
    swatches: ['#F6EFE6', '#FDFAF5', '#C2410C'],
  },
];

export const TOOL_EXPLANATIONS = [
  {
    key: 'webSearch' as const,
    label: 'Web Search',
    description: 'Queries live news, Wikipedia, DuckDuckGo, and Hacker News to ground current facts with clickable URLs.',
  },
  {
    key: 'urlContext' as const,
    label: 'URL Reader',
    description: 'Safely reads public http/https links you paste in your message so Horizzaa can quote and compare pages.',
  },
  {
    key: 'fileAnalysis' as const,
    label: 'File Analysis',
    description: 'Inspects uploaded PNG/JPG/WEBP images, PDFs, CSVs, Markdown notes, and source code up to 6 MB.',
  },
  {
    key: 'codeTools' as const,
    label: 'Code & Studio Help',
    description: 'Supports structured task planning, code review, refactoring, and sending code blocks to Studio.',
  },
];

export const DEFAULT_CUSTOM_ASSISTANTS: CustomAssistant[] = [
  {
    id: 'asst_research_brief',
    name: 'Source-First Researcher',
    role: 'Fact verification & live web synthesis',
    instructions:
      'Prioritize primary documentation and recent web sources. Distinguish verified facts from unconfirmed claims and always list source links.',
    preferredModelId: 'horizzaa-live',
    tools: { webSearch: true, urlContext: true, fileAnalysis: true, codeTools: false },
    starterPrompt: 'Research the latest developments on [topic] and compare at least 3 sources.',
    createdAt: 1733800000000,
  },
  {
    id: 'asst_code_reviewer',
    name: 'Architecture Reviewer',
    role: 'TypeScript & system edge-case audit',
    instructions:
      'Analyze code for correctness, security boundaries, accessibility, and clean abstractions before proposing minimal fixes.',
    preferredModelId: 'horizzaa-live',
    tools: { webSearch: false, urlContext: false, fileAnalysis: true, codeTools: true },
    starterPrompt: 'Audit this TypeScript module for edge cases, security risks, and test coverage gaps.',
    createdAt: 1733800001000,
  },
  {
    id: 'asst_editorial_desk',
    name: 'Clarity Editor',
    role: 'Concise writing & stakeholder memos',
    instructions:
      'Tighten phrasing, eliminate jargon, preserve author voice, and verify dates or claims before any external dispatch.',
    preferredModelId: 'horizzaa-live',
    tools: { webSearch: true, urlContext: false, fileAnalysis: true, codeTools: false },
    starterPrompt: 'Edit this draft for clarity and brevity, then summarize the structural changes made.',
    createdAt: 1733800002000,
  },
];

export const MODELS: Record<ModelId, ModelDefinition> = {
  'horizzaa-live': {
    id: 'horizzaa-live',
    name: 'Horizzaa Live',
    shortLabel: 'Horizzaa Live',
    tagline: 'Instant workspace engine for rapid everyday answers, live web search, and tool orchestration.',
    providerLabel: 'Active · Instant Workspace Tier',
    connected: true,
    connectionStatusText: 'Connected',
    contextWindowLabel: '1M tokens',
    strengths: ['Instant Answers', 'Live Web Search', 'File & Image Analysis', 'Multi-step Tasks'],
    defaultConfig: {
      reasoningDepth: 'medium',
      style: 'balanced',
      maxResponseLength: 'standard',
      systemPrompt: '',
      webSearchEnabled: true,
      urlContextEnabled: true,
      fileAnalysisEnabled: true,
      codeToolsEnabled: true,
      askClarifyingQuestions: true,
      requireExternalAuth: true,
    },
  },
  'vezza-0.8': {
    id: 'vezza-0.8',
    name: 'Vezza 0.8',
    shortLabel: 'Vezza 0.8',
    tagline: 'Compact speed-focused engine for rapid drafting, quick triage, and direct answers.',
    providerLabel: 'Active · Compact Speed Tier',
    connected: true,
    connectionStatusText: 'Connected',
    contextWindowLabel: '128K tokens',
    strengths: ['Fast Triage', 'Short Summaries', 'Lightweight Edits'],
    defaultConfig: {
      reasoningDepth: 'low',
      style: 'concise',
      maxResponseLength: 'concise',
      systemPrompt: 'Give crisp, direct answers and highlight any assumptions up front.',
      webSearchEnabled: true,
      urlContextEnabled: false,
      fileAnalysisEnabled: true,
      codeToolsEnabled: true,
      askClarifyingQuestions: true,
      requireExternalAuth: true,
    },
  },
  'proxima-3.3': {
    id: 'proxima-3.3',
    name: 'Proxima 3.3',
    shortLabel: 'Proxima 3.3',
    tagline: 'Structured analytical engine tailored for research synthesis, multi-step logic, and verification.',
    providerLabel: 'Active · Analytical Research Tier',
    connected: true,
    connectionStatusText: 'Connected',
    contextWindowLabel: '256K tokens',
    strengths: ['Source Verification', 'Multi-step Analysis', 'Research Memos'],
    defaultConfig: {
      reasoningDepth: 'high',
      style: 'analytical',
      maxResponseLength: 'detailed',
      systemPrompt: 'Verify mutable facts against web sources, separate verified claims from gaps, and cite links.',
      webSearchEnabled: true,
      urlContextEnabled: true,
      fileAnalysisEnabled: true,
      codeToolsEnabled: true,
      askClarifyingQuestions: true,
      requireExternalAuth: true,
    },
  },
  'leoxa-7': {
    id: 'leoxa-7',
    name: 'Leoxa 7',
    shortLabel: 'Leoxa 7',
    tagline: 'Long-form editorial & software architecture engine for codebases, specs, and polished prose.',
    providerLabel: 'Active · Editorial & Code Tier',
    connected: true,
    connectionStatusText: 'Connected',
    contextWindowLabel: '1M tokens',
    strengths: ['Editorial Polish', 'System Architecture', 'Deep Code Review'],
    defaultConfig: {
      reasoningDepth: 'high',
      style: 'editorial',
      maxResponseLength: 'detailed',
      systemPrompt: 'Prioritize clarity, maintainable architecture, and transparent trade-off explanations.',
      webSearchEnabled: true,
      urlContextEnabled: true,
      fileAnalysisEnabled: true,
      codeToolsEnabled: true,
      askClarifyingQuestions: true,
      requireExternalAuth: true,
    },
  },
};

export const MODEL_ORDER: ModelId[] = ['horizzaa-live', 'vezza-0.8', 'proxima-3.3', 'leoxa-7'];

export function getModelDefinition(modelId: ModelId): ModelDefinition {
  return MODELS[modelId] ?? MODELS['horizzaa-live'];
}

export function createInitialModelConfigs(): Record<ModelId, ModelConfig> {
  return {
    'horizzaa-live': { ...MODELS['horizzaa-live'].defaultConfig },
    'vezza-0.8': { ...MODELS['vezza-0.8'].defaultConfig },
    'proxima-3.3': { ...MODELS['proxima-3.3'].defaultConfig },
    'leoxa-7': { ...MODELS['leoxa-7'].defaultConfig },
  };
}

export function updateModelConfig(
  configs: Record<ModelId, ModelConfig>,
  modelId: ModelId,
  patch: Partial<ModelConfig>,
): Record<ModelId, ModelConfig> {
  const current = configs[modelId] ?? MODELS[modelId].defaultConfig;
  return {
    ...configs,
    [modelId]: {
      ...current,
      ...patch,
    },
  };
}

export function resetModelConfig(
  configs: Record<ModelId, ModelConfig>,
  modelId: ModelId,
): Record<ModelId, ModelConfig> {
  return {
    ...configs,
    [modelId]: { ...MODELS[modelId].defaultConfig },
  };
}

export function resolvePageFromPath(pathname: string): AppPage {
  const normalized = pathname.replace(/\/+$/, '').toLowerCase();
  if (!normalized || normalized === '/') return 'home';
  const match = APP_PAGES.find((page) => page.path === normalized);
  return match ? match.id : 'home';
}

export function sortAndFilterThreads(
  threads: ChatThread[],
  query: string,
  categoryFilter: 'all' | ChatThread['category'] = 'all',
): ChatThread[] {
  const q = query.trim().toLowerCase();
  return [...threads]
    .filter((thread) => {
      if (categoryFilter !== 'all' && thread.category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      if (thread.title.toLowerCase().includes(q)) return true;
      if (thread.assistantName?.toLowerCase().includes(q)) return true;
      return thread.messages.some((m) => m.content.toLowerCase().includes(q));
    })
    .sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return b.updatedAt - a.updatedAt;
    });
}

export function sanitizeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isPrivateOrBlockedIpOrHost(hostOrIp: string): boolean {
  const lower = hostOrIp.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!lower) return true;
  if (
    lower === 'localhost' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal') ||
    lower === '::1' ||
    lower === '0:0:0:0:0:0:0:1' ||
    lower.startsWith('fe80:') ||
    lower.startsWith('fc') ||
    lower.startsWith('fd')
  ) {
    return true;
  }
  const ipv4Match = lower.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const [a, b] = [Number(ipv4Match[1]), Number(ipv4Match[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
  }
  return false;
}

export function stripHtmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractDomain(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

export function extractUrlsFromText(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s)>\]"']+/gi) ?? [];
  const seen = new Set<string>();
  const valid: string[] = [];
  for (const raw of matches) {
    const clean = sanitizeExternalUrl(raw.replace(/[.,;:!?]+$/, ''));
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      valid.push(clean);
    }
  }
  return valid.slice(0, 10);
}

export function deduplicateSources(sources: { title?: string; url?: string }[]): GroundingSource[] {
  const seen = new Set<string>();
  const result: GroundingSource[] = [];
  for (const item of sources) {
    if (!item.url) continue;
    const safeUrl = sanitizeExternalUrl(item.url);
    if (!safeUrl || seen.has(safeUrl)) continue;
    seen.add(safeUrl);
    const domain = extractDomain(safeUrl);
    result.push({
      url: safeUrl,
      domain,
      title: item.title?.trim() || domain,
    });
  }
  return result;
}

const INSTRUCTION_SENTENCE_RE =
  /^(summarize|summarise|explain|cite|list|include|provide|format|write|return|give|keep|make|respond|answer)\b.*\b(sentences?|words?|bullets?|points?|citations?|sources?|links?|table|summary|concise|brief|short)\b/i;

export function extractSearchQueryFromPrompt(prompt: string): string {
  const withoutCode = prompt
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/https?:\/\/[^\s)>\]"']+/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!withoutCode) return '';

  // Split into sentence-like segments while keeping version numbers like "7.0" intact
  const segments = withoutCode
    .split(/(?<=[?!])\s+|(?<!\d)\.(?!\d)\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const nonInstructionSegments = segments.filter((seg) => !INSTRUCTION_SENTENCE_RE.test(seg));
  const candidate =
    nonInstructionSegments.find((seg) => seg.includes('?')) ||
    nonInstructionSegments[0] ||
    segments[0] ||
    withoutCode;

  let cleaned = candidate
    .replace(/[?!.]+$/g, '')
    .replace(
      /\b(?:and\s+)?(?:summarize|summarise|cite|list\s+sources|include\s+citations?|with\s+citations?|with\s+sources?|in\s+\d+\s+(?:sentences?|words?|bullets?)|briefly|concisely)\b.*$/i,
      '',
    )
    .replace(
      /^(?:hey\s+horizzaa|horizzaa|please|can\s+you|could\s+you|would\s+you)\s*[,:\-]?\s*/i,
      '',
    )
    .replace(
      /^(?:tell\s+me\s+about|tell\s+me|what\s+is|what\s+are|what's|who\s+is|who\s+are|when\s+did|where\s+is|explain|research(?:\s+the\s+latest\s+updates\s+on)?|search\s+for|search|look\s+up|find\s+out\s+about|find|compare)\s+/i,
      '',
    )
    .replace(/^(?:the|a|an)\s+/i, '')
    .replace(/\b(?:right\s+now|currently|please)\b/gi, '')
    .replace(/\s+(?:at|on|in|from|for|to|with|about|and)$/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) {
    cleaned = withoutCode.slice(0, 100).trim();
  }

  return cleaned.slice(0, 140);
}

const WEB_SEARCH_TRIGGER_RE =
  /\b(latest|recent|recently|current|currently|today|tonight|yesterday|this\s+week|this\s+month|this\s+year|2025|2026|2027|news|headline|headlines|update|updates|release|released|version|roadmap|price|pricing|stock|weather|forecast|score|standings|election|ceo|president|who\s+is|who\s+won|when\s+did|search|look\s+up|find\s+online|web|cite|citations?|sources?|verify|research)\b|\b\d+\.\d+\b/i;

const NON_WEB_ONLY_RE =
  /^(hi|hello|hey|thanks|thank\s+you|ok|okay|yo|sup|good\s+(morning|afternoon|evening))\b[!.?]*$/i;

export function shouldRunWebSearchForPrompt(prompt: string, hasAttachments = false): boolean {
  const trimmed = prompt.trim();
  if (!trimmed || NON_WEB_ONLY_RE.test(trimmed)) return false;
  if (trimmed.includes('http://') || trimmed.includes('https://')) {
    // URL reader handles direct URLs; only also web-search if explicitly requested
    return /\b(search|cite|citations?|latest|news|compare|research|verify)\b/i.test(trimmed);
  }
  if (hasAttachments && !/\b(search|cite|citations?|latest|news|verify\s+online)\b/i.test(trimmed)) {
    return false;
  }
  return WEB_SEARCH_TRIGGER_RE.test(trimmed);
}

const SEARCH_STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from',
  'is', 'are', 'was', 'were', 'be', 'been', 'being', 'about', 'into', 'over', 'after',
  'what', 'which', 'who', 'whom', 'whose', 'when', 'where', 'why', 'how', 'latest', 'new',
  'update', 'updates', 'news', 'info', 'information', 'vs', 'versus',
]);

export function scoreSearchResultRelevance(query: string, title: string, snippet: string): number {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return 0;

  const rawTokens = cleanQuery.match(/[a-z0-9]+(?:[._-][a-z0-9]+)*/g) ?? [];
  const meaningfulTokens = Array.from(
    new Set(rawTokens.filter((t) => t.length >= 2 && !SEARCH_STOPWORDS.has(t))),
  );
  const tokens = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;
  if (tokens.length === 0) return 0;

  const titleLower = title.toLowerCase();
  const snippetLower = snippet.toLowerCase();
  let score = 0;
  let matchedTokenCount = 0;

  if (cleanQuery.length >= 4 && titleLower.includes(cleanQuery)) {
    score += 10;
  } else if (cleanQuery.length >= 4 && snippetLower.includes(cleanQuery)) {
    score += 5;
  }

  for (const token of tokens) {
    const inTitle = titleLower.includes(token);
    const inSnippet = snippetLower.includes(token);
    if (inTitle || inSnippet) {
      matchedTokenCount += 1;
      if (inTitle) score += 4;
      if (inSnippet) score += 1.5;
    }
  }

  // Require at least one non-trivial match; penalize partial coverage on multi-word technical queries
  if (matchedTokenCount === 0) return 0;
  if (tokens.length >= 2 && matchedTokenCount === tokens.length) {
    score += 4;
  }

  return score;
}

export function detectConsequentialIntent(prompt: string): {
  isConsequential: boolean;
  actionType: 'send_message' | 'publish_content' | 'spend_money' | 'external_change' | null;
} {
  const lower = prompt.toLowerCase();
  if (/\b(buy|purchase|pay|checkout|order|spend|transfer funds|subscribe)\b/.test(lower)) {
    return { isConsequential: true, actionType: 'spend_money' };
  }
  if (/\b(publish|deploy|tweet|post publicly|release)\b/.test(lower)) {
    return { isConsequential: true, actionType: 'publish_content' };
  }
  if (
    /\b(send|email|text|dm|message|slack|reply to)\b/.test(lower) &&
    /\b(to|email|client|team|boss|recipient|channel|@)\b/.test(lower)
  ) {
    return { isConsequential: true, actionType: 'send_message' };
  }
  if (/\b(delete account|drop table|push to prod|overwrite production|modify billing)\b/.test(lower)) {
    return { isConsequential: true, actionType: 'external_change' };
  }
  return { isConsequential: false, actionType: null };
}

export function formatApiErrorMessage(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || 'Request failed.');
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('"code":429') || raw.includes('"code": 429')) {
    return 'Quota or rate limit reached for the connected AI service key. Wait a moment and retry, or check your key in Settings > Secrets.';
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return 'The configured API key was rejected. Check Settings > Secrets.';
  }
  try {
    const outer = JSON.parse(raw);
    const innerRaw = outer?.error?.message;
    if (typeof innerRaw === 'string') {
      try {
        const inner = JSON.parse(innerRaw);
        if (typeof inner?.error?.message === 'string') {
          return inner.error.message.trim();
        }
      } catch {
        return innerRaw.trim();
      }
    }
    if (typeof outer?.message === 'string') {
      return outer.message.trim();
    }
  } catch {
    // Plain text error
  }
  return raw;
}

export function buildUnconnectedModelNotice(modelId: ModelId): {
  title: string;
  body: string;
} {
  const model = getModelDefinition(modelId);
  return {
    title: `${model.name} is not connected yet`,
    body: `${model.name} is configured in your workspace as an external model option (${model.connectionStatusText}), and no live ${model.name} API is connected yet. Horizzaa will not fabricate a response under its name. Switch to Horizzaa Live to run this request right now with live search and tools.`,
  };
}

export function classifyAttachmentMime(mimeType: string, fileName: string): ChatAttachment['kind'] | null {
  const lowerName = fileName.toLowerCase();
  if (mimeType.startsWith('image/')) {
    if (['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(mimeType)) {
      return 'image';
    }
    return null;
  }
  if (mimeType === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return 'pdf';
  }
  const textExtensions = [
    '.txt', '.md', '.markdown', '.csv', '.json', '.ts', '.tsx', '.js', '.jsx',
    '.py', '.html', '.css', '.scss', '.yaml', '.yml', '.xml', '.sql', '.sh', '.log', '.env',
  ];
  if (
    mimeType.startsWith('text/') ||
    mimeType === 'application/json' ||
    mimeType === 'application/xml' ||
    textExtensions.some((ext) => lowerName.endsWith(ext))
  ) {
    return 'text';
  }
  return null;
}

export function validateAttachmentInput(input: {
  name: string;
  mimeType: string;
  size: number;
}): { ok: true; kind: ChatAttachment['kind'] } | { ok: false; reason: string } {
  const MAX_BYTES = 6 * 1024 * 1024;
  if (input.size <= 0) {
    return { ok: false, reason: `"${input.name}" appears to be empty.` };
  }
  if (input.size > MAX_BYTES) {
    return { ok: false, reason: `"${input.name}" exceeds the 6 MB per-file limit.` };
  }
  const kind = classifyAttachmentMime(input.mimeType, input.name);
  if (!kind) {
    return {
      ok: false,
      reason: `"${input.name}" uses an unsupported format. Supported: PNG, JPG, WEBP, GIF, PDF, TXT, MD, CSV, JSON, and code files.`,
    };
  }
  return { ok: true, kind };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2 | 3; text: string }
  | { type: 'code'; language: string; code: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'paragraph'; text: string };

export function parseMarkdownBlocks(markdown: string): MarkdownBlock[] {
  const normalized = markdown.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Fenced code block
    const fenceMatch = line.match(/^```([a-zA-Z0-9_+-]*)\s*$/);
    if (fenceMatch) {
      const language = fenceMatch[1] || 'text';
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].match(/^```\s*$/)) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push({ type: 'code', language, code: codeLines.join('\n') });
      continue;
    }

    // Heading
    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      blocks.push({ type: 'heading', level, text: headingMatch[2].trim() });
      i++;
      continue;
    }

    // Blockquote
    if (line.trimStart().startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trimStart().startsWith('>')) {
        quoteLines.push(lines[i].trimStart().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // Markdown table
    if (
      line.includes('|') &&
      i + 1 < lines.length &&
      /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])
    ) {
      const splitRow = (row: string) =>
        row
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Unordered or ordered list
    const ulMatch = line.match(/^\s*[-*•]\s+(.+)$/);
    const olMatch = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (ulMatch || olMatch) {
      const ordered = Boolean(olMatch);
      const items: string[] = [];
      while (i < lines.length) {
        const current = lines[i];
        const m = ordered
          ? current.match(/^\s*\d+[.)]\s+(.+)$/)
          : current.match(/^\s*[-*•]\s+(.+)$/);
        if (!m) break;
        items.push(m[1].trim());
        i++;
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].match(/^```/) &&
      !lines[i].match(/^#{1,3}\s+/) &&
      !lines[i].trimStart().startsWith('>') &&
      !lines[i].match(/^\s*[-*•]\s+/) &&
      !lines[i].match(/^\s*\d+[.)]\s+/)
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return blocks;
}

export const EXPLORE_WORKFLOWS: ExploreWorkflow[] = [
  {
    id: 'wf-live-research',
    title: 'Verified Web Brief',
    category: 'research',
    summary: 'Cross-check recent developments, gather current data points, and return a cited executive memo.',
    promptTemplate:
      'Research the latest updates on [topic] using live web search. Summarize key changes, highlight dates and figures, and list verified source links.',
    recommendedTools: { webSearch: true, urlContext: true, fileAnalysis: false, codeTools: false },
    durationHint: 'Multi-step · ~15s',
    imagePath: '/src/assets/images/horizzaa_research_card_1796964763673.jpg',
  },
  {
    id: 'wf-editorial-polish',
    title: 'Editorial Rewrite & Tone Audit',
    category: 'writing',
    summary: 'Refine clarity, tighten structure, and adapt prose for stakeholders without losing your voice.',
    promptTemplate:
      'Edit the following draft for clarity, conciseness, and accurate claims. Return the revised text plus a short list of structural improvements made:\n\n[Paste draft here]',
    recommendedTools: { webSearch: false, urlContext: false, fileAnalysis: true, codeTools: false },
    durationHint: '2-step edit · ~10s',
    imagePath: '/src/assets/images/horizzaa_studio_card_1796964763103.jpg',
  },
  {
    id: 'wf-code-debug',
    title: 'Architecture & Bug Triage',
    category: 'coding',
    summary: 'Diagnose failing logic, inspect edge cases, and generate clean TypeScript fixes with test cases.',
    promptTemplate:
      'Review this code or error trace, identify root causes before proposing changes, and provide a tested fix with edge-case notes:\n\n```ts\n// Paste code here\n```',
    recommendedTools: { webSearch: false, urlContext: false, fileAnalysis: true, codeTools: true },
    durationHint: 'Diagnostic · ~12s',
  },
  {
    id: 'wf-file-synthesis',
    title: 'Document & Dataset Breakdown',
    category: 'files',
    summary: 'Upload PDFs, CSVs, logs, or screenshots to extract key facts, anomalies, and next actions.',
    promptTemplate:
      'Analyze the attached file(s). Extract key metrics or findings, flag any gaps or contradictions, and organize next steps in a clear table.',
    recommendedTools: { webSearch: false, urlContext: false, fileAnalysis: true, codeTools: true },
    durationHint: 'File review · ~12s',
  },
  {
    id: 'wf-url-compare',
    title: 'Page & Spec Comparison',
    category: 'research',
    summary: 'Read specific URLs directly and compare pricing, specs, or documentation side by side.',
    promptTemplate:
      'Compare the key specifications, trade-offs, and limitations found at these URLs: [paste 1–3 https:// links]. Note anything that could not be verified directly.',
    recommendedTools: { webSearch: true, urlContext: true, fileAnalysis: false, codeTools: false },
    durationHint: 'URL + Search · ~15s',
  },
  {
    id: 'wf-action-draft',
    title: 'Guarded Outreach Draft',
    category: 'planning',
    summary: 'Draft an external email or announcement with Horizzaa’s explicit authorization gate before dispatch.',
    promptTemplate:
      'Draft an update email to [recipient] covering [project milestone], and request my authorization before sending anything externally.',
    recommendedTools: { webSearch: false, urlContext: false, fileAnalysis: false, codeTools: false },
    durationHint: 'Auth-gated · Safe draft',
  },
];
