const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3004';

const RECENT_KEY = 'subsearch:recent-queries';
const MAX_RECENT = 8;

export type Suggestion = {
  /** stable key for react + aria-activedescendant */
  id: string;
  kind: 'recent' | 'post';
  /** what lands in the search box when picked */
  text: string;
  /** small right-hand label, e.g. r/sideprojects */
  hint?: string;
};

export type SearchHit = {
  id: string;
  title: string;
  url: string;
  score: number;
  author: string;
  subreddit: string;
  numComments: number;
  distance?: number;
};

export async function searchPosts(
  query: string,
  limit: number,
  signal?: AbortSignal
): Promise<SearchHit[]> {
  const res = await fetch(`${API_URL}/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, limit }),
    signal,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'search failed');
  return data.results || [];
}

/**
 * Titles of the closest posts, used as completions for a half-typed query.
 * Failures are swallowed — a broken suggestion lookup should never block typing.
 */
export async function fetchPostSuggestions(
  query: string,
  signal?: AbortSignal
): Promise<Suggestion[]> {
  const hits = await searchPosts(query, 6, signal);
  return hits.map((hit) => ({
    id: `post:${hit.id}`,
    kind: 'post' as const,
    text: hit.title,
    hint: hit.subreddit ? `r/${hit.subreddit}` : undefined,
  }));
}

export function loadRecentQueries(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((q): q is string => typeof q === 'string').slice(0, MAX_RECENT);
  } catch {
    return [];
  }
}

/** Most recent first, case-insensitively de-duped. Returns the new list. */
export function saveRecentQuery(query: string): string[] {
  const trimmed = query.trim();
  if (!trimmed) return loadRecentQueries();

  const next = [
    trimmed,
    ...loadRecentQueries().filter((q) => q.toLowerCase() !== trimmed.toLowerCase()),
  ].slice(0, MAX_RECENT);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* storage full or blocked — recents are best-effort */
    }
  }
  return next;
}

export function clearRecentQueries(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECENT_KEY);
  } catch {
    /* ignore */
  }
}

/** Recents that match what's typed so far, newest first. */
export function matchRecent(recent: string[], query: string, limit: number): Suggestion[] {
  const needle = query.trim().toLowerCase();
  return recent
    .filter((q) => !needle || (q.toLowerCase().includes(needle) && q.toLowerCase() !== needle))
    .slice(0, limit)
    .map((q, i) => ({ id: `recent:${i}:${q}`, kind: 'recent' as const, text: q }));
}

/** Splits `text` around the first case-insensitive occurrence of `query`. */
export function highlightParts(
  text: string,
  query: string
): { before: string; match: string; after: string } {
  const needle = query.trim();
  if (!needle) return { before: text, match: '', after: '' };

  const at = text.toLowerCase().indexOf(needle.toLowerCase());
  if (at === -1) return { before: text, match: '', after: '' };

  return {
    before: text.slice(0, at),
    match: text.slice(at, at + needle.length),
    after: text.slice(at + needle.length),
  };
}
