"use client";

import { useState } from "react";

export function TodoForm({ onAdd }: { onAdd: (title: string) => void }) {
  const [title, setTitle] = useState("");
  const canSubmit = title.trim().length > 0;

  return (
    <form
      className="flex gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!canSubmit) return;
        onAdd(title);
        setTitle("");
      }}
    >
      <input
        name="title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="What needs doing?"
        aria-label="New todo"
        autoComplete="off"
        maxLength={200}
        className="h-11 flex-1 rounded-lg border border-black/10 bg-white px-3.5 text-base outline-none placeholder:text-zinc-400 focus:border-transparent focus:ring-2 focus:ring-zinc-900 dark:border-white/15 dark:bg-zinc-900 dark:placeholder:text-zinc-500 dark:focus:ring-zinc-100"
      />
      <button
        type="submit"
        disabled={!canSubmit}
        className="h-11 shrink-0 rounded-lg bg-zinc-900 px-5 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
      >
        Add
      </button>
    </form>
  );
}
