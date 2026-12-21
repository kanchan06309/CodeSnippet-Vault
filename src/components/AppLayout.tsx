import { useState, type ReactNode } from 'react';
import {
  Code2,
  FolderCode,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  Star,
  X,
} from 'lucide-react';
import type { UserProfile } from '../types/vault.ts';

export type AppRoutePath =
  | '/dashboard'
  | '/snippets'
  | '/favorites'
  | '/snippets/new'
  | '/settings';

interface AppLayoutProps {
  currentPath: string;
  breadcrumbs: string[];
  profile: UserProfile | null;
  userEmail: string;
  userDisplayName: string;
  userPhotoUrl?: string;
  onNavigate: (path: string) => void;
  onLogout: () => void;
  headerAction?: ReactNode;
  children: ReactNode;
}

const DEFAULT_AVATAR = '/src/assets/images/avatar_developer_default_1797857529738.jpg';

const NAV_ITEMS: Array<{ label: string; path: AppRoutePath; icon: typeof LayoutDashboard }> = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { label: 'My Snippets', path: '/snippets', icon: FolderCode },
  { label: 'Favorites', path: '/favorites', icon: Star },
  { label: 'New Snippet', path: '/snippets/new', icon: Plus },
  { label: 'Settings', path: '/settings', icon: Settings },
];

export function AppLayout({
  currentPath,
  breadcrumbs,
  profile,
  userEmail,
  userDisplayName,
  userPhotoUrl,
  onNavigate,
  onLogout,
  headerAction,
  children,
}: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const displayName = profile?.displayName || userDisplayName || userEmail.split('@')[0] || 'Developer';
  const avatarSrc = profile?.avatarUrl || userPhotoUrl || DEFAULT_AVATAR;

  const isNavActive = (path: AppRoutePath) => {
    if (path === '/snippets') {
      return (
        currentPath === '/snippets' ||
        (currentPath.startsWith('/snippets/') && currentPath !== '/snippets/new')
      );
    }
    return currentPath === path;
  };

  const handleNavClick = (path: string) => {
    setSidebarOpen(false);
    onNavigate(path);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0F131C] border-r border-white/[0.07]">
      {/* Brand mark */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-white/[0.06]">
        <button
          type="button"
          onClick={() => handleNavClick('/dashboard')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3B82F6]/15 text-[#60A5FA]">
            <Code2 className="h-4.5 w-4.5" />
          </span>
          <span className="font-display text-[15px] font-semibold tracking-tight text-[#F1F5F9]">
            CodeSnippet Vault
          </span>
        </button>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation"
          className="rounded-lg p-1.5 text-[#64748B] hover:bg-white/[0.05] hover:text-[#F1F5F9] lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Workspace navigation">
        {NAV_ITEMS.map(({ label, path, icon: Icon }) => {
          const active = isNavActive(path);
          return (
            <button
              key={path}
              type="button"
              onClick={() => handleNavClick(path)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#1A2232] text-[#F8FAFC]'
                  : 'text-[#94A3B8] hover:bg-white/[0.04] hover:text-[#F1F5F9]'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${active ? 'text-[#60A5FA]' : 'text-[#64748B]'}`}
              />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Account footer */}
      <div className="border-t border-white/[0.06] p-3">
        <button
          type="button"
          onClick={() => handleNavClick('/settings')}
          className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-white/[0.04]"
        >
          <img
            src={avatarSrc}
            alt={displayName}
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = DEFAULT_AVATAR;
            }}
            className="h-8 w-8 rounded-full object-cover bg-[#1A2232] shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-[#F1F5F9]">{displayName}</p>
            <p className="truncate text-xs text-[#64748B]">{userEmail}</p>
          </div>
        </button>
        <button
          type="button"
          onClick={onLogout}
          className="mt-1 flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#94A3B8] transition-colors hover:bg-white/[0.04] hover:text-rose-400 whitespace-nowrap shrink-0"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9] lg:flex">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[248px]">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-[260px] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex min-h-screen flex-1 flex-col lg:pl-[248px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-white/[0.07] bg-[#0B0E14]/90 px-5 backdrop-blur-md lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg p-2 text-[#94A3B8] hover:bg-white/[0.05] hover:text-[#F1F5F9] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav className="flex min-w-0 items-center gap-2 text-sm" aria-label="Breadcrumb">
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <span key={`${crumb}-${idx}`} className="flex min-w-0 items-center gap-2">
                    {idx > 0 && <span className="text-[#475569]">/</span>}
                    <span
                      className={`truncate ${
                        isLast ? 'font-medium text-[#F1F5F9]' : 'text-[#64748B]'
                      }`}
                    >
                      {crumb}
                    </span>
                  </span>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {headerAction ?? (
              <button
                type="button"
                onClick={() => handleNavClick('/snippets/new')}
                className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Add Snippet</span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 px-5 py-7 lg:px-8 lg:py-9">
          <div className="mx-auto w-full max-w-[1200px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
