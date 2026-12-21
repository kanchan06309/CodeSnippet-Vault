import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { ArrowLeft, Plus, Save, Star, X } from 'lucide-react';
import { createSnippet, fetchSnippetById, fetchTags, updateSnippet } from '../lib/api.ts';
import { SUPPORTED_LANGUAGES } from '../lib/languages.ts';
import type { TagSummary, UserProfile } from '../types/vault.ts';
import { CodeEditor } from '../components/CodeEditor.tsx';

interface SnippetEditorPageProps {
  snippetId?: number;
  profile: UserProfile | null;
  onNavigate: (path: string) => void;
  onToast: (kind: 'success' | 'error', text: string) => void;
}

export function SnippetEditorPage({
  snippetId,
  profile,
  onNavigate,
  onToast,
}: SnippetEditorPageProps) {
  const isEditing = typeof snippetId === 'number';

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [language, setLanguage] = useState(profile?.defaultLanguage || 'typescript');
  const [code, setCode] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);

  const [existingTags, setExistingTags] = useState<TagSummary[]>([]);
  const [loading, setLoading] = useState(isEditing);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ title?: string; code?: string }>({});

  useEffect(() => {
    void fetchTags()
      .then(setExistingTags)
      .catch(() => setExistingTags([]));
  }, []);

  useEffect(() => {
    if (!isEditing) {
      if (profile?.defaultLanguage) {
        setLanguage(profile.defaultLanguage);
      }
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    void fetchSnippetById(snippetId)
      .then((snippet) => {
        if (cancelled) return;
        setTitle(snippet.title);
        setDescription(snippet.description);
        setLanguage(snippet.language);
        setCode(snippet.code);
        setTags(snippet.tags);
        setIsFavorite(snippet.isFavorite);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to load snippet for editing.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEditing, snippetId, profile?.defaultLanguage]);

  const addTag = (raw: string) => {
    const cleaned = raw
      .trim()
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\-_+.]/g, '')
      .slice(0, 32);
    if (!cleaned) return;
    if (tags.includes(cleaned)) {
      setTagInput('');
      return;
    }
    if (tags.length >= 12) {
      onToast('error', 'Maximum of 12 tags per snippet');
      return;
    }
    setTags((prev) => [...prev, cleaned]);
    setTagInput('');
  };

  const handleTagKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const nextFieldErrors: { title?: string; code?: string } = {};
    if (!title.trim()) nextFieldErrors.title = 'Please give your snippet a clear title.';
    if (!code.trim()) nextFieldErrors.code = 'Please enter the snippet code content.';

    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) return;

    // Include any pending typed tag if user clicked Save directly
    const finalTags = [...tags];
    const pendingTag = tagInput
      .trim()
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9\-_+.]/g, '')
      .slice(0, 32);
    if (pendingTag && !finalTags.includes(pendingTag) && finalTags.length < 12) {
      finalTags.push(pendingTag);
    }

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        language,
        code,
        tags: finalTags,
        isFavorite,
      };

      const saved = isEditing
        ? await updateSnippet(snippetId, payload)
        : await createSnippet(payload);

      onToast('success', isEditing ? 'Snippet updated' : 'Snippet saved to your vault');
      onNavigate(`/snippets/${saved.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save snippet.');
    } finally {
      setSaving(false);
    }
  };

  const suggestedTags = existingTags.filter((item) => !tags.includes(item.name)).slice(0, 8);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-9 w-56 animate-pulse rounded-lg bg-[#111620]" />
        <div className="h-[520px] animate-pulse rounded-xl border border-white/[0.08] bg-[#111620]" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <button
            type="button"
            onClick={() => onNavigate(isEditing ? `/snippets/${snippetId}` : '/snippets')}
            className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] transition-colors hover:text-[#F8FAFC]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{isEditing ? 'Back to snippet' : 'Back to library'}</span>
          </button>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F8FAFC] sm:text-3xl">
            {isEditing ? 'Edit Snippet' : 'Add New Snippet'}
          </h1>
        </div>

        <div className="flex items-center gap-3 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setIsFavorite((prev) => !prev)}
            className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              isFavorite
                ? 'border-amber-400/40 bg-amber-400/10 text-amber-300'
                : 'border-white/[0.1] bg-[#111620] text-[#CBD5E1] hover:bg-[#161D2B]'
            }`}
          >
            <Star className={`h-4 w-4 ${isFavorite ? 'fill-amber-400 text-amber-400' : ''}`} />
            <span>{isFavorite ? 'Favorited' : 'Favorite'}</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving...' : isEditing ? 'Update Snippet' : 'Save Snippet'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-5 py-3.5 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Title & Language row */}
        <div className="lg:col-span-8">
          <label htmlFor="snippet-title" className="block text-xs font-medium text-[#CBD5E1]">
            Title
          </label>
          <input
            id="snippet-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (fieldErrors.title) setFieldErrors((prev) => ({ ...prev, title: undefined }));
            }}
            placeholder="e.g., Debounced Search Hook"
            className={`mt-1.5 w-full rounded-lg border bg-[#111620] px-4 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#475569] transition-colors focus:outline-none ${
              fieldErrors.title
                ? 'border-rose-500/60 focus:border-rose-400'
                : 'border-white/[0.1] focus:border-[#3B82F6]'
            }`}
          />
          {fieldErrors.title && (
            <p className="mt-1.5 text-xs text-rose-300">{fieldErrors.title}</p>
          )}
        </div>

        <div className="lg:col-span-4">
          <label htmlFor="snippet-language" className="block text-xs font-medium text-[#CBD5E1]">
            Programming language
          </label>
          <select
            id="snippet-language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-white/[0.1] bg-[#111620] px-3.5 py-2.5 text-sm text-[#F8FAFC] transition-colors focus:border-[#3B82F6] focus:outline-none"
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {lang.label}
              </option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div className="lg:col-span-12">
          <label htmlFor="snippet-description" className="block text-xs font-medium text-[#CBD5E1]">
            Description <span className="font-normal text-[#64748B]">(optional)</span>
          </label>
          <textarea
            id="snippet-description"
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Brief note on what this snippet does or when to reuse it."
            className="mt-1.5 w-full resize-y rounded-lg border border-white/[0.1] bg-[#111620] px-4 py-2.5 text-sm text-[#F8FAFC] placeholder:text-[#475569] transition-colors focus:border-[#3B82F6] focus:outline-none"
          />
        </div>

        {/* Code editor */}
        <div className="lg:col-span-12">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-[#CBD5E1]">Code</span>
            <span className="text-xs text-[#64748B] font-mono tabular-nums">
              {code.split('\n').length} lines · Tab = {profile?.editorTabSize ?? 2} spaces
            </span>
          </div>
          <CodeEditor
            value={code}
            onChange={(next) => {
              setCode(next);
              if (fieldErrors.code) setFieldErrors((prev) => ({ ...prev, code: undefined }));
            }}
            language={language}
            fontSize={profile?.editorFontSize ?? 14}
            tabSize={profile?.editorTabSize ?? 2}
            hasError={Boolean(fieldErrors.code)}
          />
          {fieldErrors.code && (
            <p className="mt-1.5 text-xs text-rose-300">{fieldErrors.code}</p>
          )}
        </div>

        {/* Tags */}
        <div className="lg:col-span-12">
          <label htmlFor="snippet-tags" className="block text-xs font-medium text-[#CBD5E1]">
            Tags <span className="font-normal text-[#64748B]">(press Enter or comma to add)</span>
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-lg border border-white/[0.1] bg-[#111620] px-3 py-2 focus-within:border-[#3B82F6]">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-md bg-white/[0.06] px-2.5 py-1 text-xs text-[#E2E8F0]"
              >
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => setTags((prev) => prev.filter((item) => item !== tag))}
                  aria-label={`Remove tag ${tag}`}
                  className="text-[#64748B] hover:text-[#F8FAFC]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <input
              id="snippet-tags"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={handleTagKeyDown}
              placeholder={tags.length === 0 ? 'react, hooks, auth, postgres...' : 'Add tag...'}
              className="min-w-[160px] flex-1 bg-transparent py-1 text-sm text-[#F8FAFC] placeholder:text-[#475569] focus:outline-none"
            />
            {tagInput.trim() && (
              <button
                type="button"
                onClick={() => addTag(tagInput)}
                className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2.5 py-1 text-xs font-medium text-[#CBD5E1] hover:bg-white/[0.12]"
              >
                <Plus className="h-3 w-3" />
                <span>Add</span>
              </button>
            )}
          </div>

          {suggestedTags.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#64748B]">Existing tags:</span>
              {suggestedTags.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addTag(item.name)}
                  className="text-xs text-[#94A3B8] transition-colors hover:text-[#60A5FA]"
                >
                  +#{item.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom action row */}
      <div className="flex items-center justify-end gap-3 border-t border-white/[0.07] pt-5">
        <button
          type="button"
          onClick={() => onNavigate(isEditing ? `/snippets/${snippetId}` : '/snippets')}
          className="rounded-lg border border-white/[0.1] px-4 py-2 text-sm font-medium text-[#CBD5E1] transition-colors hover:bg-white/[0.05]"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#2563EB] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Save Snippet'}</span>
        </button>
      </div>
    </form>
  );
}
