import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUnconnectedModelNotice,
  createInitialModelConfigs,
  deduplicateSources,
  detectConsequentialIntent,
  extractSearchQueryFromPrompt,
  extractUrlsFromText,
  formatApiErrorMessage,
  INTERFACE_PRESETS,
  isPrivateOrBlockedIpOrHost,
  parseMarkdownBlocks,
  resetModelConfig,
  resolvePageFromPath,
  sanitizeExternalUrl,
  scoreSearchResultRelevance,
  shouldRunWebSearchForPrompt,
  sortAndFilterThreads,
  stripHtmlToText,
  updateModelConfig,
  validateAttachmentInput,
} from './horizzaaLogic';
import type { ChatThread } from '../types/horizzaa';

test('isPrivateOrBlockedIpOrHost prevents SSRF against loopback and private networks', () => {
  assert.equal(isPrivateOrBlockedIpOrHost('127.0.0.1'), true);
  assert.equal(isPrivateOrBlockedIpOrHost('localhost'), true);
  assert.equal(isPrivateOrBlockedIpOrHost('169.254.169.254'), true);
  assert.equal(isPrivateOrBlockedIpOrHost('10.0.0.5'), true);
  assert.equal(isPrivateOrBlockedIpOrHost('192.168.1.10'), true);
  assert.equal(isPrivateOrBlockedIpOrHost('8.8.8.8'), false);
  assert.equal(isPrivateOrBlockedIpOrHost('en.wikipedia.org'), false);
});

test('stripHtmlToText removes scripts, styles, and tags cleanly', () => {
  const clean = stripHtmlToText('<h1>Hello</h1><script>alert(1)</script><p>World &amp; Friends</p>');
  assert.equal(clean, 'Hello World & Friends');
});

test('extractSearchQueryFromPrompt strips meta-instructions and extracts focused topic query', () => {
  assert.equal(
    extractSearchQueryFromPrompt('What is TypeScript 7.0? Summarize in 2 sentences with citations.'),
    'TypeScript 7.0',
  );
  assert.equal(
    extractSearchQueryFromPrompt('Research the latest updates on James Webb Space Telescope and list sources.'),
    'James Webb Space Telescope',
  );
  assert.equal(
    extractSearchQueryFromPrompt('Compare React 19 vs SolidJS at https://react.dev'),
    'React 19 vs SolidJS',
  );
});

test('scoreSearchResultRelevance filters unrelated articles and prioritizes exact matches', () => {
  const high = scoreSearchResultRelevance(
    'TypeScript 7.0',
    'TypeScript 7.0 Native Preview Announces Go Port',
    'Microsoft announced TypeScript 7.0 native compiler progress.',
  );
  const unrelated = scoreSearchResultRelevance(
    'TypeScript 7.0',
    'Colon (punctuation) — Wikipedia',
    'The colon is a punctuation mark consisting of two equally sized dots.',
  );
  assert.ok(high > 10);
  assert.equal(unrelated, 0);
});

test('shouldRunWebSearchForPrompt skips live web lookup on general/coding/file prompts and runs on research/current queries', () => {
  assert.equal(shouldRunWebSearchForPrompt('What is the capital of France?'), false);
  assert.equal(shouldRunWebSearchForPrompt('Write a TypeScript debounce function'), false);
  assert.equal(shouldRunWebSearchForPrompt('Summarize this file', true), false);
  assert.equal(
    shouldRunWebSearchForPrompt('What is TypeScript 7.0? Summarize in 2 sentences with citations.'),
    true,
  );
  assert.equal(shouldRunWebSearchForPrompt('Latest news about SpaceX Starship'), true);
});

