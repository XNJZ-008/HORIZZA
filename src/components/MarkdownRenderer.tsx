import React, { useState } from 'react';
import { Check, Code2, Copy, ExternalLink } from 'lucide-react';
import { parseMarkdownBlocks, sanitizeExternalUrl } from '../lib/horizzaaLogic';

interface MarkdownRendererProps {
  content: string;
  onOpenCodeInStudio?: (code: string, language: string) => void;
}

function renderInlineSegments(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  // Matches markdown links, inline code, bold, or italic
  const tokenRegex = /(\[[^\]]+\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const label = linkMatch[1];
        const safeUrl = sanitizeExternalUrl(linkMatch[2]);
        if (safeUrl) {
          nodes.push(
            <a
              key={`lnk_${keyCounter++}`}
              href={safeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline decoration-[var(--hz-accent)] underline-offset-2 text-[var(--hz-accent-strong)] hover:opacity-85"
            >
              <span>{label}</span>
              <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
            </a>,
          );
        } else {
          nodes.push(label);
        }
      }
    } else if (token.startsWith('`')) {
      nodes.push(
        <code
          key={`code_${keyCounter++}`}
          className="px-1.5 py-0.5 rounded text-[0.85em] font-mono bg-[var(--hz-code-bg)] border border-[var(--hz-border)] text-[var(--hz-text)]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**')) {
      nodes.push(
        <strong key={`bold_${keyCounter++}`} className="font-semibold text-[var(--hz-text)]">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*')) {
      nodes.push(
        <em key={`ital_${keyCounter++}`} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

export function MarkdownRenderer({ content, onOpenCodeInStudio }: MarkdownRendererProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const blocks = parseMarkdownBlocks(content);

  const handleCopyCode = async (code: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex((cur) => (cur === idx ? null : cur)), 1600);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-[var(--hz-text)]">
      {blocks.map((block, idx) => {
        if (block.type === 'heading') {
          if (block.level === 1) {
            return (
              <h2 key={idx} className="font-display text-lg font-semibold tracking-tight pt-1">
                {renderInlineSegments(block.text)}
              </h2>
            );
          }
          if (block.level === 2) {
            return (
              <h3 key={idx} className="font-display text-base font-semibold tracking-tight pt-1">
                {renderInlineSegments(block.text)}
              </h3>
            );
          }
          return (
            <h4 key={idx} className="font-display text-sm font-semibold tracking-tight pt-0.5 text-[var(--hz-text-secondary)]">
              {renderInlineSegments(block.text)}
            </h4>
          );
        }

        if (block.type === 'code') {
          const isCopied = copiedIndex === idx;
          return (
            <div
              key={idx}
              className="rounded-xl overflow-hidden border border-[var(--hz-border)] bg-[var(--hz-code-bg)]"
            >
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-[var(--hz-border)] bg-[var(--hz-surface-subtle)]">
                <span className="text-xs font-mono text-[var(--hz-text-secondary)]">
                  {block.language || 'code'}
                </span>
                <div className="flex items-center gap-2">
                  {onOpenCodeInStudio && (
                    <button
                      type="button"
                      onClick={() => onOpenCodeInStudio(block.code, block.language)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)] hover:bg-[var(--hz-surface-elevated)] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open in Studio</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopyCode(block.code, idx)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium text-[var(--hz-text-secondary)] hover:text-[var(--hz-text)] hover:bg-[var(--hz-surface-elevated)] transition-colors whitespace-nowrap shrink-0"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[var(--hz-success)]" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              <pre className="p-3.5 overflow-x-auto text-[13px] leading-6 font-mono text-[var(--hz-text)]">
                <code>{block.code}</code>
              </pre>
            </div>
          );
        }

        if (block.type === 'blockquote') {
          return (
            <blockquote
              key={idx}
              className="px-4 py-2.5 rounded-lg border border-[var(--hz-border)] bg-[var(--hz-surface-subtle)] text-[var(--hz-text-secondary)] text-sm"
            >
              {block.lines.map((line, lineIdx) => (
                <p key={lineIdx}>{renderInlineSegments(line)}</p>
              ))}
            </blockquote>
          );
        }

        if (block.type === 'list') {
          const ListTag = block.ordered ? 'ol' : 'ul';
          return (
            <ListTag
              key={idx}
              className={`pl-5 space-y-1.5 ${block.ordered ? 'list-decimal' : 'list-disc'} marker:text-[var(--hz-accent)]`}
            >
              {block.items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderInlineSegments(item)}</li>
              ))}
            </ListTag>
          );
        }

        if (block.type === 'table') {
          return (
            <div key={idx} className="overflow-x-auto rounded-xl border border-[var(--hz-border)]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-[var(--hz-surface-subtle)] border-b border-[var(--hz-border)]">
                    {block.headers.map((header, hIdx) => (
                      <th key={hIdx} className="px-3 py-2 font-semibold text-[var(--hz-text)]">
                        {renderInlineSegments(header)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--hz-border)]">
                  {block.rows.map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[var(--hz-surface-subtle)]">
                      {row.map((cell, cIdx) => (
                        <td key={cIdx} className="px-3 py-2 text-[var(--hz-text-secondary)] tabular-nums">
                          {renderInlineSegments(cell)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }

        return (
          <p key={idx} className="text-[15px] leading-7 text-[var(--hz-text)]">
            {renderInlineSegments(block.text)}
          </p>
        );
      })}
    </div>
  );
}
