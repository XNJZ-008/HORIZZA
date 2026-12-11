import React, { useState } from 'react';
import { ArrowRight, ExternalLink, Globe, Link2, Loader2, Search } from 'lucide-react';
import type { GroundingSource, WebSearchResult } from '../types/horizzaa';
import { MarkdownRenderer } from './MarkdownRenderer';

interface SearchPageProps {
  onContinueInChat: (prompt: string) => void;
}

const QUICK_TOPICS = [
  'TypeScript 7 native Go compiler',
  'WebGPU browser support status',
  'James Webb Space Telescope discoveries',
  'Open-source local LLM benchmarks',
];

export function SearchPage({ onContinueInChat }: SearchPageProps) {
  const [query, setQuery] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [mode, setMode] = useState<'search' | 'url'>('search');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState('');
  const [results, setResults] = useState<WebSearchResult[]>([]);
  const [sources, setSources] = useState<GroundingSource[]>([]);
  const [pageExtract, setPageExtract] = useState<{ url: string; title: string; text: string } | null>(null);

  const runSearch = async (targetQuery?: string) => {
    const q = (targetQuery ?? query).trim();
    if (!q) return;
    if (targetQuery) setQuery(targetQuery);
    setMode('search');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, includeSummary: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Web search failed.');
      } else {
        setResults(data.results ?? []);
        setSources(data.sources ?? []);
        setSummary(data.summary ?? '');
      }
    } catch {
      setError('Unable to reach live web search service.');
    } finally {
      setLoading(false);
    }
  };

  const inspectUrl = async (targetUrl?: string) => {
    const u = (targetUrl ?? urlInput).trim();
    if (!u) return;
    if (targetUrl) setUrlInput(targetUrl);
    setMode('url');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/url/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: u }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not inspect URL.');
      } else {
        setPageExtract(data);
      }
    } catch {
      setError('Unable to reach URL reader endpoint.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--hz-text)]">
            Live Web Search & URL Reader
          </h1>
          <p className="text-sm text-[var(--hz-text-secondary)]">
            Query live news, encyclopedic references, and technical sources with direct verified citations.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl border border-[var(--hz-border)] bg-[var(--hz-surface)]">
          <button
            type="button"
            onClick={() => setMode('search')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              mode === 'search'
                ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)]'
                : 'text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
            }`}
          >
            <Globe className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Web Search</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('url')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              mode === 'url'
                ? 'bg-[var(--hz-accent)] text-[var(--hz-accent-fg)]'
                : 'text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)]'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Inspect URL</span>
          </button>
        </div>
      </div>

      {/* Search / URL Bar */}
      {mode === 'search' ? (
        <div className="space-y-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runSearch();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <div className="flex-1 flex items-center gap-2.5 px-4 py-3 rounded-2xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface)] focus-within:border-[var(--hz-accent)]">
              <Search className="w-4 h-4 text-[var(--hz-text-muted)] shrink-0" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search live web sources, recent releases, or factual questions..."
                aria-label="Live web search query"
                className="w-full bg-transparent text-sm text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>Search Web</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[var(--hz-text-muted)]">Try:</span>
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic}
                type="button"
                onClick={() => runSearch(topic)}
                className="px-2.5 py-1 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface)] text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)] hover:border-[var(--hz-accent)] transition-colors"
              >
                {topic}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            inspectUrl();
          }}
          className="flex flex-col sm:flex-row gap-2.5"
        >
          <div className="flex-1 flex items-center gap-2.5 px-4 py-3 rounded-2xl border border-[var(--hz-border-strong)] bg-[var(--hz-surface)] focus-within:border-[var(--hz-accent)]">
            <Link2 className="w-4 h-4 text-[var(--hz-text-muted)] shrink-0" aria-hidden="true" />
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://example.com/article"
              aria-label="Public webpage URL to inspect"
              className="w-full bg-transparent text-sm text-[var(--hz-text)] placeholder:text-[var(--hz-text-muted)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !urlInput.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>Read Webpage</span>
          </button>
        </form>
      )}

      {error && (
        <div className="p-4 rounded-xl border border-[var(--hz-danger)] bg-[var(--hz-surface)] text-xs text-[var(--hz-danger)]">
          {error}
        </div>
      )}

      {/* Search Results & Synthesis */}
      {mode === 'search' && (summary || results.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
                Retrieved Sources ({results.length})
              </h2>
              <button
                type="button"
                onClick={() =>
                  onContinueInChat(
                    `Continue researching "${query}". Here are the sources found so far:\n${sources
                      .slice(0, 5)
                      .map((s) => `- ${s.title}: ${s.url}`)
                      .join('\n')}`,
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] transition-colors"
              >
                <span>Open in Chat</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3">
              {results.map((item) => (
                <article
                  key={item.id}
                  className="p-4 rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--hz-text-muted)]">
                    <span>
                      {item.sourceEngine} · {item.domain}
                      {item.publishedAt ? ` · ${item.publishedAt}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => inspectUrl(item.url)}
                      className="text-[var(--hz-accent-strong)] hover:underline whitespace-nowrap shrink-0"
                    >
                      Inspect Text
                    </button>
                  </div>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-[var(--hz-text)] hover:text-[var(--hz-accent-strong)] transition-colors"
                  >
                    <span>{item.title}</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                  <p className="text-xs text-[var(--hz-text-secondary)] leading-relaxed">
                    {item.snippet}
                  </p>
                </article>
              ))}
            </div>
          </div>

          <aside className="lg:col-span-5">
            <div className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-3 sticky top-4">
              <h2 className="font-display text-base font-semibold text-[var(--hz-text)]">
                Grounded AI Summary
              </h2>
              {summary ? (
                <MarkdownRenderer content={summary} />
              ) : (
                <p className="text-xs text-[var(--hz-text-muted)]">
                  Synthesizing summary from retrieved web links...
                </p>
              )}
            </div>
          </aside>
        </div>
      )}

      {/* URL Reader Output */}
      {mode === 'url' && pageExtract && (
        <section className="rounded-2xl border border-[var(--hz-border)] bg-[var(--hz-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hz-border)]">
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-[var(--hz-text)] truncate">
                {pageExtract.title}
              </h2>
              <a
                href={pageExtract.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[var(--hz-accent-strong)] hover:underline truncate block"
              >
                {pageExtract.url}
              </a>
            </div>
            <button
              type="button"
              onClick={() =>
                onContinueInChat(
                  `Analyze the contents of ${pageExtract.url} (${pageExtract.title}) and summarize the main points.`,
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--hz-accent)] text-[var(--hz-accent-fg)] hover:bg-[var(--hz-accent-strong)] transition-colors whitespace-nowrap shrink-0"
            >
              <span>Discuss in Chat</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <p className="text-xs leading-6 text-[var(--hz-text-secondary)] whitespace-pre-wrap max-h-[420px] overflow-y-auto">
            {pageExtract.text}
          </p>
        </section>
      )}
    </div>
  );
}
