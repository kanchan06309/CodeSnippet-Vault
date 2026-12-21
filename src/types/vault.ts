export interface UserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string;
  bio: string;
  defaultLanguage: string;
  editorFontSize: number;
  editorTabSize: number;
  avatarUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface SnippetItem {
  id: number;
  userId: number;
  title: string;
  description: string;
  language: string;
  code: string;
  isFavorite: boolean;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface TagSummary {
  id: number;
  name: string;
  count: number;
}

export interface LanguageStat {
  language: string;
  count: number;
}

export interface DashboardStats {
  totalSnippets: number;
  totalLanguages: number;
  favoriteSnippets: number;
  totalTags: number;
  languageBreakdown: LanguageStat[];
  recentSnippets: SnippetItem[];
}

export interface SnippetPayload {
  title: string;
  description: string;
  language: string;
  code: string;
  tags: string[];
  isFavorite: boolean;
}

export interface ProfileUpdatePayload {
  displayName: string;
  bio: string;
  defaultLanguage: string;
  editorFontSize: number;
  editorTabSize: number;
}
