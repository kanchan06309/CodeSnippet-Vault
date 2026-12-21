import { authFetch } from './firebase.ts';
import type {
  DashboardStats,
  ProfileUpdatePayload,
  SnippetItem,
  SnippetPayload,
  TagSummary,
  UserProfile,
} from '../types/vault.ts';

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // Ignore non-JSON error body
    }
    throw new Error(message);
  }
  return (await res.json()) as T;
}

export async function fetchProfile(): Promise<UserProfile> {
  const res = await authFetch('/api/profile');
  const data = await handleResponse<{ profile: UserProfile }>(res);
  return data.profile;
}

export async function updateProfile(payload: ProfileUpdatePayload): Promise<UserProfile> {
  const res = await authFetch('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<{ profile: UserProfile }>(res);
  return data.profile;
}

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const res = await authFetch('/api/stats');
  return handleResponse<DashboardStats>(res);
}

export async function fetchTags(): Promise<TagSummary[]> {
  const res = await authFetch('/api/tags');
  const data = await handleResponse<{ tags: TagSummary[] }>(res);
  return data.tags;
}

export async function fetchSnippets(filters?: {
  search?: string;
  language?: string;
  favorite?: boolean;
  tag?: string;
}): Promise<SnippetItem[]> {
  const params = new URLSearchParams();
  if (filters?.search?.trim()) params.set('search', filters.search.trim());
  if (filters?.language && filters.language !== 'all') params.set('language', filters.language);
  if (filters?.favorite) params.set('favorite', 'true');
  if (filters?.tag?.trim()) params.set('tag', filters.tag.trim());

  const query = params.toString();
  const res = await authFetch(`/api/snippets${query ? `?${query}` : ''}`);
  const data = await handleResponse<{ snippets: SnippetItem[] }>(res);
  return data.snippets;
}

export async function fetchSnippetById(id: number): Promise<SnippetItem> {
  const res = await authFetch(`/api/snippets/${id}`);
  const data = await handleResponse<{ snippet: SnippetItem }>(res);
  return data.snippet;
}

export async function createSnippet(payload: SnippetPayload): Promise<SnippetItem> {
  const res = await authFetch('/api/snippets', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<{ snippet: SnippetItem }>(res);
  return data.snippet;
}

export async function updateSnippet(id: number, payload: SnippetPayload): Promise<SnippetItem> {
  const res = await authFetch(`/api/snippets/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  const data = await handleResponse<{ snippet: SnippetItem }>(res);
  return data.snippet;
}

export async function toggleSnippetFavorite(id: number, isFavorite?: boolean): Promise<SnippetItem> {
  const res = await authFetch(`/api/snippets/${id}/favorite`, {
    method: 'PATCH',
    body: JSON.stringify(typeof isFavorite === 'boolean' ? { isFavorite } : {}),
  });
  const data = await handleResponse<{ snippet: SnippetItem }>(res);
  return data.snippet;
}

export async function deleteSnippet(id: number): Promise<void> {
  const res = await authFetch(`/api/snippets/${id}`, { method: 'DELETE' });
  await handleResponse<{ deleted: boolean }>(res);
}

export async function downloadSnippetsExport(): Promise<void> {
  const res = await authFetch('/api/export');
  if (!res.ok) {
    throw new Error('Failed to export snippets');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `codesnippet-vault-export-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
