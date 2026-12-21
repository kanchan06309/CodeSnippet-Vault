import { useState, type FormEvent } from 'react';
import { ArrowLeft, Code2, Eye, EyeOff } from 'lucide-react';
import { signInWithEmail, signInWithGoogle, signUpWithEmail } from '../lib/firebase.ts';

interface AuthPageProps {
  mode: 'login' | 'signup';
  onNavigate: (path: string) => void;
  onSuccess: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_vault_workspace_1797857526488.jpg';

function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/too-many-requests':
      return 'Too many failed attempts. Please wait a moment and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing authentication.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-in is not yet enabled in Firebase Console. Use Google Sign-In below, or enable Email/Password in Firebase Authentication settings.';
    case 'auth/network-request-failed':
      return 'Network error. Check your internet connection and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export function AuthPage({ mode, onNavigate, onSuccess }: AuthPageProps) {
  const isSignup = mode === 'signup';
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const validate = (): string | null => {
    if (isSignup && displayName.trim().length < 2) {
      return 'Please enter your name (at least 2 characters).';
    }
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (password.length < 6) {
      return 'Password must be at least 6 characters long.';
    }
    if (isSignup && password !== confirmPassword) {
      return 'Passwords do not match.';
    }
    return null;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        await signUpWithEmail(email.trim(), password, displayName.trim());
      } else {
        await signInWithEmail(email.trim(), password);
      }
      onSuccess();
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
      onSuccess();
    } catch (err) {
      setError(mapFirebaseAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0E14] text-[#F1F5F9] lg:grid lg:grid-cols-12">
      {/* Left auth form panel */}
      <div className="flex min-h-screen flex-col justify-between px-6 py-8 sm:px-10 lg:col-span-6 lg:px-14">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2 text-sm text-[#94A3B8] transition-colors hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#3B82F6]/15 text-[#60A5FA]">
              <Code2 className="h-4 w-4" />
            </span>
            <span className="font-display text-sm font-semibold text-[#F8FAFC]">
              CodeSnippet Vault
            </span>
          </button>
        </div>

        <div className="mx-auto w-full max-w-md py-12">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#F8FAFC]">
            {isSignup ? 'Create your vault account' : 'Sign in to your vault'}
          </h1>
          <p className="mt-2.5 text-sm text-[#94A3B8]">
            {isSignup
              ? 'Save, organize, and search your code snippets in a private workspace.'
              : 'Welcome back. Access your saved snippets, tags, and editor settings.'}
          </p>

          {/* Google sign in */}
          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={googleLoading || submitting}
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-lg border border-white/[0.12] bg-[#111620] px-4 py-2.5 text-sm font-medium text-[#F1F5F9] transition-colors hover:bg-[#161D2B] disabled:opacity-60"
          >
            <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>{googleLoading ? 'Connecting with Google...' : 'Continue with Google'}</span>
          </button>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/[0.08]" />
            <span className="text-xs text-[#64748B]">or with email</span>
            <div className="h-px flex-1 bg-white/[0.08]" />
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm leading-relaxed text-rose-200"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {isSignup && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-medium text-[#CBD5E1]">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#111620] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#475569] transition-colors focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#CBD5E1]">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="developer@example.com"
                className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#111620] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#475569] transition-colors focus:border-[#3B82F6] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-medium text-[#CBD5E1]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full rounded-lg border border-white/[0.1] bg-[#111620] px-3.5 py-2.5 pr-10 text-sm text-[#F8FAFC] placeholder:text-[#475569] transition-colors focus:border-[#3B82F6] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-[#64748B] hover:text-[#CBD5E1]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {isSignup && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-xs font-medium text-[#CBD5E1]"
                >
                  Confirm password
                </label>
                <input
                  id="auth-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#111620] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#475569] transition-colors focus:border-[#3B82F6] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="mt-2 w-full rounded-lg bg-[#3B82F6] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60"
            >
              {submitting
                ? isSignup
                  ? 'Creating account...'
                  : 'Signing in...'
                : isSignup
                  ? 'Create account'
                  : 'Sign in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#94A3B8]">
            {isSignup ? 'Already have an account? ' : "Don't have an account yet? "}
            <button
              type="button"
              onClick={() => {
                setError(null);
                onNavigate(isSignup ? '/login' : '/signup');
              }}
              className="font-medium text-[#60A5FA] hover:text-[#93C5FD]"
            >
              {isSignup ? 'Sign in' : 'Create one'}
            </button>
          </p>
        </div>

        <p className="text-xs text-[#64748B]">
          Sessions are verified server-side and scoped strictly to your account.
        </p>
      </div>

      {/* Right visual panel */}
      <div className="relative hidden overflow-hidden border-l border-white/[0.07] bg-[#111620] lg:col-span-6 lg:block">
        <img
          src={HERO_IMAGE}
          alt="Dark minimalist software workstation"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0E14] via-[#0B0E14]/45 to-[#0B0E14]/20" />
        <div className="absolute inset-x-0 bottom-0 p-12">
          <p className="font-display text-2xl font-semibold leading-snug text-[#F8FAFC] max-w-md">
            Stop digging through old repositories to find that one working snippet.
          </p>
          <p className="mt-3 text-sm text-[#CBD5E1] max-w-md">
            Centralize your SQL queries, React hooks, shell commands, and helper scripts with
            instant filtering and syntax highlighting.
          </p>
        </div>
      </div>
    </div>
  );
}