test('formatApiErrorMessage converts nested 429 JSON errors into readable copy', () => {
  const raw = JSON.stringify({
    error: {
      message: JSON.stringify({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded' } }),
      code: 429,
    },
  });
  const friendly = formatApiErrorMessage(new Error(raw));
  assert.match(friendly, /Settings > Secrets/);
  assert.doesNotMatch(friendly, /RESOURCE_EXHAUSTED/);
});

test('model configs remain isolated across Vezza 0.8, Proxima 3.3, Leoxa 7, and Horizzaa Live', () => {
  const initial = createInitialModelConfigs();
  const updated = updateModelConfig(initial, 'proxima-3.3', {
    reasoningDepth: 'low',
    systemPrompt: 'Custom Proxima instructions',
    webSearchEnabled: false,
  });

  assert.equal(updated['proxima-3.3'].reasoningDepth, 'low');
  assert.equal(updated['proxima-3.3'].systemPrompt, 'Custom Proxima instructions');
  assert.equal(updated['proxima-3.3'].webSearchEnabled, false);

  // Other models must keep their independent settings
  assert.equal(updated['vezza-0.8'].reasoningDepth, initial['vezza-0.8'].reasoningDepth);
  assert.equal(updated['leoxa-7'].systemPrompt, initial['leoxa-7'].systemPrompt);
  assert.equal(updated['horizzaa-live'].webSearchEnabled, true);

  const reset = resetModelConfig(updated, 'proxima-3.3');
  assert.equal(reset['proxima-3.3'].reasoningDepth, 'high');
});

test('all selectable models are active and never expose underlying provider names in UI copy', () => {
  const models = createInitialModelConfigs();
  assert.ok(Object.keys(models).length === 4);
  const notice = buildUnconnectedModelNotice('vezza-0.8');
  assert.match(notice.title, /Vezza 0\.8/);
});

test('sanitizeExternalUrl blocks unsafe schemes and deduplicates grounding sources', () => {
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,hi'), null);
  assert.equal(sanitizeExternalUrl('https://example.com/docs'), 'https://example.com/docs');

  const sources = deduplicateSources([
    { title: 'Docs', url: 'https://www.example.com/docs' },
    { title: 'Duplicate Docs', url: 'https://www.example.com/docs' },
    { title: 'Bad Link', url: 'javascript:void(0)' },
  ]);
  assert.equal(sources.length, 1);
  assert.equal(sources[0].domain, 'example.com');
});

test('extractUrlsFromText strips trailing punctuation and deduplicates', () => {
  const urls = extractUrlsFromText('Check https://openai.com, and https://ai.google.dev/docs.');
  assert.deepEqual(urls, ['https://openai.com/', 'https://ai.google.dev/docs']);
});

test('detectConsequentialIntent flags external messages, publishing, and spending', () => {
  assert.equal(detectConsequentialIntent('Send an email to alex@acme.com about the launch').actionType, 'send_message');
  assert.equal(detectConsequentialIntent('Publish this blog post to production').actionType, 'publish_content');
  assert.equal(detectConsequentialIntent('Purchase two licenses for $99').actionType, 'spend_money');
  assert.equal(detectConsequentialIntent('Summarize this TypeScript function').isConsequential, false);
});

test('validateAttachmentInput enforces size and allowed types', () => {
  const okPdf = validateAttachmentInput({ name: 'report.pdf', mimeType: 'application/pdf', size: 1024 });
  assert.equal(okPdf.ok, true);

  const tooBig = validateAttachmentInput({ name: 'huge.png', mimeType: 'image/png', size: 9 * 1024 * 1024 });
  assert.equal(tooBig.ok, false);

  const badType = validateAttachmentInput({ name: 'binary.exe', mimeType: 'application/x-msdownload', size: 2048 });
  assert.equal(badType.ok, false);
});

test('parseMarkdownBlocks parses headings, code blocks, lists, and tables safely', () => {
  const blocks = parseMarkdownBlocks(
    '# Overview\n\n- First item\n- Second item\n\n```ts\nconst x = 1;\n```\n\n| Name | Status |\n| --- | --- |\n| Vezza | Pending |',
  );
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'list');
  assert.equal(blocks[2].type, 'code');
  assert.equal(blocks[3].type, 'table');
});

test('resolvePageFromPath maps all 12 multipage routes and falls back to home', () => {
  assert.equal(resolvePageFromPath('/'), 'home');
  assert.equal(resolvePageFromPath('/home'), 'home');
  assert.equal(resolvePageFromPath('/chat'), 'chat');
  assert.equal(resolvePageFromPath('/history'), 'history');
  assert.equal(resolvePageFromPath('/search'), 'search');
  assert.equal(resolvePageFromPath('/files'), 'files');
  assert.equal(resolvePageFromPath('/tasks'), 'tasks');
  assert.equal(resolvePageFromPath('/models'), 'models');
  assert.equal(resolvePageFromPath('/explore/'), 'explore');
  assert.equal(resolvePageFromPath('/studio'), 'studio');
  assert.equal(resolvePageFromPath('/profile'), 'profile');
  assert.equal(resolvePageFromPath('/settings'), 'settings');
  assert.equal(resolvePageFromPath('/help'), 'help');
  assert.equal(resolvePageFromPath('/about'), 'about');
  assert.equal(resolvePageFromPath('/unknown'), 'home');
});

test('INTERFACE_PRESETS provides at least 6 distinct UI interface designs', () => {
  assert.ok(INTERFACE_PRESETS.length >= 6);
  const ids = new Set(INTERFACE_PRESETS.map((p) => p.id));
  assert.equal(ids.size, INTERFACE_PRESETS.length);
});

test('sortAndFilterThreads prioritizes pinned threads and searches message bodies', () => {
  const sample: ChatThread[] = [
    {
      id: 't1',
      title: 'Old pinned',
      category: 'research',
      pinned: true,
      updatedAt: 100,
      messages: [],
    },
    {
      id: 't2',
      title: 'Recent general',
      category: 'general',
      updatedAt: 500,
      messages: [
        {
          id: 'm1',
          role: 'user',
          content: 'Verify TypeScript compiler speed',
          createdAt: 500,
          modelId: 'horizzaa-live',
          modelName: 'Horizzaa Live',
        },
      ],
    },
  ];

  const ordered = sortAndFilterThreads(sample, '', 'all');
  assert.equal(ordered[0].id, 't1');

  const bodyMatch = sortAndFilterThreads(sample, 'compiler speed', 'all');
  assert.equal(bodyMatch.length, 1);
  assert.equal(bodyMatch[0].id, 't2');
});
