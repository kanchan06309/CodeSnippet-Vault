import { useCallback, useEffect, useRef, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { AppLayout } from './components/AppLayout.tsx';
import { ToastContainer, type ToastMessage } from './components/Toast.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { DashboardPage } from './pages/DashboardPage.tsx';
import { SnippetsPage } from './pages/SnippetsPage.tsx';
import { SnippetEditorPage } from './pages/SnippetEditorPage.tsx';
import { SnippetDetailPage } from './pages/SnippetDetailPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';

function parseRoute(pathname: string) {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'landing' as const };
  if (clean === '/login') return { page: 'login' as const };
  if (clean === '/signup') return { page: 'signup' as const };
  if (clean === '/dashboard') return { page: 'dashboard' as const };
  if (clean === '/snippets') return { page: 'snippets' as const };
  if (clean === '/favorites') return { page: 'favorites' as const };
  if (clean === '/snippets/new') return { page: 'new' as const };
  if (clean === '/settings') return { page: 'settings' as const };

  const editMatch = clean.match(/^\/snippets\/(\d+)\/edit$/);
  if (editMatch) {
    return { page: 'edit' as const, snippetId: Number(editMatch[1]) };
  }

  const detailMatch = clean.match(/^\/snippets\/(\d+)$/);
  if (detailMatch) {
    return { page: 'detail' as const, snippetId: Number(detailMatch[1]) };
  }

  return { page: 'landing' as const };
}

function VaultRouter() {
  const { user, profile, loading, profileError, refreshProfile, setProfileState, signOutUser } =
    useAuth();
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');
  const [languageFilter, setLanguageFilter] = useState('all');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const toastIdRef = useRef(1);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname || '/');
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextPath: string, replace = false) => {
    if (window.location.pathname !== nextPath) {
      if (replace) {
        window.history.replaceState({}, '', nextPath);
      } else {
        window.history.pushState({}, '', nextPath);
      }
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0 });
  }, []);

  const addToast = useCallback((kind: 'success' | 'error', text: string) => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev, { id, kind, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const route = parseRoute(pathname);
  const isProtected =
    route.page === 'dashboard' ||
    route.page === 'snippets' ||
    route.page === 'favorites' ||
    route.page === 'new' ||
    route.page === 'edit' ||
    route.page === 'detail' ||
    route.page === 'settings';

  useEffect(() => {
    if (!loading && !user && isProtected) {
      navigate('/login', true);
    }
    if (!loading && user && (route.page === 'login' || route.page === 'signup')) {
      navigate('/dashboard', true);
    }
  }, [loading, user, isProtected, route.page, navigate]);

  const handleLogout = async () => {
    await signOutUser();
    addToast('success', 'Signed out');
    navigate('/', true);
  };

  const handleFilterByLanguage = (language: string) => {
    setLanguageFilter(language);
    navigate('/snippets');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0E14] text-[#94A3B8]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#3B82F6] border-t-transparent" />
          <p className="text-sm">Loading CodeSnippet Vault...</p>
        </div>
      </div>
    );
  }

  let content = null;

  if (route.page === 'landing') {
    content = <LandingPage onNavigate={navigate} isAuthenticated={Boolean(user)} />;
  } else if (route.page === 'login' || route.page === 'signup') {
    content = (
      <AuthPage
        mode={route.page}
        onNavigate={navigate}
        onSuccess={() => {
          navigate('/dashboard', true);
        }}
      />
    );
  } else if (user) {
    const displayName =
      profile?.displayName || user.displayName || user.email?.split('@')[0] || 'Developer';

    let breadcrumbs = ['Vault', 'Dashboard'];
    let pageNode = (
      <DashboardPage
        displayName={displayName}
        onNavigate={navigate}
        onFilterLanguage={handleFilterByLanguage}
        onToast={addToast}
      />
    );

    if (route.page === 'snippets') {
      breadcrumbs = ['Vault', 'My Snippets'];
      pageNode = (
        <SnippetsPage
          initialLanguage={languageFilter}
          onNavigate={navigate}
          onToast={addToast}
        />
      );
    } else if (route.page === 'favorites') {
      breadcrumbs = ['Vault', 'Favorites'];
      pageNode = (
        <SnippetsPage
          initialFavoritesOnly
          onNavigate={navigate}
          onToast={addToast}
        />
      );
    } else if (route.page === 'new') {
      breadcrumbs = ['Vault', 'My Snippets', 'New Snippet'];
      pageNode = (
        <SnippetEditorPage
          profile={profile}
          onNavigate={navigate}
          onToast={addToast}
        />
      );
    } else if (route.page === 'edit') {
      breadcrumbs = ['Vault', 'My Snippets', 'Edit'];
      pageNode = (
        <SnippetEditorPage
          snippetId={route.snippetId}
          profile={profile}
          onNavigate={navigate}
          onToast={addToast}
        />
      );
    } else if (route.page === 'detail') {
      breadcrumbs = ['Vault', 'My Snippets', `Snippet #${route.snippetId}`];
      pageNode = (
        <SnippetDetailPage
          snippetId={route.snippetId}
          profile={profile}
          onNavigate={navigate}
          onToast={addToast}
        />
      );
    } else if (route.page === 'settings') {
      breadcrumbs = ['Vault', 'Settings'];
      pageNode = (
        <SettingsPage
          profile={profile}
          userEmail={user.email ?? ''}
          onProfileUpdated={setProfileState}
          onLogout={() => void handleLogout()}
          onToast={addToast}
        />
      );
    }

    content = (
      <AppLayout
        currentPath={pathname}
        breadcrumbs={breadcrumbs}
        profile={profile}
        userEmail={user.email ?? ''}
        userDisplayName={user.displayName ?? ''}
        userPhotoUrl={user.photoURL ?? undefined}
        onNavigate={(next) => {
          if (next === '/snippets') setLanguageFilter('all');
          navigate(next);
        }}
        onLogout={() => void handleLogout()}
      >
        {profileError && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            <span>{profileError}</span>
            <button
              type="button"
              onClick={() => void refreshProfile()}
              className="rounded-lg border border-rose-400/30 px-3 py-1 text-xs font-medium text-rose-100 hover:bg-rose-500/20"
            >
              Retry
            </button>
          </div>
        )}
        {pageNode}
      </AppLayout>
    );
  }

  return (
    <>
      {content}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <VaultRouter />
    </AuthProvider>
  );
}
