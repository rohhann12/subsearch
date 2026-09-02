/**
 * Thin client for the SubSearch Express backend (see backend/src/api/index.ts).
 *
 * The browser talks to the backend directly — it is published on the host and
 * sends permissive CORS headers — so every call here runs client-side.
 */

declare global {
  interface Window {
    __SUBSEARCH_ENV__?: { apiUrl?: string };
  }
}

const DEFAULT_API_URL = "http://localhost:3004";

/**
 * docker-compose passes NEXT_PUBLIC_API_URL as a *runtime* env var, but Next
 * inlines NEXT_PUBLIC_* at build time. layout.tsx re-publishes the runtime
 * value on `window`, so prefer that and fall back to the inlined/default one.
 */
export function apiUrl(): string {
  const runtime =
    typeof window !== "undefined" ? window.__SUBSEARCH_ENV__?.apiUrl : undefined;
  const base = runtime || process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_URL;
  return base.replace(/\/+$/, "");
}

export interface SearchHit {
  id: string;
  title?: string;
  url?: string;
  score?: number;
  author?: string;
  subreddit?: string;
  numComments?: number;
  /** Unix timestamp in seconds (reddit's created_utc). */
  createdAt?: number;
  document?: string;
  distance?: number;
}

export interface IndexStatus {
  indexed: boolean;
  count: number;
}

/** Unwrap a backend response, surfacing its `{ error }` body when present. */
async function unwrap<T>(res: Response): Promise<T> {
  const body = await res.json().catch(() => null);

  if (!res.ok) {
    const message =
      body && typeof body.error === "string"
        ? body.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }

  if (body === null) {
    throw new Error("Backend returned a malformed response");
  }

  return body as T;
}

/** Turn fetch's opaque "Failed to fetch" into something actionable. */
function unreachable(err: unknown): never {
  if (err instanceof TypeError) {
    throw new Error(`Can't reach the backend at ${apiUrl()}. Is it running?`);
  }
  throw err;
}

export async function getStatus(signal?: AbortSignal): Promise<IndexStatus> {
  try {
    return await unwrap<IndexStatus>(
      await fetch(`${apiUrl()}/status`, { signal })
    );
  } catch (err) {
    unreachable(err);
  }
}

export async function search(
  query: string,
  limit = 10,
  signal?: AbortSignal
): Promise<SearchHit[]> {
  try {
    const body = await unwrap<{ results?: SearchHit[] }>(
      await fetch(`${apiUrl()}/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, limit }),
        signal,
      })
    );
    return body.results ?? [];
  } catch (err) {
    unreachable(err);
  }
}

export async function indexSubreddit(
  subreddit: string,
  limit = 50,
  signal?: AbortSignal
): Promise<number> {
  // NB: the backend reads `req.query.subreddits` (plural), not `subreddit`.
  const params = new URLSearchParams({
    subreddits: subreddit,
    limit: String(limit),
  });

  try {
    const body = await unwrap<{ indexed?: number }>(
      await fetch(`${apiUrl()}/index?${params}`, { signal })
    );
    return body.indexed ?? 0;
  } catch (err) {
    unreachable(err);
  }
}
