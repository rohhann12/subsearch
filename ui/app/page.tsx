"use client";

import { useState } from "react";

type SearchHit = {
  id: string;
  title?: string;
  url?: string;
  author?: string;
  subreddit?: string;
  score?: number;
  numComments?: number;
  document?: string;
  distance?: number;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3004";

export default function Home() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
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
      if (!res.ok) throw new Error(data.error ?? "Search failed");
      setResults(data.results ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center bg-black px-6 py-24 font-sans text-zinc-50">
      <main className="flex w-full max-w-2xl flex-col gap-8">
        <div className="flex flex-col gap-2 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">SubSearch</h1>
          <p className="text-zinc-400">
            semantic search for reddit — type a concept, get relevant posts.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="indie hackers building in public"
            className="flex-1 rounded-full border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm outline-none placeholder:text-zinc-500 focus:border-zinc-400"
          />
          <button
            type="submit"
            disabled={loading}
            className="rounded-full bg-zinc-50 px-6 py-3 text-sm font-medium text-black transition-colors hover:bg-zinc-300 disabled:opacity-50"
          >
            {loading ? "Searching…" : "Search"}
          </button>
        </form>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <ul className="flex flex-col gap-4">
          {results.map((hit) => (
            <li
              key={hit.id}
              className="rounded-xl border border-zinc-800 bg-zinc-950 p-4"
            >
              <a
                href={hit.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-zinc-50 hover:underline"
              >
                {hit.title ?? hit.id}
              </a>
              <p className="mt-1 text-xs text-zinc-500">
                r/{hit.subreddit} · u/{hit.author} · {hit.score} points
              </p>
            </li>
          ))}
        </ul>

        {!loading && !error && results.length === 0 && (
          <p className="text-center text-sm text-zinc-500">
            No results yet — try a search.
          </p>
        )}
      </main>
    </div>
  );
}
