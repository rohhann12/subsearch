"use client";

import { useRef, useState } from "react";
import type { Todo } from "./types";

export function TodoItem({
  todo,
  onToggle,
  onEdit,
  onRemove,
}: {
  todo: Todo;
  onToggle: (id: string) => void;
  onEdit: (id: string, title: string) => void;
  onRemove: (id: string) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(todo.title);
  // Escape sets this so the blur that follows doesn't save the discarded draft.
  const skipCommit = useRef(false);

  function startEditing() {
    setDraft(todo.title);
    setIsEditing(true);
  }

  function commit() {
    setIsEditing(false);
    if (draft.trim() !== todo.title) onEdit(todo.id, draft);
  }

  function cancel() {
    skipCommit.current = true;
    setDraft(todo.title);
    setIsEditing(false);
  }

  return (
    <li className="group flex items-center gap-3 border-b border-black/[.06] px-1 py-2.5 last:border-b-0 dark:border-white/[.08]">
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={() => onToggle(todo.id)}
        aria-label={`Mark "${todo.title}" as ${
          todo.completed ? "not done" : "done"
        }`}
        className="size-5 shrink-0 accent-zinc-900 dark:accent-zinc-100"
      />

      {isEditing ? (
        <input
          value={draft}
          autoFocus
          maxLength={200}
          aria-label="Edit todo"
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => {
            if (skipCommit.current) {
              skipCommit.current = false;
              return;
            }
            commit();
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") commit();
            if (event.key === "Escape") cancel();
          }}
          className="h-8 flex-1 rounded-md border border-black/10 bg-white px-2 text-base outline-none focus:border-transparent focus:ring-2 focus:ring-zinc-900 dark:border-white/15 dark:bg-zinc-900 dark:focus:ring-zinc-100"
        />
      ) : (
        <button
          type="button"
          onClick={startEditing}
          title="Click to edit"
          className={`flex-1 truncate text-left text-base transition-colors ${
            todo.completed
              ? "text-zinc-400 line-through dark:text-zinc-600"
              : "text-zinc-900 dark:text-zinc-100"
          }`}
        >
          {todo.title}
        </button>
      )}

      <button
        type="button"
        onClick={() => onRemove(todo.id)}
        aria-label={`Delete "${todo.title}"`}
        className="shrink-0 rounded-md px-2 py-1 text-sm text-zinc-400 opacity-0 transition hover:bg-black/[.04] hover:text-red-600 focus-visible:opacity-100 group-hover:opacity-100 dark:hover:bg-white/[.06] dark:hover:text-red-400"
      >
        Delete
      </button>
    </li>
  );
}
