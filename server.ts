import 'dotenv/config';
import dns from 'node:dns/promises';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type, type FunctionDeclaration } from '@google/genai';
import {
  deduplicateSources,
  detectConsequentialIntent,
  extractDomain,
  extractSearchQueryFromPrompt,
  extractUrlsFromText,
  formatApiErrorMessage,
  getModelDefinition,
  isPrivateOrBlockedIpOrHost,
  MODELS,
  sanitizeExternalUrl,
  scoreSearchResultRelevance,
  shouldRunWebSearchForPrompt,
  stripHtmlToText,
} from './src/lib/horizzaaLogic.ts';
import type { ChatAttachment, ModelConfig, ModelId, WebSearchResult } from './src/types/horizzaa.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;

function createAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function performLiveWebSearch(query: string): Promise<WebSearchResult[]> {
  const q = query.trim().slice(0, 220);
  if (!q) return [];

  const results: WebSearchResult[] = [];
  const seenUrls = new Set<string>();

  const pushResult = (item: Omit<WebSearchResult, 'id' | 'domain'>) => {
    const safeUrl = sanitizeExternalUrl(item.url);
    if (!safeUrl || seenUrls.has(safeUrl)) return;
    seenUrls.add(safeUrl);
    results.push({
      ...item,
      id: `sr_${results.length + 1}_${Date.now()}`,
      url: safeUrl,
      domain: extractDomain(safeUrl),
    });
  };

  const [newsRes, wikiRes, ddgRes, hnRes] = await Promise.allSettled([
    // 1. Google News English RSS (real-time news & current events)
    fetchWithTimeout(
      `https://news.google.com/rss/search?q=${encodeURIComponent(q)}&hl=en-US&gl=US&ceid=US:en`,
      { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; HorizzaaSearch/1.0)' } },
      2200,
    ).then(async (r) => (r.ok ? r.text() : '')),
    // 2. Wikipedia Search API
    fetchWithTimeout(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&format=json&utf8=1&srlimit=4&srprop=snippet`,
      { headers: { 'User-Agent': 'HorizzaaSearch/1.0' } },
      2200,
    ).then(async (r) => (r.ok ? r.json() : null)),
    // 3. DuckDuckGo Instant Answer API
    fetchWithTimeout(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(q)}&format=json&no_html=1&skip_disambig=1`,
      { headers: { 'User-Agent': 'HorizzaaSearch/1.0' } },
      2200,
    ).then(async (r) => (r.ok ? r.json() : null)),
    // 4. Hacker News Algolia Search (engineering, software, startups, AI)
    fetchWithTimeout(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&hitsPerPage=4`,
      { headers: { 'User-Agent': 'HorizzaaSearch/1.0' } },
      2200,
    ).then(async (r) => (r.ok ? r.json() : null)),
  ]);

  if (ddgRes.status === 'fulfilled' && ddgRes.value) {
    const ddg = ddgRes.value as {
      Heading?: string;
      AbstractText?: string;
      AbstractURL?: string;
      RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
    };
    if (ddg.AbstractURL && ddg.AbstractText) {
      pushResult({
        title: ddg.Heading || q,
        url: ddg.AbstractURL,
        snippet: ddg.AbstractText,
        sourceEngine: 'Web',
      });
    }
    if (Array.isArray(ddg.RelatedTopics)) {
      for (const topic of ddg.RelatedTopics.slice(0, 3)) {
        if (topic.FirstURL && topic.Text) {
          pushResult({
            title: topic.Text.split(' - ')[0].slice(0, 90),
            url: topic.FirstURL,
            snippet: topic.Text,
            sourceEngine: 'Web',
          });
        }
      }
    }
  }

  if (wikiRes.status === 'fulfilled' && wikiRes.value?.query?.search) {
    const wikiItems = wikiRes.value.query.search as Array<{
      title?: string;
      snippet?: string;
      timestamp?: string;
    }>;
    for (const item of wikiItems.slice(0, 3)) {
      if (!item.title) continue;
      pushResult({
        title: `${item.title} — Wikipedia`,
        url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
        snippet: stripHtmlToText(item.snippet || ''),
        sourceEngine: 'Wikipedia',
        publishedAt: item.timestamp ? item.timestamp.slice(0, 10) : undefined,
      });
    }
  }

  if (newsRes.status === 'fulfilled' && newsRes.value) {
    const xml = newsRes.value;
    const itemMatches = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 5);
    for (const match of itemMatches) {
      const block = match[1];
      const title = stripHtmlToText(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '');
      const link = (block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '').trim();
      const pubDate = (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '').trim();
      const sourceName = stripHtmlToText(block.match(/<source[^>]*>([\s\S]*?)<\/source>/)?.[1] || '');
      const desc = stripHtmlToText(block.match(/<description>([\s\S]*?)<\/description>/)?.[1] || '');
      if (title && link) {
        pushResult({
          title,
          url: link,
          snippet: desc || (sourceName ? `Reported by ${sourceName}` : title),
          sourceEngine: 'News',
          publishedAt: pubDate ? pubDate.slice(0, 16) : undefined,
        });
      }
    }
  }

  if (hnRes.status === 'fulfilled' && Array.isArray(hnRes.value?.hits)) {
    for (const hit of hnRes.value.hits.slice(0, 3)) {
      const url = hit.url || (hit.objectID ? `https://news.ycombinator.com/item?id=${hit.objectID}` : '');
      if (hit.title && url) {
        pushResult({
          title: String(hit.title),
          url: String(url),
          snippet: `Hacker News discussion (${Number(hit.points || 0)} points · ${Number(hit.num_comments || 0)} comments)`,
          sourceEngine: 'Tech',
          publishedAt: typeof hit.created_at === 'string' ? hit.created_at.slice(0, 10) : undefined,
        });
      }
    }
  }

  const scored = results
    .map((item) => ({
      item,
      score: scoreSearchResultRelevance(q, item.title, item.snippet),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);

  return scored.slice(0, 10);
}

async function fetchSafeWebPage(rawUrl: string): Promise<{
  url: string;
  title: string;
  text: string;
} | null> {
  const safeUrl = sanitizeExternalUrl(rawUrl);
  if (!safeUrl) return null;

  const parsed = new URL(safeUrl);
  if (isPrivateOrBlockedIpOrHost(parsed.hostname)) {
    return null;
  }

  try {
    const resolved = await dns.lookup(parsed.hostname, { all: true });
    if (resolved.length === 0 || resolved.some((entry) => isPrivateOrBlockedIpOrHost(entry.address))) {
      return null;
    }

    const res = await fetchWithTimeout(
      safeUrl,
      {
        redirect: 'manual',
        headers: {
          'User-Agent': 'HorizzaaReader/1.0',
          Accept: 'text/html,application/xhtml+xml,text/plain,application/json',
        },
      },
      6000,
    );

    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (
      !contentType.includes('text/') &&
      !contentType.includes('json') &&
      !contentType.includes('xml')
    ) {
      return null;
    }

    const rawText = (await res.text()).slice(0, 120000);
    const titleMatch = rawText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? stripHtmlToText(titleMatch[1]).slice(0, 140) : parsed.hostname;
    const cleanText = contentType.includes('html')
      ? stripHtmlToText(rawText).slice(0, 14000)
      : rawText.slice(0, 14000);

    return {
      url: safeUrl,
      title,
      text: cleanText,
    };
  } catch {
    return null;
  }
}

const proposeExternalActionDeclaration: FunctionDeclaration = {
  name: 'propose_external_action',
  description:
    'Propose an external or consequential action (sending an email/message, publishing content, spending money, or modifying external systems) so the user can explicitly authorize or decline it first. NEVER claim the action has already been executed.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      actionType: {
        type: Type.STRING,
        description: 'One of: send_message, publish_content, spend_money, external_change',
      },
      title: {
        type: Type.STRING,
        description: 'Short clear title of the proposed action',
      },
      summary: {
        type: Type.STRING,
        description: 'Plain-language explanation of what will happen if authorized',
      },
      target: {
        type: Type.STRING,
        description: 'Recipient, destination platform, or system target',
      },
      estimatedImpact: {
        type: Type.STRING,
        description: 'Cost, visibility, or reversibility impact (e.g. "Public post", "$49 one-time", "Sends 1 email")',
      },
      draftContent: {
        type: Type.STRING,
        description: 'The exact draft message, post, or payload prepared for review',
      },
    },
    required: ['actionType', 'title', 'summary', 'target', 'estimatedImpact', 'draftContent'],
  },
};

