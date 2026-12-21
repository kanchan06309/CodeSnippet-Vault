import { useState } from 'react';
import { ArrowRight, Check, Code2, Copy, FolderSearch, Lock, Tag } from 'lucide-react';
import { CodeBlock } from '../components/CodeBlock.tsx';

interface LandingPageProps {
  onNavigate: (path: string) => void;
  isAuthenticated: boolean;
}

const HERO_IMAGE = '/src/assets/images/hero_vault_workspace_1797857526488.jpg';

const SAMPLE_TABS = [
  {
    id: 'ts',
    label: 'TypeScript',
    title: 'useDebouncedValue.ts',
    code: `import { useEffect, useState } from 'react';

export function useDebouncedValue<T>(value: T, delay = 250): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}`,
  },
  {
    id: 'sql',
    label: 'SQL',
    title: 'user_language_stats.sql',
    code: `SELECT
  s.language,
  COUNT(*)::int AS total_snippets,
  COUNT(*) FILTER (WHERE s.is_favorite)::int AS favorites,
  MAX(s.updated_at) AS last_updated
FROM snippets s
JOIN profiles p ON p.id = s.user_id
WHERE p.uid = $1
GROUP BY s.language
ORDER BY total_snippets DESC, s.language ASC;`,
  },
  {
    id: 'python',
    label: 'Python',
    title: 'retry_backoff.py',
    code: `import asyncio
from collections.abc import Awaitable, Callable

async def retry_async[T](
    fn: Callable[[], Awaitable[T]],
    attempts: int = 3,
    base_delay: float = 0.5,
) -> T:
    for idx in range(attempts):
        try:
            return await fn()
        except Exception:
            if idx == attempts - 1:
                raise
            await asyncio.sleep(base_delay * (2 ** idx))`,
  },
];

const FEATURES = [
  {
    index: '01.',
    title: 'Syntax-highlighted authoring',
    description:
      'Write and inspect code across 21 programming languages with line numbers, configurable tab spacing, and instant clipboard copy.',
    icon: Code2,
  },
  {
    index: '02.',
    title: 'Structured search and filtering',
    description:
      'Find any function or query in milliseconds by combining full-text search, language filters, tag intersections, and favorites.',
    icon: FolderSearch,
  },
  {
    index: '03.',
    title: 'Clean relational tagging',
    description:
      'Organize reusable utilities with normalized per-user tags so snippets remain discoverable as your personal library grows.',
    icon: Tag,
  },
  {
    index: '04.',
    title: 'Private by design',
    description:
      'Every request verifies your signed session on the server and scopes PostgreSQL reads and writes strictly to your account.',
    icon: Lock,
  },
];

const LANGUAGE_LIST = [
  'TypeScript',
  'JavaScript',
  'Python',
  'SQL',
  'Go',
  'Rust',
  'Java',
  'C++',
  'C#',
  'Bash',
  'PHP',
  'Ruby',
  'Swift',
  'Kotlin',
  'HTML',
  'CSS',
  'JSON',
  'YAML',
  'Markdown',
];

