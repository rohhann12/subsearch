"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getStatus, search, type SearchHit } from "@/lib/api";
import IndexPanel from "./components/IndexPanel";
import ResultCard from "./components/ResultCard";

const EXAMPLES = [
  "indie hackers building in public",
  "burnout after launching",
  "how people found their first users",
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchHit[] | null>(null);
  const [searchedFor, setSearchedFor] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [count, setCount] = useState<number | null>(null);
  const [showIndexer, setShowIndexer] = useState(false);

  const inFlight = useRef<AbortController | null>(null);

  const refreshStatus = useCallback(() => {
    getStatus()
      .then((s) => setCount(s.count))
      .catch(() => setCount(null));
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  // Abort any still-open search when the page unmounts.
  useEffect(() => () => inFlight.current?.abort(), []);

  const runSearch = useCallback(async (raw: string) => {
    const q = raw.trim();
    if (!q) return;

    // Supersede the previous request so slow responses can't overwrite fast ones.
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;

    setSearching(true);
    setError(null);
    setSearchedFor(q);

    try {
      const hits = await search(q, 10, controller.signal);
      setResults(hits);
    } catch (err) {
      if (controller.signal.aborted) return;
      setError(err instanceof Error ? err.message : "Search failed");
      setResults(null);
    } finally {
      if (!controller.signal.aborted) setSearching(false);
    }
  }, []);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    runSearch(query);
  }

  function runExample(example: string) {
    setQuery(example);
    runSearch(example);
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            Sub<span className="text-accent">Search</span>
          </h1>
          <p className="text-muted mt-2 text-sm leading-relaxed">
            Semantic search for reddit. Type a concept — not keywords.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowIndexer((v) => !v)}
          className="border-line text-muted hover:border-accent/40 hover:text-ink shrink-0 rounded-lg border px-3 py-1.5 text-xs transition-colors"
          aria-expanded={showIndexer}
        >
          {count === null
            ? "Backend offline"
            : `${count.toLocaleString()} indexed`}
        </button>
      </header>

      {showIndexer && (
        <div className="mt-6">
          <IndexPanel onIndexed={refreshStatus} />
        </div>
      )}

      <form onSubmit={submit} className="mt-8">
        <div className="border-line bg-surface focus-within:border-accent/60 flex items-center gap-3 rounded-xl border px-4 transition-colors">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            className="text-muted size-4 shrink-0"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>

          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="what are you looking for?"
            aria-label="Search query"
            autoFocus
            className="placeholder:text-muted/60 w-full bg-transparent py-3.5 text-[15px] outline-none"
          />

          <button
            type="submit"
            disabled={searching || !query.trim()}
            className="bg-accent hover:bg-accent/90 text-canvas my-2 shrink-0 rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40"
          >
            {searching ? "…" : "Search"}
          </button>
        </div>
      </form>

      {!results && !error && !searching && (
        <div className="mt-6 flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => runExample(example)}
              className="border-line text-muted hover:border-accent/40 hover:text-ink rounded-full border px-3 py-1.5 text-xs transition-colors"
            >
              {example}
            </button>
          ))}
        </div>
      )}

      <section className="mt-8">
        {error && (
          <p
            className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-400"
            role="alert"
          >
            {error}
          </p>
        )}

        {searching && (
          <p className="text-muted text-sm">Searching for “{searchedFor}”…</p>
        )}

        {!searching && results && results.length === 0 && (
          <p className="text-muted text-sm">
            Nothing matched “{searchedFor}”.{" "}
            {count === 0
              ? "The index is empty — index a subreddit first."
              : "Try a broader concept."}
          </p>
        )}

        {!searching && results && results.length > 0 && (
          <>
            <p className="text-muted mb-4 text-xs">
              {results.length} result{results.length === 1 ? "" : "s"} for “
              {searchedFor}”
            </p>
            <ul className="space-y-3">
              {results.map((hit, i) => (
                <ResultCard key={hit.id} hit={hit} rank={i + 1} />
              ))}
            </ul>
          </>
        )}
      </section>
    </main>
  );
}
