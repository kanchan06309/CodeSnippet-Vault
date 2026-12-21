import { Check, Copy, Edit3, Star, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { SnippetItem } from '../types/vault.ts';
import { formatRelativeTime, getLanguageInfo } from '../lib/languages.ts';
import { CodeBlock } from './CodeBlock.tsx';

interface SnippetCardProps {
  snippet: SnippetItem;
  viewMode: 'grid' | 'list';
  onOpen: (id: number) => void;
  onEdit: (id: number) => void;
  onToggleFavorite: (id: number) => void;
  onDeleteRequest: (snippet: SnippetItem) => void;
  onCopied: () => void;
}

export function SnippetCard({
  snippet,
  viewMode,
  onOpen,
  onEdit,
  onToggleFavorite,
  onDeleteRequest,
  onCopied,
}: SnippetCardProps) {
  const [copied, setCopied] = useState(false);
  const langInfo = getLanguageInfo(snippet.language);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopied(true);
      onCopied();
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (viewMode === 'list') {
    return (
      <article
        onClick={() => onOpen(snippet.id)}
        className="group flex cursor-pointer flex-col gap-3 border-b border-white/[0.07] px-4 py-4 transition-colors hover:bg-[#111620] sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-3">
            <h3 className="truncate font-display text-[15px] font-semibold text-[#F1F5F9] group-hover:text-[#60A5FA] transition-colors">
              {snippet.title}
            </h3>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
            <span style={{ color: langInfo.color }} className="font-medium">
              {langInfo.label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatRelativeTime(snippet.updatedAt)}</span>
            {snippet.tags.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate text-[#94A3B8]">
                  {snippet.tags.slice(0, 4).map((t) => `#${t}`).join(' ')}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            aria-label="Copy code"
            className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-white/[0.06] hover:text-[#F1F5F9]"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(snippet.id)}
            title={snippet.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            aria-label={snippet.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className={`rounded-lg p-2 transition-colors hover:bg-white/[0.06] ${
              snippet.isFavorite ? 'text-amber-400' : 'text-[#64748B] hover:text-amber-400'
            }`}
          >
            <Star className={`h-4 w-4 ${snippet.isFavorite ? 'fill-amber-400' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onEdit(snippet.id)}
            title="Edit snippet"
            aria-label="Edit snippet"
            className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-white/[0.06] hover:text-[#F1F5F9]"
          >
            <Edit3 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteRequest(snippet)}
            title="Delete snippet"
            aria-label="Delete snippet"
            className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-white/[0.06] hover:text-rose-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </article>
    );
  }

  return (
    <article
      onClick={() => onOpen(snippet.id)}
      className="group flex h-full cursor-pointer flex-col overflow-hidden rounded-xl border border-white/[0.08] bg-[#111620] transition-colors hover:border-white/[0.16]"
    >
      <div className="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-xs text-[#64748B]">
            <span style={{ color: langInfo.color }} className="font-medium">
              {langInfo.label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatRelativeTime(snippet.updatedAt)}</span>
          </div>
          <h3 className="mt-1.5 truncate font-display text-base font-semibold text-[#F1F5F9] group-hover:text-[#60A5FA] transition-colors">
            {snippet.title}
          </h3>
          {snippet.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
              {snippet.description}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(snippet.id);
          }}
          aria-label={snippet.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          className={`shrink-0 rounded-lg p-1.5 transition-colors hover:bg-white/[0.06] ${
            snippet.isFavorite ? 'text-amber-400' : 'text-[#64748B] hover:text-amber-400'
          }`}
        >
          <Star className={`h-4 w-4 ${snippet.isFavorite ? 'fill-amber-400' : ''}`} />
        </button>
      </div>

      {/* Preview code window */}
      <div className="mx-5 overflow-hidden rounded-lg border border-white/[0.06]">
        <CodeBlock
          code={snippet.code}
          language={snippet.language}
          showLineNumbers={false}
          fontSize={12}
          maxLines={6}
          className="max-h-[144px] overflow-y-hidden"
        />
      </div>

      {/* Unboxed tags + quiet actions */}
      <div className="mt-auto flex items-center justify-between gap-3 px-5 py-4">
        <div className="min-w-0 flex-1 truncate text-xs text-[#64748B]">
          {snippet.tags.length > 0
            ? snippet.tags.slice(0, 3).map((t) => `#${t}`).join('  ')
            : 'No tags'}
        </div>

        <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={handleCopy}
            title="Copy code"
            aria-label="Copy code"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-white/[0.06] hover:text-[#F1F5F9]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onEdit(snippet.id)}
            title="Edit snippet"
            aria-label="Edit snippet"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-white/[0.06] hover:text-[#F1F5F9]"
          >
            <Edit3 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDeleteRequest(snippet)}
            title="Delete snippet"
            aria-label="Delete snippet"
            className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-white/[0.06] hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
}