export function LandingPage({ onNavigate, isAuthenticated }: LandingPageProps) {
  const [activeTabId, setActiveTabId] = useState(SAMPLE_TABS[0].id);
  const [copiedSample, setCopiedSample] = useState(false);

  const activeSample = SAMPLE_TABS.find((t) => t.id === activeTabId) ?? SAMPLE_TABS[0];

  const handleCopySample = async () => {
    try {
      await navigator.clipboard.writeText(activeSample.code);
      setCopiedSample(true);
      window.setTimeout(() => setCopiedSample(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9]">
      {/* Strict 3-zone top bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0B0E14]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-6">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-lg font-semibold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            CodeSnippet Vault
          </a>

          <nav className="hidden items-center gap-7 text-sm text-[#94A3B8] md:flex">
            <a
              href="#features"
              className="transition-colors hover:text-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#preview"
              className="transition-colors hover:text-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              Editor Preview
            </a>
            <a
              href="#languages"
              className="transition-colors hover:text-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              Languages
            </a>
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/login')}
              className="transition-colors hover:text-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Dashboard' : 'Log in'}
            </button>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/signup')}
              className="rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0"
            >
              {isAuthenticated ? 'Open Vault' : 'Get Started'}
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero section */}
        <section className="mx-auto max-w-[1200px] px-6 pt-16 pb-20 lg:pt-24 lg:pb-24">
          <div className="grid items-stretch gap-12 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-medium text-[#60A5FA]">
                Personal snippet library for engineers
              </p>
              <h1
                className="mt-4 font-display text-[clamp(2.35rem,4.4vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-[#F8FAFC]"
                style={{ textWrap: 'balance' }}
              >
                Keep every reliable snippet in one private vault
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-[#94A3B8]">
                Save the queries, hooks, shell scripts, and helper functions you actually reuse.
                Organize with clean tags, filter by language, and copy formatted code in seconds.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/signup')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0"
                >
                  <span>{isAuthenticated ? 'Go to Dashboard' : 'Get Started'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => onNavigate('/login')}
                    className="rounded-lg border border-white/[0.12] px-6 py-3 text-sm font-medium text-[#E2E8F0] transition-colors hover:bg-white/[0.04] whitespace-nowrap shrink-0"
                  >
                    Log in
                  </button>
                )}
              </div>

              <p className="mt-8 text-xs text-[#64748B]">
                PostgreSQL persistence · 21 syntax grammars · Grid and list workspace views
              </p>
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-white/[0.09] bg-[#111620] lg:col-span-6 min-h-[300px]">
              <img
                src={HERO_IMAGE}
                alt="Minimalist dark software engineering workstation"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0E14]/65 via-transparent to-transparent" />
            </div>
          </div>
        </section>

        {/* Interactive code preview */}
        <section
          id="preview"
          className="border-t border-white/[0.06] bg-[#0D1119] py-20 lg:py-24"
        >
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-xl">
                <h2 className="font-display text-3xl font-semibold tracking-tight text-[#F8FAFC]">
                  Readable syntax highlighting built for daily reuse
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
                  Inspect formatted code directly in your library with line numbers and one-click
                  copying across frontend, backend, and database workflows.
                </p>
              </div>

              <div
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.08] bg-[#111620] p-1 self-start"
                role="tablist"
                aria-label="Language preview selector"
              >
                {SAMPLE_TABS.map((tab) => {
                  const active = tab.id === activeSample.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        setActiveTabId(tab.id);
                        setCopiedSample(false);
                      }}
                      className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#1E293B] text-[#F8FAFC]'
                          : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 overflow-hidden rounded-xl border border-white/[0.09] bg-[#0D111A]">
              <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#111620] px-5 py-3">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono font-medium text-[#E2E8F0]">{activeSample.title}</span>
                  <span aria-hidden="true" className="text-[#475569]">
                    ·
                  </span>
                  <span className="text-[#64748B]">{activeSample.label}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopySample}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-[#CBD5E1] transition-colors hover:bg-white/[0.06] hover:text-white whitespace-nowrap shrink-0"
                >
                  {copiedSample ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <CodeBlock
                code={activeSample.code}
                language={activeSample.id === 'ts' ? 'typescript' : activeSample.id}
                fontSize={14}
              />
            </div>
          </div>
        </section>

        {/* Feature highlights */}
        <section id="features" className="border-t border-white/[0.06] py-20 lg:py-24">
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="max-w-xl">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#F8FAFC]">
                Focused tooling without the clutter
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
                Everything you need to capture, maintain, and retrieve production code snippets
                across every project you build.
              </p>
            </div>

            <div className="mt-12 grid gap-x-10 gap-y-10 md:grid-cols-2">
              {FEATURES.map(({ index, title, description }) => (
                <div
                  key={index}
                  className="border-t border-white/[0.08] pt-6"
                >
                  <p className="font-mono text-xs tabular-nums text-[#60A5FA]">{index}</p>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[#F8FAFC]">
                    {title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#94A3B8]">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Languages index & final CTA */}
        <section
          id="languages"
          className="border-t border-white/[0.06] bg-[#0D1119] py-20 lg:py-24"
        >
          <div className="mx-auto max-w-[1200px] px-6">
            <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-7">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-[#F8FAFC]">
                  Built for polyglot workflows
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#94A3B8]">
                  Filter and highlight snippets across frontend frameworks, systems languages,
                  shells, SQL queries, and configuration files.
                </p>
                <p className="mt-6 text-sm leading-8 text-[#CBD5E1]">
                  {LANGUAGE_LIST.join('  ·  ')}
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.09] bg-[#111620] p-8 lg:col-span-5">
                <h3 className="font-display text-2xl font-semibold text-[#F8FAFC]">
                  Start building your vault
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#94A3B8]">
                  Sign in securely to sync snippets, custom tags, and editor preferences across
                  sessions.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(isAuthenticated ? '/dashboard' : '/signup')}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0"
                  >
                    <span>{isAuthenticated ? 'Open Workspace' : 'Create Free Account'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                  {!isAuthenticated && (
                    <button
                      type="button"
                      onClick={() => onNavigate('/login')}
                      className="rounded-lg px-4 py-2.5 text-sm font-medium text-[#CBD5E1] transition-colors hover:text-white whitespace-nowrap shrink-0"
                    >
                      Sign in instead
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.07] py-8">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-4 px-6 text-xs text-[#64748B] sm:flex-row">
          <span className="font-display text-sm font-medium text-[#CBD5E1]">CodeSnippet Vault</span>
          <span>© {new Date().getFullYear()} CodeSnippet Vault. Private developer library.</span>
        </div>
      </footer>
    </div>
  );
}
