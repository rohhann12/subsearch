"use client";

import { useMemo, useState } from "react";
import { TodoFilters } from "./todo-filters";
import { TodoForm } from "./todo-form";
import { TodoItem } from "./todo-item";
import { filterTodos, type Filter } from "./types";
import { useTodos } from "./use-todos";

const EMPTY_MESSAGE: Record<Filter, string> = {
  all: "Nothing here yet. Add your first todo above.",
  active: "No active todos — you're all caught up.",
  completed: "Nothing completed yet.",
};

export function TodoApp() {
  const {
    todos,
    hydrated,
    addTodo,
    toggleTodo,
    editTodo,
    removeTodo,
    clearCompleted,
    toggleAll,
  } = useTodos();
  const [filter, setFilter] = useState<Filter>("all");

  const visible = useMemo(() => filterTodos(todos, filter), [todos, filter]);
  const remaining = todos.filter((todo) => !todo.completed).length;
  const completed = todos.length - remaining;

  return (
    <section className="w-full rounded-2xl border border-black/[.08] bg-white p-6 shadow-sm dark:border-white/[.12] dark:bg-zinc-950">
      <header className="mb-5 flex items-baseline justify-between gap-4">
        <h1 className="text-2xl font-semibold tracking-tight">Todos</h1>
        <p
          className="text-sm text-zinc-500 dark:text-zinc-400"
          aria-live="polite"
        >
          {hydrated
            ? `${remaining} ${remaining === 1 ? "task" : "tasks"} left`
            : " "}
        </p>
      </header>

      <TodoForm onAdd={addTodo} />

      <div className="mt-5 flex items-center justify-between gap-3">
        <TodoFilters value={filter} onChange={setFilter} />
        <button
          type="button"
          onClick={toggleAll}
          disabled={todos.length === 0}
          className="rounded-md px-2 py-1 text-sm text-zinc-500 transition-colors hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          Toggle all
        </button>
      </div>

      {!hydrated ? (
        <p className="py-10 text-center text-sm text-zinc-400 dark:text-zinc-600">
          Loading your todos…
        </p>
      ) : visible.length === 0 ? (
        <p className="py-10 text-center text-sm text-zinc-400 dark:text-zinc-500">
          {EMPTY_MESSAGE[filter]}
        </p>
      ) : (
        <ul className="mt-3">
          {visible.map((todo) => (
            <TodoItem
              key={todo.id}
              todo={todo}
              onToggle={toggleTodo}
              onEdit={editTodo}
              onRemove={removeTodo}
            />
          ))}
        </ul>
      )}

      {hydrated && todos.length > 0 && (
        <footer className="mt-4 flex items-center justify-between gap-4 border-t border-black/[.06] pt-4 text-sm text-zinc-500 dark:border-white/[.08] dark:text-zinc-400">
          <span>
            {completed} of {todos.length} done
          </span>
          <button
            type="button"
            onClick={clearCompleted}
            disabled={completed === 0}
            className="rounded-md px-2 py-1 transition-colors hover:text-zinc-900 disabled:cursor-not-allowed disabled:opacity-40 dark:hover:text-zinc-100"
          >
            Clear completed
          </button>
        </footer>
      )}
    </section>
  );
}
