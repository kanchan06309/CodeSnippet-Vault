import { useEffect, useState, type FormEvent } from 'react';
import { Download, LogOut, Save } from 'lucide-react';
import { downloadSnippetsExport, updateProfile } from '../lib/api.ts';
import { formatFullDate, SUPPORTED_LANGUAGES } from '../lib/languages.ts';
import type { UserProfile } from '../types/vault.ts';

interface SettingsPageProps {
  profile: UserProfile | null;
  userEmail: string;
  onProfileUpdated: (profile: UserProfile) => void;
  onLogout: () => void;
  onToast: (kind: 'success' | 'error', text: string) => void;
}

const DEFAULT_AVATAR = '/src/assets/images/avatar_developer_default_1797857529738.jpg';

export function SettingsPage({
  profile,
  userEmail,
  onProfileUpdated,
  onLogout,
  onToast,
}: SettingsPageProps) {
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [defaultLanguage, setDefaultLanguage] = useState('typescript');
  const [editorFontSize, setEditorFontSize] = useState(14);
  const [editorTabSize, setEditorTabSize] = useState(2);

  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || userEmail.split('@')[0] || '');
    setBio(profile.bio || '');
    setDefaultLanguage(profile.defaultLanguage || 'typescript');
    setEditorFontSize(profile.editorFontSize || 14);
    setEditorTabSize(profile.editorTabSize === 4 ? 4 : 2);
  }, [profile, userEmail]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!displayName.trim()) {
      setError('Display name cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateProfile({
        displayName: displayName.trim(),
        bio: bio.trim(),
        defaultLanguage,
        editorFontSize,
        editorTabSize,
      });
      onProfileUpdated(updated);
      onToast('success', 'Settings saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      await downloadSnippetsExport();
      onToast('success', 'Library exported as JSON');
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const avatarSrc = profile?.avatarUrl || DEFAULT_AVATAR;

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F8FAFC] sm:text-3xl">
          Profile and Settings
        </h1>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          Manage your developer profile, default editor behavior, and exported backups.
        </p>
      </div>

      {/* Account header */}
      <div className="flex flex-col gap-4 rounded-xl border border-white/[0.08] bg-[#111620] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <img
            src={avatarSrc}
            alt={displayName || userEmail}
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = DEFAULT_AVATAR;
            }}
            className="h-14 w-14 rounded-full object-cover bg-[#161D2B] shrink-0"
          />
          <div>
            <p className="font-display text-lg font-semibold text-[#F8FAFC]">
              {profile?.displayName || userEmail.split('@')[0] || 'Developer'}
            </p>
            <p className="text-sm text-[#94A3B8]">{userEmail}</p>
            {profile?.createdAt && (
              <p className="mt-0.5 text-xs text-[#64748B] tabular-nums">
                Member since {formatFullDate(profile.createdAt)}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-white/[0.1] px-4 py-2 text-sm font-medium text-[#CBD5E1] transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 whitespace-nowrap shrink-0 sm:self-auto"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign out</span>
        </button>
      </div>

      {/* Preferences form */}
      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-xl border border-white/[0.08] bg-[#111620] p-6"
      >
        <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
          Account & Editor Preferences
        </h2>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="settings-name" className="block text-xs font-medium text-[#CBD5E1]">
              Display name
            </label>
            <input
              id="settings-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#0D111A] px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="settings-email" className="block text-xs font-medium text-[#CBD5E1]">
              Email address
            </label>
            <input
              id="settings-email"
              type="email"
              value={userEmail}
              disabled
              className="mt-1.5 w-full rounded-lg border border-white/[0.06] bg-[#0B0E14] px-3.5 py-2.5 text-sm text-[#64748B] cursor-not-allowed"
            />
          </div>
        </div>

        <div>
          <label htmlFor="settings-bio" className="block text-xs font-medium text-[#CBD5E1]">
            Short bio <span className="font-normal text-[#64748B]">(optional)</span>
          </label>
          <textarea
            id="settings-bio"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Full-stack engineer focused on TypeScript and PostgreSQL."
            className="mt-1.5 w-full resize-none rounded-lg border border-white/[0.1] bg-[#0D111A] px-3.5 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#475569] focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        <div className="grid gap-5 border-t border-white/[0.07] pt-5 sm:grid-cols-3">
          <div>
            <label htmlFor="settings-lang" className="block text-xs font-medium text-[#CBD5E1]">
              Default language
            </label>
            <select
              id="settings-lang"
              value={defaultLanguage}
              onChange={(e) => setDefaultLanguage(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#0D111A] px-3 py-2.5 text-sm text-[#F8FAFC] focus:border-[#3B82F6] focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="settings-font" className="block text-xs font-medium text-[#CBD5E1]">
              Code font size
            </label>
            <select
              id="settings-font"
              value={editorFontSize}
              onChange={(e) => setEditorFontSize(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#0D111A] px-3 py-2.5 text-sm text-[#F8FAFC] tabular-nums focus:border-[#3B82F6] focus:outline-none"
            >
              {[12, 13, 14, 15, 16, 18].map((size) => (
                <option key={size} value={size}>
                  {size}px
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="settings-tab" className="block text-xs font-medium text-[#CBD5E1]">
              Tab indentation
            </label>
            <select
              id="settings-tab"
              value={editorTabSize}
              onChange={(e) => setEditorTabSize(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#0D111A] px-3 py-2.5 text-sm text-[#F8FAFC] tabular-nums focus:border-[#3B82F6] focus:outline-none"
            >
              <option value={2}>2 spaces</option>
              <option value={4}>4 spaces</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end border-t border-white/[0.07] pt-5">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </div>
      </form>

      {/* Data export */}
      <div className="flex flex-col gap-4 rounded-xl border border-white/[0.08] bg-[#111620] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F8FAFC]">Export library</h2>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Download all your saved snippets, descriptions, and tags as a portable JSON file.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleExport()}
          disabled={exporting}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-white/[0.12] px-4 py-2.5 text-sm font-medium text-[#E2E8F0] transition-colors hover:bg-white/[0.05] disabled:opacity-60 whitespace-nowrap shrink-0 sm:self-auto"
        >
          <Download className="h-4 w-4" />
          <span>{exporting ? 'Exporting...' : 'Export JSON'}</span>
        </button>
      </div>
    </div>
  );
}
