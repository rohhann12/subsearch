'use client';

import { useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3004';

type Hit = {
  id: string;
  title?: string;
  url?: string;
  score?: number;
  author?: string;
  subreddit?: string;
  numComments?: number;
  distance?: number;
};

export default function Home() {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError('');

    try {
      const res = await fetch(`${API_URL}/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, limit: 10 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'search failed');
      setHits(data.results || []);
    } catch (err: any) {
      setError(err.message);
      setHits([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-16">
      <h1 className="text-2xl font-semibold">SubSearch</h1>
      <p className="mt-1 text-sm text-muted">
        semantic search for reddit — type a concept, not keywords.
      </p>

      <form onSubmit={search} className="mt-8 flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="indie hackers building in public"
          className="flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-muted"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md border border-border bg-surface px-4 py-2 text-sm disabled:opacity-50"
        >
          {loading ? '…' : 'search'}
        </button>
      </form>

      {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

      <ul className="mt-8 space-y-3">
        {hits.map((hit) => (
          <li
            key={hit.id}
            className="rounded-md border border-border bg-surface p-4"
          >
            <a
              href={hit.url}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium hover:underline"
            >
              {hit.title || hit.id}
            </a>
            <p className="mt-1 text-xs text-muted">
              r/{hit.subreddit} · {hit.score} pts · {hit.numComments} comments
              {typeof hit.distance === 'number' &&
                ` · ${hit.distance.toFixed(3)}`}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
