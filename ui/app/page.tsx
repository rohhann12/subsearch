'use client';

import { useCallback, useState } from 'react';
import SearchBox from './components/SearchBox';
import { saveRecentQuery, searchPosts, type SearchHit } from './lib/suggestions';

export default function Home() {
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recentsVersion, setRecentsVersion] = useState(0);

  const run = useCallback(async (raw: string) => {
    const q = raw.trim();
    if (!q) return;

    setLoading(true);
    setError('');

    try {
      const results = await searchPosts(q, 10);
      setHits(results);
      saveRecentQuery(q);
      setRecentsVersion((v) => v + 1);
    } catch (err: any) {
      setError(err.message);
      setHits([]);
    } finally {
      setLoading(false);
    }
  }, []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    run(query);
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-20">
      <h1 className="text-3xl font-semibold tracking-tight">SubSearch</h1>
      <p className="mt-2 text-sm text-muted">
        semantic search for reddit — type a concept, not keywords.
      </p>

      <form onSubmit={onSubmit} className="mt-8 flex gap-2">
        <SearchBox
          value={query}
          onChange={setQuery}
          onSearch={run}
          loading={loading}
          recentsVersion={recentsVersion}
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-accent px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          {loading ? '...' : 'search'}
        </button>
      </form>

      {error && <p className="mt-6 text-sm text-red-400">{error}</p>}

      <ul className="mt-10 space-y-3">
        {hits.map((hit) => (
          <li
            key={hit.id}
            className="rounded-md border border-border bg-surface p-4"
          >
            <a
              href={hit.url}
              target="_blank"
              rel="noreferrer"
              className="text-sm font-medium hover:text-accent"
            >
              {hit.title}
            </a>
            <p className="mt-1.5 text-xs text-muted">
              r/{hit.subreddit} · u/{hit.author} · {hit.score} pts ·{' '}
              {hit.numComments} comments
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
