import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Edit3,
  Star,
  Trash2,
} from 'lucide-react';
import { deleteSnippet, fetchSnippetById, toggleSnippetFavorite } from '../lib/api.ts';
import { formatFullDate, getLanguageInfo } from '../lib/languages.ts';
import type { SnippetItem, UserProfile } from '../types/vault.ts';
import { CodeBlock } from '../components/CodeBlock.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

interface SnippetDetailPageProps {
  snippetId: number;
  profile: UserProfile | null;
  onNavigate: (path: string) => void;
  onToast: (kind: 'success' | 'error', text: string) => void;
}

export function SnippetDetailPage({
  snippetId,
  profile,
  onNavigate,
  onToast,
}: SnippetDetailPageProps) {
  const [snippet, setSnippet] = useState<SnippetItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    void fetchSnippetById(snippetId)
      .then((data) => {
        if (!cancelled) setSnippet(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load snippet details.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [snippetId]);

  const handleCopy = async () => {
    if (!snippet) return;
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopied(true);
      onToast('success', 'Code copied to clipboard');
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      onToast('error', 'Unable to access clipboard');
    }
  };

  const handleDownload = () => {
    if (!snippet) return;
    const info = getLanguageInfo(snippet.language);
    const slug =
      snippet.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || 'snippet';
    const blob = new Blob([snippet.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${slug}.${info.extension}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleFavorite = async () => {
    if (!snippet) return;
    try {
      const updated = await toggleSnippetFavorite(snippet.id);
      setSnippet(updated);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update favorite');
    }
  };

  const handleDelete = async () => {
    if (!snippet) return;
    setDeleting(true);
    try {
      await deleteSnippet(snippet.id);
      onToast('success', 'Snippet deleted');
      onNavigate('/snippets');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete snippet');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-64 animate-pulse rounded-lg bg-[#111620]" />
        <div className="h-[420px] animate-pulse rounded-xl border border-white/[0.08] bg-[#111620]" />
      </div>
    );
  }

  if (error || !snippet) {
    return (
      <div className="rounded-xl border border-white/[0.08] bg-[#111620] px-6 py-16 text-center">
        <h1 className="font-display text-xl font-semibold text-[#F1F5F9]">
          Snippet unavailable
        </h1>
        <p className="mt-2 text-sm text-[#94A3B8]">
          {error ?? 'This snippet does not exist or belongs to another account.'}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/snippets')}
          className="mt-6 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white hover:bg-[#2563EB]"
        >
          Back to My Snippets
        </button>
      </div>
    );
  }

  const langInfo = getLanguageInfo(snippet.language);
  const lineCount = snippet.code.split('\n').length;

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('/snippets')}
        className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] transition-colors hover:text-[#F8FAFC]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back to My Snippets</span>
      </button>

      {/* Header metadata + actions */}
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#64748B]">
            <span style={{ color: langInfo.color }} className="font-medium">
              {langInfo.label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{lineCount} {lineCount === 1 ? 'line' : 'lines'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Updated {formatFullDate(snippet.updatedAt)}</span>
          </div>

          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F8FAFC] sm:text-3xl">
            {snippet.title}
          </h1>

          {snippet.description && (
            <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#94A3B8]">
              {snippet.description}
            </p>
          )}

          {snippet.tags.length > 0 && (
            <p className="mt-3 text-sm text-[#CBD5E1]">
              {snippet.tags.map((tag) => `#${tag}`).join('  ·  ')}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleFavorite()}
            aria-label={snippet.isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              snippet.isFavorite
                ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                : 'border-white/[0.1] bg-[#111620] text-[#CBD5E1] hover:bg-[#161D2B]'
            }`}
          >
            <Star
              className={`h-4 w-4 ${snippet.isFavorite ? 'fill-amber-400 text-amber-400' : ''}`}
            />
            <span>{snippet.isFavorite ? 'Favorited' : 'Favorite'}</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate(`/snippets/${snippet.id}/edit`)}
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#111620] px-3.5 py-2 text-sm font-medium text-[#E2E8F0] transition-colors hover:bg-[#161D2B] whitespace-nowrap shrink-0"
          >
            <Edit3 className="h-4 w-4" />
            <span>Edit</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-white/[0.1] bg-[#111620] px-3.5 py-2 text-sm font-medium text-rose-300 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Code display surface */}
      <div className="overflow-hidden rounded-xl border border-white/[0.09] bg-[#0D111A]">
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.07] bg-[#111620] px-5 py-3">
          <span className="font-mono text-xs text-[#94A3B8]">
            {snippet.title
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '') || 'snippet'}
            .{langInfo.extension}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:bg-white/[0.06] hover:text-white whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#3B82F6] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
        </div>

        <CodeBlock
          code={snippet.code}
          language={snippet.language}
          fontSize={profile?.editorFontSize ?? 14}
        />
      </div>

      {/* Quiet metadata footer */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.07] pt-4 text-xs text-[#64748B]">
        <span className="tabular-nums">Created {formatFullDate(snippet.createdAt)}</span>
        <span className="tabular-nums">Last modified {formatFullDate(snippet.updatedAt)}</span>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete snippet?"
        description={`This will permanently remove "${snippet.title}" from your vault. This action cannot be undone.`}
        confirmLabel="Delete snippet"
        busy={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  );
}