const createTaskPlanDeclaration: FunctionDeclaration = {
  name: 'create_task_plan',
  description:
    'Break a complex or multi-step user request into 3 to 5 clear sequential milestones so the workspace can show progress.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      steps: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            detail: { type: Type.STRING },
          },
          required: ['title'],
        },
      },
    },
    required: ['steps'],
  },
};

const GEMINI_MODEL_CANDIDATES = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'] as const;

function getBackendCandidatesForModel(
  modelId: ModelId,
  options: { needsToolsOrBinary: boolean; reasoningDepth: ModelConfig['reasoningDepth'] },
): readonly string[] {
  if (modelId === 'vezza-0.8') {
    return options.needsToolsOrBinary
      ? ['gemini-3.5-flash-lite', 'gemini-3.7-flash']
      : ['gemma-4-26b-a4b-it', 'gemini-3.5-flash-lite'];
  }
  if (modelId === 'proxima-3.3') {
    return options.reasoningDepth === 'low'
      ? ['gemini-3.5-flash-lite', 'gemini-3.7-flash']
      : ['gemini-3.7-flash', 'gemini-3.5-flash-lite'];
  }
  if (modelId === 'leoxa-7') {
    return ['gemini-3.5-flash-lite', 'gemini-3.7-flash', 'gemini-4-hydrogen'];
  }
  return ['gemini-3.5-flash-lite', 'gemini-3.7-flash'];
}

