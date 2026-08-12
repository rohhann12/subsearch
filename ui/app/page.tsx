"use client";

import { useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3004";

type SearchHit = {
  id: string;
  title?: string;
  url?: string;
  document?: string;
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[]>([]);
  const [loading, setLoading] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/search`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, limit: 10 }),
      });
      const data = await res.json();
      setResults(data.results ?? []);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen flex-col items-center gap-8 px-6 py-24">
      <h1 className="text-3xl font-semibold">SubSearch</h1>

      <form onSubmit={handleSearch} className="flex w-full max-w-xl gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Reddit by concept..."
          className="flex-1 rounded border border-neutral-700 bg-neutral-900 px-4 py-2 outline-none focus:border-neutral-400"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded bg-neutral-100 px-4 py-2 font-medium text-neutral-900 disabled:opacity-50"
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </form>

      <ul className="flex w-full max-w-xl flex-col gap-3">
        {results.map((hit) => (
          <li
            key={hit.id}
            className="rounded border border-neutral-800 p-4 text-sm"
          >
            <p className="font-medium">{hit.title ?? hit.id}</p>
            {hit.document && (
              <p className="mt-1 text-neutral-400">{hit.document}</p>
            )}
          </li>
        ))}
      </ul>

      <footer className="mt-auto pt-8 text-sm text-neutral-500">
        Powered by SubSearch
      </footer>
    </main>
  );
}
