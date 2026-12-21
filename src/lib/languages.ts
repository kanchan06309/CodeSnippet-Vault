export interface LanguageOption {
  value: string;
  label: string;
  extension: string;
  prismKey: string;
  color: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { value: 'typescript', label: 'TypeScript', extension: 'ts', prismKey: 'typescript', color: '#38BDF8' },
  { value: 'javascript', label: 'JavaScript', extension: 'js', prismKey: 'javascript', color: '#FACC15' },
  { value: 'tsx', label: 'TSX / React', extension: 'tsx', prismKey: 'tsx', color: '#60A5FA' },
  { value: 'jsx', label: 'JSX / React', extension: 'jsx', prismKey: 'jsx', color: '#67E8F9' },
  { value: 'python', label: 'Python', extension: 'py', prismKey: 'python', color: '#34D399' },
  { value: 'sql', label: 'SQL', extension: 'sql', prismKey: 'sql', color: '#F472B6' },
  { value: 'bash', label: 'Bash / Shell', extension: 'sh', prismKey: 'bash', color: '#A3E635' },
  { value: 'go', label: 'Go', extension: 'go', prismKey: 'go', color: '#22D3EE' },
  { value: 'rust', label: 'Rust', extension: 'rs', prismKey: 'rust', color: '#FB923C' },
  { value: 'java', label: 'Java', extension: 'java', prismKey: 'java', color: '#F87171' },
  { value: 'cpp', label: 'C++', extension: 'cpp', prismKey: 'cpp', color: '#818CF8' },
  { value: 'csharp', label: 'C#', extension: 'cs', prismKey: 'csharp', color: '#A78BFA' },
  { value: 'php', label: 'PHP', extension: 'php', prismKey: 'php', color: '#93C5FD' },
  { value: 'ruby', label: 'Ruby', extension: 'rb', prismKey: 'ruby', color: '#FB7185' },
  { value: 'swift', label: 'Swift', extension: 'swift', prismKey: 'swift', color: '#F97316' },
  { value: 'kotlin', label: 'Kotlin', extension: 'kt', prismKey: 'kotlin', color: '#C084FC' },
  { value: 'html', label: 'HTML', extension: 'html', prismKey: 'markup', color: '#FB923C' },
  { value: 'css', label: 'CSS', extension: 'css', prismKey: 'css', color: '#38BDF8' },
  { value: 'json', label: 'JSON', extension: 'json', prismKey: 'json', color: '#CBD5E1' },
  { value: 'yaml', label: 'YAML', extension: 'yml', prismKey: 'yaml', color: '#FDE047' },
  { value: 'markdown', label: 'Markdown', extension: 'md', prismKey: 'markdown', color: '#94A3B8' },
];

export const LANGUAGE_MAP = new Map(SUPPORTED_LANGUAGES.map((l) => [l.value, l]));

export function getLanguageInfo(value: string): LanguageOption {
  const normalized = value.toLowerCase().trim();
  return (
    LANGUAGE_MAP.get(normalized) ?? {
      value: normalized || 'plaintext',
      label: value || 'Plain Text',
      extension: 'txt',
      prismKey: 'javascript',
      color: '#94A3B8',
    }
  );
}

export function formatRelativeTime(isoDate: string | Date): string {
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatFullDate(isoDate: string | Date): string {
  const date = typeof isoDate === 'string' ? new Date(isoDate) : isoDate;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}
