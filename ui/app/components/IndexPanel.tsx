"use client";

import { useState } from "react";
import { indexSubreddit } from "@/lib/api";

export default function IndexPanel({ onIndexed }: { onIndexed: () => void }) {
  const [subreddit, setSubreddit] = useState("sideprojects");
  const [limit, setLimit] = useState(50);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();

    const name = subreddit.trim().replace(/^\/?r\//, "");
    if (!name || busy) return;

    setBusy(true);
    setMessage(null);
    setError(null);

    try {
      const count = await indexSubreddit(name, limit);
      setMessage(`Indexed ${count} post${count === 1 ? "" : "s"} from r/${name}.`);
      onIndexed();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Indexing failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="border-line bg-surface rounded-xl border p-5">
      <h2 className="text-sm font-medium">Index a subreddit</h2>
      <p className="text-muted mt-1 text-xs leading-relaxed">
        Pulls the newest posts from reddit, embeds them, and stores them in
        ChromaDB. Run this before your first search.
      </p>

      <form onSubmit={submit} className="mt-4 flex flex-wrap items-center gap-2">
        <div className="border-line bg-canvas focus-within:border-accent/50 flex min-w-52 flex-1 items-center rounded-lg border px-3 transition-colors">
          <span className="text-muted text-sm select-none">r/</span>
          <input
            value={subreddit}
            onChange={(e) => setSubreddit(e.target.value)}
            placeholder="sideprojects"
            aria-label="Subreddit name"
            className="placeholder:text-muted/60 w-full bg-transparent py-2 text-sm outline-none"
          />
        </div>

        <label className="border-line bg-canvas focus-within:border-accent/50 flex items-center gap-2 rounded-lg border px-3 transition-colors">
          <span className="text-muted text-xs whitespace-nowrap">limit</span>
          <input
            type="number"
            min={1}
            max={100}
            value={limit}
            onChange={(e) => setLimit(Math.max(1, Number(e.target.value) || 1))}
            className="w-16 bg-transparent py-2 text-sm tabular-nums outline-none"
          />
        </label>

        <button
          type="submit"
          disabled={busy || !subreddit.trim()}
          className="bg-accent hover:bg-accent/90 text-canvas rounded-lg px-4 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? "Indexing…" : "Index"}
        </button>
      </form>

      {message && (
        <p className="text-accent mt-3 text-xs" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-3 text-xs text-red-400" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
