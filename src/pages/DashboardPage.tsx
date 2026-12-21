import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Check, Code2, Copy, FolderPlus, Plus, Star } from 'lucide-react';
import { fetchDashboardStats, toggleSnippetFavorite } from '../lib/api.ts';
import { formatRelativeTime, getLanguageInfo } from '../lib/languages.ts';
import type { DashboardStats } from '../types/vault.ts';

interface DashboardPageProps {
  displayName: string;
  onNavigate: (path: string) => void;
  onFilterLanguage: (language: string) => void;
  onToast: (kind: 'success' | 'error', text: string) => void;
}

export function DashboardPage({
  displayName,
  onNavigate,
  onFilterLanguage,
  onToast,
}: DashboardPageProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDashboardStats();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const handleCopy = async (id: number, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      onToast('success', 'Snippet copied to clipboard');
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      onToast('error', 'Could not access clipboard');
    }
  };

  const handleToggleFavorite = async (id: number) => {
    try {
      const updated = await toggleSnippetFavorite(id);
      setStats((prev) => {
        if (!prev) return prev;
        const delta = updated.isFavorite ? 1 : -1;
        return {
          ...prev,
          favoriteSnippets: Math.max(0, prev.favoriteSnippets + delta),
          recentSnippets: prev.recentSnippets.map((item) =>
            item.id === id ? updated : item,
          ),
        };
      });
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to update favorite');
    }
  };

  const maxLangCount = Math.max(
    1,
    ...(stats?.languageBreakdown.map((item) => item.count) ?? [1]),
  );

  return (
    <div className="space-y-8">
      {/* Greeting row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F8FAFC] sm:text-3xl">
            Welcome back, {displayName}
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Overview of your saved snippets, languages, and recent additions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/snippets/new')}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>Quick Add Snippet</span>
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-5 py-4 text-sm text-rose-200 sm:flex-row sm:items-center sm:justify-between"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="self-start rounded-lg border border-rose-400/30 px-3 py-1.5 text-xs font-medium text-rose-100 hover:bg-rose-500/20 whitespace-nowrap shrink-0 sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI metrics row */}
      <div className="grid gap-4 sm:grid-cols-3">
        {loading ? (
          Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="h-[112px] animate-pulse rounded-xl border border-white/[0.08] bg-[#111620]"
            />
          ))
        ) : (
          <>
            <button
              type="button"
              onClick={() => onNavigate('/snippets')}
              className="rounded-xl border border-white/[0.08] bg-[#111620] p-6 text-left transition-colors hover:border-white/[0.16]"
            >
              <p className="text-xs font-medium text-[#94A3B8]">Total snippets</p>
              <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#F8FAFC]">
                {stats?.totalSnippets ?? 0}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">
                {stats?.totalTags ?? 0} unique tags across library
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/snippets')}
              className="rounded-xl border border-white/[0.08] bg-[#111620] p-6 text-left transition-colors hover:border-white/[0.16]"
            >
              <p className="text-xs font-medium text-[#94A3B8]">Programming languages</p>
              <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#F8FAFC]">
                {stats?.totalLanguages ?? 0}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">Active languages in your vault</p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('/favorites')}
              className="rounded-xl border border-white/[0.08] bg-[#111620] p-6 text-left transition-colors hover:border-white/[0.16]"
            >
              <p className="text-xs font-medium text-[#94A3B8]">Favorite snippets</p>
              <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-[#F8FAFC]">
                {stats?.favoriteSnippets ?? 0}
              </p>
              <p className="mt-1 text-xs text-[#64748B]">Pinned for fast access</p>
            </button>
          </>
        )}
      </div>

      {/* Main split: Recent snippets + Languages distribution */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111620] lg:col-span-8">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-4">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Recently added snippets
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/snippets')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#60A5FA] hover:text-[#93C5FD] whitespace-nowrap shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="divide-y divide-white/[0.06]">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-[68px] animate-pulse px-6 py-4">
                  <div className="h-4 w-1/3 rounded bg-white/[0.06]" />
                  <div className="mt-2 h-3 w-1/2 rounded bg-white/[0.04]" />
                </div>
              ))}
            </div>
          ) : !stats || stats.recentSnippets.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/[0.04] text-[#64748B]">
                <FolderPlus className="h-6 w-6" />
              </span>
              <h3 className="mt-4 font-display text-base font-semibold text-[#F1F5F9]">
                Your vault is empty
              </h3>
              <p className="mt-1.5 max-w-sm text-sm text-[#94A3B8]">
                Save your first code snippet to see syntax previews, language breakdowns, and quick
                copy actions here.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/snippets/new')}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2563EB]"
              >
                <Plus className="h-4 w-4" />
                <span>Add your first snippet</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {stats.recentSnippets.map((snippet) => {
                const lang = getLanguageInfo(snippet.language);
                return (
                  <div
                    key={snippet.id}
                    onClick={() => onNavigate(`/snippets/${snippet.id}`)}
                    className="group flex cursor-pointer items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-[#161D2B]"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-display text-[15px] font-medium text-[#F1F5F9] group-hover:text-[#60A5FA] transition-colors">
                        {snippet.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#64748B]">
                        <span style={{ color: lang.color }} className="font-medium">
                          {lang.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatRelativeTime(snippet.createdAt)}
                        </span>
                        {snippet.tags.length > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate text-[#94A3B8]">
                              {snippet.tags.slice(0, 3).map((t) => `#${t}`).join(' ')}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div
                      className="flex items-center gap-1 shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => void handleCopy(snippet.id, snippet.code)}
                        aria-label="Copy code"
                        className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-white/[0.06] hover:text-[#F1F5F9]"
                      >
                        {copiedId === snippet.id ? (
                          <Check className="h-4 w-4 text-emerald-400" />
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleFavorite(snippet.id)}
                        aria-label={
                          snippet.isFavorite ? 'Remove from favorites' : 'Add to favorites'
                        }
                        className={`rounded-lg p-2 transition-colors hover:bg-white/[0.06] ${
                          snippet.isFavorite
                            ? 'text-amber-400'
                            : 'text-[#64748B] hover:text-amber-400'
                        }`}
                      >
                        <Star className={`h-4 w-4 ${snippet.isFavorite ? 'fill-amber-400' : ''}`} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#111620] lg:col-span-4">
          <div className="border-b border-white/[0.07] px-6 py-4">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
              Languages used
            </h2>
          </div>

          {loading ? (
            <div className="space-y-4 p-6">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-8 animate-pulse rounded bg-white/[0.05]" />
              ))}
            </div>
          ) : !stats || stats.languageBreakdown.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <Code2 className="h-6 w-6 text-[#475569]" />
              <p className="mt-3 text-sm text-[#94A3B8]">
                Language breakdown appears once you add snippets.
              </p>
            </div>
          ) : (
            <div className="space-y-4 p-6">
              {stats.languageBreakdown.map((entry) => {
                const info = getLanguageInfo(entry.language);
                const widthPct = Math.max(8, Math.round((entry.count / maxLangCount) * 100));
                return (
                  <button
                    key={entry.language}
                    type="button"
                    onClick={() => onFilterLanguage(entry.language)}
                    className="group block w-full text-left"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#E2E8F0] group-hover:text-[#60A5FA] transition-colors">
                        {info.label}
                      </span>
                      <span className="font-mono tabular-nums text-[#94A3B8]">{entry.count}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                      <div
                        className="h-full rounded-full transition-opacity group-hover:opacity-90"
                        style={{ width: `${widthPct}%`, backgroundColor: info.color }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
