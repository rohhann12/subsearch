"use client";

import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3004";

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
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Hit[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_URL}/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, limit: 10 }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
      setResults(data.results ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setResults(null);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="mb-2 text-3xl font-semibold">SubSearch</h1>
      <p className="mb-8 text-neutral-400">Type a concept, get back relevant Reddit posts.</p>

      <form onSubmit={search} className="mb-8 flex gap-2">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="indie hackers building in public"
          className="flex-1 rounded-md border border-neutral-800 bg-neutral-900 px-3 py-2 outline-none focus:border-neutral-600"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-neutral-100 px-4 py-2 font-medium text-neutral-900 disabled:opacity-50"
        >
          {loading ? "Searching…" : "Search"}
        </button>
      </form>

      {error && <p className="mb-4 text-red-400">{error}</p>}

      {results && results.length === 0 && <p className="text-neutral-400">No results.</p>}

      <ul className="space-y-3">
        {results?.map((r) => (
          <li key={r.id} className="rounded-md border border-neutral-800 bg-neutral-900 p-4">
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">
              {r.title ?? r.id}
            </a>
            <div className="mt-1 text-sm text-neutral-500">
              {r.subreddit && <>r/{r.subreddit} · </>}
              {r.author && <>u/{r.author} · </>}
              {r.score ?? 0} points · {r.numComments ?? 0} comments
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
