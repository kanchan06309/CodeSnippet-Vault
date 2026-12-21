import { useCallback, useEffect, useState } from 'react';
import { FolderCode, LayoutGrid, List, Plus, Search, Star, X } from 'lucide-react';
import {
  deleteSnippet,
  fetchSnippets,
  fetchTags,
  toggleSnippetFavorite,
} from '../lib/api.ts';
import { SUPPORTED_LANGUAGES } from '../lib/languages.ts';
import type { SnippetItem, TagSummary } from '../types/vault.ts';
import { SnippetCard } from '../components/SnippetCard.tsx';
import { ConfirmModal } from '../components/ConfirmModal.tsx';

interface SnippetsPageProps {
  initialFavoritesOnly?: boolean;
  initialLanguage?: string;
  onNavigate: (path: string) => void;
  onToast: (kind: 'success' | 'error', text: string) => void;
}

export function SnippetsPage({
  initialFavoritesOnly = false,
  initialLanguage = 'all',
  onNavigate,
  onToast,
}: SnippetsPageProps) {
  const [snippets, setSnippets] = useState<SnippetItem[]>([]);
  const [tags, setTags] = useState<TagSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState(initialLanguage);
  const [selectedTag, setSelectedTag] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(initialFavoritesOnly);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [deleteTarget, setDeleteTarget] = useState<SnippetItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    setFavoritesOnly(initialFavoritesOnly);
  }, [initialFavoritesOnly]);

  useEffect(() => {
    setSelectedLanguage(initialLanguage);
  }, [initialLanguage]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadLibrary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rows, tagRows] = await Promise.all([
        fetchSnippets({
          search: debouncedSearch,
          language: selectedLanguage,
          favorite: favoritesOnly,
          tag: selectedTag,
        }),
        fetchTags(),
      ]);
      setSnippets(rows);
      setTags(tagRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load snippets.');
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, selectedLanguage, favoritesOnly, selectedTag]);

  useEffect(() => {
    void loadLibrary();
  }, [loadLibrary]);

  const handleToggleFavorite = async (id: number) => {
    try {
      const updated = await toggleSnippetFavorite(id);
      setSnippets((prev) => {
        if (favoritesOnly && !updated.isFavorite) {
          return prev.filter((item) => item.id !== id);
        }
        return prev.map((item) => (item.id === id ? updated : item));
      });
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update favorite');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteSnippet(deleteTarget.id);
      setSnippets((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
      onToast('success', 'Snippet deleted');
      const updatedTags = await fetchTags().catch(() => tags);
      setTags(updatedTags);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete snippet');
    } finally {
      setDeleting(false);
    }
  };

  const hasFilters =
    Boolean(searchInput.trim()) ||
    selectedLanguage !== 'all' ||
    Boolean(selectedTag) ||
    favoritesOnly;

  const clearFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedLanguage('all');
    setSelectedTag('');
    setFavoritesOnly(initialFavoritesOnly);
  };

  return (
    <div className="space-y-6">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F8FAFC] sm:text-3xl">
            {initialFavoritesOnly ? 'Favorite Snippets' : 'My Snippets'}
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8] tabular-nums">
            {loading
              ? 'Loading library...'
              : `${snippets.length} ${snippets.length === 1 ? 'snippet' : 'snippets'} matching current filters`}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/snippets/new')}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Snippet</span>
        </button>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search title, description, or code..."
            aria-label="Search snippets"
            className="w-full rounded-lg border border-white/[0.1] bg-[#111620] py-2.5 pr-4 pl-10 text-sm text-[#F8FAFC] placeholder:text-[#64748B] transition-colors focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            aria-label="Filter by programming language"
            className="rounded-lg border border-white/[0.1] bg-[#111620] px-3 py-2.5 text-sm text-[#E2E8F0] transition-colors focus:border-[#3B82F6] focus:outline-none"
          >
            <option value="all">All languages</option>
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setFavoritesOnly((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              favoritesOnly
                ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                : 'border-white/[0.1] bg-[#111620] text-[#CBD5E1] hover:bg-[#161D2B]'
            }`}
          >
            <Star className={`h-4 w-4 ${favoritesOnly ? 'fill-amber-400 text-amber-400' : ''}`} />
            <span>Favorites</span>
          </button>

          <div
            className="inline-flex items-center rounded-lg border border-white/[0.1] bg-[#111620] p-1"
            role="group"
            aria-label="View layout"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#1E293B] text-[#F8FAFC]'
                  : 'text-[#64748B] hover:text-[#CBD5E1]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`rounded-md p-1.5 transition-colors ${
                viewMode === 'list'
                  ? 'bg-[#1E293B] text-[#F8FAFC]'
                  : 'text-[#64748B] hover:text-[#CBD5E1]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive tag filter strip */}
      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.06] pb-4">
          <span className="mr-1 text-xs text-[#64748B]">Tags:</span>
          {tags.slice(0, 14).map((tag) => {
            const active = selectedTag === tag.name;
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => setSelectedTag((prev) => (prev === tag.name ? '' : tag.name))}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#3B82F6]/20 text-[#93C5FD]'
                    : 'text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#F1F5F9]'
                }`}
              >
                #{tag.name}{' '}
                <span className="font-mono tabular-nums text-[#64748B]">{tag.count}</span>
              </button>
            );
          })}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="ml-auto inline-flex items-center gap-1 text-xs text-[#94A3B8] hover:text-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear filters</span>
            </button>
          )}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-5 py-4 text-sm text-rose-200 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadLibrary()}
            className="self-start rounded-lg border border-rose-400/30 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-500/20 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* Results area */}
      {loading ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[296px] animate-pulse rounded-xl border border-white/[0.08] bg-[#111620]"
            />
          ))}
        </div>
      ) : snippets.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-white/[0.08] bg-[#111620] px-6 py-20 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-[#64748B]">
            <FolderCode className="h-6 w-6" />
          </span>
          <h2 className="mt-4 font-display text-lg font-semibold text-[#F1F5F9]">
            {hasFilters ? 'No matching snippets found' : 'No snippets saved yet'}
          </h2>
          <p className="mt-1.5 max-w-sm text-sm text-[#94A3B8]">
            {hasFilters
              ? 'Try adjusting your search keywords, language, or tag filters.'
              : 'Create your first snippet to start building a searchable personal code library.'}
          </p>
          <div className="mt-6 flex items-center gap-3">
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="rounded-lg border border-white/[0.12] px-4 py-2 text-sm font-medium text-[#E2E8F0] transition-colors hover:bg-white/[0.05]"
              >
                Reset filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('/snippets/new')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2563EB]"
              >
                <Plus className="h-4 w-4" />
                <span>Add Snippet</span>
              </button>
            )}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {snippets.map((snippet) => (
            <SnippetCard
              key={snippet.id}
              snippet={snippet}
              viewMode="grid"
              onOpen={(id) => onNavigate(`/snippets/${id}`)}
              onEdit={(id) => onNavigate(`/snippets/${id}/edit`)}
              onToggleFavorite={(id) => void handleToggleFavorite(id)}
              onDeleteRequest={(target) => setDeleteTarget(target)}
              onCopied={() => onToast('success', 'Snippet copied to clipboard')}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111620]">
          {snippets.map((snippet) => (
            <SnippetCard
              key={snippet.id}
              snippet={snippet}
              viewMode="list"
              onOpen={(id) => onNavigate(`/snippets/${id}`)}
              onEdit={(id) => onNavigate(`/snippets/${id}/edit`)}
              onToggleFavorite={(id) => void handleToggleFavorite(id)}
              onDeleteRequest={(target) => setDeleteTarget(target)}
              onCopied={() => onToast('success', 'Snippet copied to clipboard')}
            />
          ))}
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete snippet?"
        description={
          deleteTarget
            ? `This will permanently remove "${deleteTarget.title}" from your vault. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete snippet"
        busy={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