function isGemmaModel(modelName: string): boolean {
  return modelName.startsWith('gemma-');
}

function mapThinkingLevel(
  depth: ModelConfig['reasoningDepth'],
  modelName: string = GEMINI_MODEL_CANDIDATES[0],
): ThinkingLevel | undefined {
  if (isGemmaModel(modelName)) {
    return undefined;
  }
  if (modelName === 'gemini-3.5-flash-lite') {
    return depth === 'high' ? ThinkingLevel.LOW : ThinkingLevel.MINIMAL;
  }
  if (modelName === 'gemini-3.7-flash') {
    return depth === 'high' ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW;
  }
  if (depth === 'low') return ThinkingLevel.LOW;
  if (depth === 'high') return ThinkingLevel.HIGH;
  return ThinkingLevel.MEDIUM;
}

function isTransientModelError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err || '');
  return (
    raw.includes('429') ||
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('503') ||
    raw.includes('UNAVAILABLE') ||
    raw.includes('high demand') ||
    raw.includes('overloaded') ||
    raw.includes('ECONNRESET') ||
    raw.includes('ETIMEDOUT') ||
    raw.includes('400')
  );
}

async function generateContentWithFallback(
  ai: GoogleGenAI,
  depth: ModelConfig['reasoningDepth'],
  paramsForModel: (model: string, thinkingLevel: ThinkingLevel | undefined) => Parameters<GoogleGenAI['models']['generateContent']>[0],
  candidates: readonly string[] = GEMINI_MODEL_CANDIDATES,
) {
  let lastError: unknown;
  for (const model of candidates) {
    try {
      return await ai.models.generateContent(paramsForModel(model, mapThinkingLevel(depth, model)));
    } catch (err) {
      lastError = err;
      if (!isTransientModelError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

async function openStreamWithFallback(
  ai: GoogleGenAI,
  depth: ModelConfig['reasoningDepth'],
  paramsForModel: (model: string, thinkingLevel: ThinkingLevel | undefined) => Parameters<GoogleGenAI['models']['generateContentStream']>[0],
  candidates: readonly string[] = GEMINI_MODEL_CANDIDATES,
) {
  let lastError: unknown;
  for (const model of candidates) {
    try {
      const stream = await ai.models.generateContentStream(
        paramsForModel(model, mapThinkingLevel(depth, model)),
      );
      return { model, stream };
    } catch (err) {
      lastError = err;
      if (!isTransientModelError(err)) {
        throw err;
      }
    }
  }
  throw lastError;
}

function buildSystemInstruction(
  modelName: string,
  modelConfig: ModelConfig,
  tools: { webSearch: boolean; urlContext: boolean; fileAnalysis: boolean; codeTools: boolean },
): string {
  const styleInstructions: Record<ModelConfig['style'], string> = {
    concise: 'Keep answers tight, scannable, and free of filler.',
    balanced: 'Be friendly, clear, structured, and appropriately thorough.',
    analytical: 'Reason systematically, surface assumptions, and compare evidence carefully.',
    editorial: 'Write with polished cadence, strong structure, and precision.',
  };

  const lengthInstructions: Record<ModelConfig['maxResponseLength'], string> = {
    concise: 'Aim for brief, high-signal responses unless detailed code or data is requested.',
    standard: 'Use a balanced response length tailored to the complexity of the task.',
    detailed: 'Provide thorough explanations, edge cases, and structured sections when helpful.',
  };

  const lines = [
    `You are ${modelName}, an active AI model inside the Horizzaa workspace. Today's date is ${new Date().toISOString().slice(0, 10)}.`,
    'Core principles:',
    '- Answer directly and helpfully as ' + modelName + '. Never refer to yourself by any external model brand name.',
    '- Be strictly honest about what you know, what was verified from the live search results or fetched URLs provided in context, and what limitations or uncertainties remain.',
    '- When live web search snippets are attached to the prompt, synthesize from them accurately and reference their source domains/titles—never invent URLs.',
    '- Ask brief clarifying questions ONLY when ambiguity would cause wasted work or wrong assumptions.',
    '- Respect user privacy and safety: NEVER claim to have sent messages, emails, published posts, spent money, or changed external systems. Whenever the user asks to perform an external or consequential action, call `propose_external_action` first so the UI requests explicit authorization.',
    '- For multi-step workflows, you may call `create_task_plan` to organize milestones clearly.',
    `Communication style: ${styleInstructions[modelConfig.style]}`,
    `Response scope: ${lengthInstructions[modelConfig.maxResponseLength]}`,
    `Active workspace tools: Web Search=${tools.webSearch ? 'enabled' : 'disabled'}, URL Reader=${tools.urlContext ? 'enabled' : 'disabled'}, File Analysis=${tools.fileAnalysis ? 'enabled' : 'disabled'}, Code Help=${tools.codeTools ? 'enabled' : 'disabled'}.`,
  ];

  if (modelConfig.systemPrompt.trim()) {
    lines.push(`User's custom instructions for this model:\n${modelConfig.systemPrompt.trim()}`);
  }

  return lines.join('\n');
}

function writeSse(res: express.Response, event: string, payload: unknown) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      connectedModels: ['horizzaa-live', 'vezza-0.8', 'proxima-3.3', 'leoxa-7'],
      unconnectedModels: [],
      liveSearchReady: true,
    });
  });

  app.post('/api/search', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const includeSummary = req.body?.includeSummary !== false;

    if (!query) {
      res.status(400).json({ error: 'Enter a search query.' });
      return;
    }

    try {
      const results = await performLiveWebSearch(query);
      const sources = deduplicateSources(results.map((r) => ({ title: r.title, url: r.url })));

      let summary = '';
      if (includeSummary && results.length > 0) {
        const ai = createAiClient();
        if (ai) {
          const contextLines = results
            .slice(0, 8)
            .map(
              (r, i) =>
                `[${i + 1}] ${r.title} (${r.domain}${r.publishedAt ? `, ${r.publishedAt}` : ''})\nURL: ${r.url}\nSnippet: ${r.snippet}`,
            )
            .join('\n\n');

          const aiRes = await generateContentWithFallback(ai, 'low', (model, thinkingLevel) => ({
            model,
            contents: `Query: ${query}\n\nLive Web Results:\n${contextLines}\n\nProvide a concise, well-structured, accurate brief answering the query using ONLY the retrieved results above, noting dates and any gaps transparently.`,
            config: {
              systemInstruction:
                'You are Horizzaa Web Search Synthesizer. Cite facts accurately from the supplied search results without inventing URLs.',
              thinkingConfig: { thinkingLevel },
            },
          }));
          summary = aiRes.text ?? '';
        }
      }

      res.json({ query, results, sources, summary });
    } catch (error) {
      res.status(500).json({ error: formatApiErrorMessage(error) });
    }
  });

  app.post('/api/url/read', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const page = await fetchSafeWebPage(rawUrl);
    if (!page) {
      res.status(400).json({
        error: 'Could not read that URL. Ensure it is a valid public http/https webpage.',
      });
      return;
    }
    res.json(page);
  });

  app.post('/api/files/analyze', async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
      return;
    }

    const attachment = req.body?.attachment as ChatAttachment | undefined;
    const prompt =
      typeof req.body?.prompt === 'string' && req.body.prompt.trim()
        ? req.body.prompt.trim()
        : 'Analyze this file thoroughly: summarize key findings, metrics, structure, and potential issues.';

    if (!attachment || !attachment.name) {
      res.status(400).json({ error: 'Attach a valid file before analyzing.' });
      return;
    }

    try {
      const parts: Array<Record<string, unknown>> = [];
      if (attachment.kind === 'text' && attachment.textContent) {
        parts.push({
          text: `File: ${attachment.name} (${attachment.mimeType})\n\`\`\`\n${attachment.textContent.slice(0, 60000)}\n\`\`\``,
        });
      } else if ((attachment.kind === 'image' || attachment.kind === 'pdf') && attachment.base64Data) {
        parts.push({
          inlineData: {
            mimeType: attachment.mimeType,
            data: attachment.base64Data,
          },
        });
      } else {
        res.status(400).json({ error: 'File content is empty or unsupported.' });
        return;
      }

      parts.push({ text: prompt });

      const response = await generateContentWithFallback(ai, 'medium', (model, thinkingLevel) => ({
        model,
        contents: { parts },
        config: {
          systemInstruction:
            'You are Horizzaa File Analyst. Inspect the supplied file carefully, cite concrete details found inside it, and clearly note anything unreadable or missing.',
          thinkingConfig: { thinkingLevel },
        },
      }));

      res.json({ result: response.text ?? '' });
    } catch (error) {
      res.status(500).json({ error: formatApiErrorMessage(error) });
    }
  });

  app.post('/api/tasks/plan', async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
      return;
    }

    const goal = typeof req.body?.goal === 'string' ? req.body.goal.trim() : '';
    if (!goal) {
      res.status(400).json({ error: 'Enter a task or project goal to break down.' });
      return;
    }

    try {
      const response = await generateContentWithFallback(ai, 'low', (model, thinkingLevel) => ({
        model,
        contents: `Break this goal into 4 to 6 concrete, sequential, realistic steps:\n${goal}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                detail: { type: Type.STRING },
              },
              required: ['title', 'detail'],
            },
          },
          thinkingConfig: { thinkingLevel },
        },
      }));

      const parsed = JSON.parse((response.text ?? '[]').trim());
      res.json({ steps: Array.isArray(parsed) ? parsed : [] });
    } catch (error) {
      res.status(500).json({ error: formatApiErrorMessage(error) });
    }
  });

  app.post('/api/chat', async (req, res) => {
    const body = req.body ?? {};
    const modelId = (body.modelId as ModelId) || 'horizzaa-live';
    const modelDef = getModelDefinition(modelId);

    if (!modelDef || !(modelId in MODELS)) {
      res.status(400).json({ error: 'Unknown model selection.' });
      return;
    }

    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Model API key is not configured. Check Settings > Secrets.',
      });
      return;
    }

    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    const attachments: ChatAttachment[] = Array.isArray(body.attachments) ? body.attachments.slice(0, 5) : [];
    const modelConfig: ModelConfig = {
      ...modelDef.defaultConfig,
      ...(body.modelConfig && typeof body.modelConfig === 'object' ? body.modelConfig : {}),
    };

    const requestedTools = {
      webSearch: Boolean(body.tools?.webSearch ?? modelConfig.webSearchEnabled),
      urlContext: Boolean(body.tools?.urlContext ?? modelConfig.urlContextEnabled),
      fileAnalysis: Boolean(body.tools?.fileAnalysis ?? modelConfig.fileAnalysisEnabled),
      codeTools: Boolean(body.tools?.codeTools ?? modelConfig.codeToolsEnabled),
    };

    if (rawMessages.length === 0) {
      res.status(400).json({ error: 'Please enter a message before sending.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    try {
      const lastMessage = rawMessages[rawMessages.length - 1];
      const latestUserText = typeof lastMessage?.content === 'string' ? lastMessage.content : '';
      const detectedUrls = extractUrlsFromText(latestUserText);
      const consequential = detectConsequentialIntent(latestUserText);

      const collectedSources: { title?: string; url?: string }[] = [];
      let webContextBlock = '';
      let urlContextBlock = '';

      const searchQuery = extractSearchQueryFromPrompt(latestUserText);
      const needsWebSearch =
        requestedTools.webSearch &&
        Boolean(searchQuery) &&
        shouldRunWebSearchForPrompt(latestUserText, attachments.length > 0);

      if (needsWebSearch) {
        writeSse(res, 'progress', {
          step: 'searching',
          label: `Searching live web for "${searchQuery}"`,
          timestamp: Date.now(),
        });

        const searchHits = await performLiveWebSearch(searchQuery);
        if (searchHits.length > 0) {
          for (const hit of searchHits) {
            collectedSources.push({ title: hit.title, url: hit.url });
          }
          webContextBlock = [
            `Live web search results retrieved for "${searchQuery}":`,
            ...searchHits.slice(0, 6).map(
              (h, idx) =>
                `[${idx + 1}] ${h.title} (${h.domain}${h.publishedAt ? `, ${h.publishedAt}` : ''})\nURL: ${h.url}\nSnippet: ${h.snippet}`,
            ),
          ].join('\n\n');
        }
      }

      if (requestedTools.urlContext && detectedUrls.length > 0) {
        writeSse(res, 'progress', {
          step: 'reading_urls',
          label: `Reading ${detectedUrls.length} linked page${detectedUrls.length > 1 ? 's' : ''}`,
          timestamp: Date.now(),
        });

        const pages = await Promise.all(detectedUrls.slice(0, 3).map((u) => fetchSafeWebPage(u)));
        const validPages = pages.filter((p): p is NonNullable<typeof p> => p !== null);
        if (validPages.length > 0) {
          for (const p of validPages) {
            collectedSources.push({ title: p.title, url: p.url });
          }
          urlContextBlock = validPages
            .map((p) => `Fetched page (${p.title} - ${p.url}):\n${p.text.slice(0, 6000)}`)
            .join('\n\n---\n\n');
        }
      }

      if (attachments.length > 0) {
        writeSse(res, 'progress', {
          step: 'analyzing_files',
          label: `Analyzing ${attachments.length} attached file${attachments.length > 1 ? 's' : ''}`,
          timestamp: Date.now(),
        });
      }

      const slicedHistory = rawMessages.slice(-12);
      const contents = slicedHistory.map((msg: { role?: string; content?: string }, index: number) => {
        const role = msg.role === 'assistant' ? 'model' : 'user';
        const parts: Array<Record<string, unknown>> = [];
        const text = typeof msg.content === 'string' ? msg.content : '';
        const isLastUser = index === slicedHistory.length - 1 && role === 'user';

        if (isLastUser && attachments.length > 0) {
          for (const file of attachments) {
            if (file.kind === 'text' && file.textContent) {
              parts.push({
                text: `Attached file (${file.name}, ${file.mimeType}):\n\`\`\`\n${file.textContent.slice(0, 60000)}\n\`\`\``,
              });
            } else if ((file.kind === 'image' || file.kind === 'pdf') && file.base64Data) {
              parts.push({
                inlineData: {
                  mimeType: file.mimeType,
                  data: file.base64Data,
                },
              });
            }
          }
        }

        if (isLastUser && (webContextBlock || urlContextBlock)) {
          const contextParts = [webContextBlock, urlContextBlock].filter(Boolean).join('\n\n');
          parts.push({ text: `${contextParts}\n\nUser message:\n${text}` });
        } else if (text) {
          parts.push({ text });
        }

        return { role, parts };
      });

      const wantsTaskPlan =
        /\b(step[\s-]by[\s-]step|plan|roadmap|phases|workflow|milestones|checklist|break\s*down|multi[\s-]step)\b/i.test(
          latestUserText,
        );
      const functionDeclarations: FunctionDeclaration[] = [];
      if (wantsTaskPlan) {
        functionDeclarations.push(createTaskPlanDeclaration);
      }
      if (consequential.isConsequential && modelConfig.requireExternalAuth) {
        functionDeclarations.push(proposeExternalActionDeclaration);
      }

      const hasBinaryAttachment = attachments.some((a) => a.kind === 'image' || a.kind === 'pdf');
      const needsToolsOrBinary = functionDeclarations.length > 0 || hasBinaryAttachment;
      const modelCandidates = getBackendCandidatesForModel(modelId, {
        needsToolsOrBinary,
        reasoningDepth: modelConfig.reasoningDepth,
      });

      const systemInstruction = buildSystemInstruction(modelDef.name, modelConfig, requestedTools);
      const { model: activeBackendModel, stream } = await openStreamWithFallback(
        ai,
        modelConfig.reasoningDepth,
        (model, thinkingLevel) => ({
          model,
          contents,
          config: {
            systemInstruction,
            ...(thinkingLevel !== undefined ? { thinkingConfig: { thinkingLevel } } : {}),
            ...(functionDeclarations.length > 0 && !isGemmaModel(model)
              ? { tools: [{ functionDeclarations }] }
              : {}),
          },
        }),
        modelCandidates,
      );

      let accumulatedText = '';
      const pendingToolCalls: Array<{ id?: string; name?: string; args?: Record<string, unknown> }> = [];
      let capturedModelContent: unknown = null;

      for await (const chunk of stream) {
        if (chunk.text) {
          accumulatedText += chunk.text;
          writeSse(res, 'delta', { text: chunk.text });
        }

        const candidate = chunk.candidates?.[0];
        if (candidate?.content) {
          capturedModelContent = candidate.content;
        }

        const parts = candidate?.content?.parts;
        if (Array.isArray(parts)) {
          for (const part of parts) {
            if (part.functionCall?.name) {
              pendingToolCalls.push({
                id: part.functionCall.id,
                name: part.functionCall.name,
                args: (part.functionCall.args as Record<string, unknown>) ?? {},
              });
            }
          }
        }
      }

      if (pendingToolCalls.length > 0) {
        const functionResponses: Array<Record<string, unknown>> = [];

        for (const call of pendingToolCalls) {
          if (call.name === 'propose_external_action' && call.args) {
            const actionTypeRaw = String(call.args.actionType ?? 'external_change');
            const actionType = ['send_message', 'publish_content', 'spend_money', 'external_change'].includes(
              actionTypeRaw,
            )
              ? (actionTypeRaw as 'send_message' | 'publish_content' | 'spend_money' | 'external_change')
              : 'external_change';

            writeSse(res, 'authorization_request', {
              id: call.id || `auth_${Date.now()}`,
              actionType,
              title: String(call.args.title || 'External Action Authorization'),
              summary: String(call.args.summary || 'Review and authorize this action before continuing.'),
              target: String(call.args.target || 'External destination'),
              estimatedImpact: String(call.args.estimatedImpact || 'Requires explicit confirmation'),
              draftContent: String(call.args.draftContent || ''),
              decision: 'pending',
            });

            functionResponses.push({
              functionResponse: {
                id: call.id,
                name: call.name,
                response: {
                  status: 'awaiting_user_authorization',
                  note: 'An authorization approval card has been presented to the user. Summarize the prepared draft clearly and ask for their approval before anything happens externally.',
                },
              },
            });
          } else if (call.name === 'create_task_plan' && Array.isArray(call.args?.steps)) {
            const steps = (call.args.steps as Array<{ title?: string; detail?: string }>).map((s, idx) => ({
              id: `step_${idx + 1}`,
              title: String(s.title || `Step ${idx + 1}`),
              detail: s.detail ? String(s.detail) : undefined,
              status: idx === 0 ? 'completed' : idx === 1 ? 'active' : 'pending',
            }));
            writeSse(res, 'task_plan', { steps });

            functionResponses.push({
              functionResponse: {
                id: call.id,
                name: call.name,
                response: {
                  status: 'plan_displayed',
                  stepCount: steps.length,
                },
              },
            });
          }
        }

        if (functionResponses.length > 0 && capturedModelContent && !accumulatedText.trim()) {
          const followUpLevel = mapThinkingLevel(modelConfig.reasoningDepth, activeBackendModel);
          const followUpStream = await ai.models.generateContentStream({
            model: activeBackendModel,
            contents: [
              ...contents,
              capturedModelContent as Record<string, unknown>,
              { role: 'user', parts: functionResponses },
            ],
            config: {
              systemInstruction,
              ...(followUpLevel !== undefined ? { thinkingConfig: { thinkingLevel: followUpLevel } } : {}),
            },
          });

          for await (const chunk of followUpStream) {
            if (chunk.text) {
              accumulatedText += chunk.text;
              writeSse(res, 'delta', { text: chunk.text });
            }
          }
        }
      }

      if (!accumulatedText.trim()) {
        const directFallback = await generateContentWithFallback(
          ai,
          modelConfig.reasoningDepth,
          (model, thinkingLevel) => ({
            model,
            contents,
            config: {
              systemInstruction,
              ...(thinkingLevel !== undefined ? { thinkingConfig: { thinkingLevel } } : {}),
            },
          }),
          modelCandidates,
        );
        const fallbackText = (directFallback.text ?? '').trim();
        if (fallbackText) {
          accumulatedText = fallbackText;
          writeSse(res, 'delta', { text: fallbackText });
        }
      }

      const sources = deduplicateSources(collectedSources);
      if (sources.length > 0) {
        writeSse(res, 'sources', { sources, searchQueries: searchQuery ? [searchQuery] : [latestUserText] });
      }

      writeSse(res, 'done', { ok: true });
      res.end();
    } catch (error) {
      writeSse(res, 'error', { error: formatApiErrorMessage(error) });
      res.end();
    }
  });

  app.post('/api/studio/assist', async (req, res) => {
    const ai = createAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini API key is not configured in Settings > Secrets.',
      });
      return;
    }

    const { content, action, customInstruction } = req.body ?? {};
    if (typeof content !== 'string' || !content.trim()) {
      res.status(400).json({ error: 'Provide text or code in the Studio editor first.' });
      return;
    }

    const actionMap: Record<string, string> = {
      polish: 'Proofread and polish this text for clarity, flow, and precision while preserving the author voice.',
      concise: 'Rewrite this text to be ~35% shorter and sharper while preserving every factual point.',
      explain: 'Explain what this code or document does step by step, highlighting assumptions and edge cases.',
      refactor: 'Refactor this code for readability, safety, and maintainability. Explain key changes briefly.',
      tests: 'Write clean unit tests covering normal behavior and edge cases for this code.',
    };

    const taskInstruction =
      (typeof customInstruction === 'string' && customInstruction.trim()) ||
      actionMap[String(action)] ||
      actionMap.polish;

    try {
      const response = await generateContentWithFallback(ai, 'medium', (model, thinkingLevel) => ({
        model,
        contents: `${taskInstruction}\n\n---\n\n${content.slice(0, 50000)}`,
        config: {
          systemInstruction:
            'You are Horizzaa Studio Assistant. Provide crisp, directly usable output in Markdown. Do not invent facts or claim external files were modified.',
          thinkingConfig: { thinkingLevel },
        },
      }));

      res.json({
        result: response.text ?? '',
      });
    } catch (error) {
      res.status(500).json({
        error: formatApiErrorMessage(error),
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Horizzaa server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
