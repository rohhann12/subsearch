"use client";

import { FILTERS, type Filter } from "./types";

export function TodoFilters({
  value,
  onChange,
}: {
  value: Filter;
  onChange: (filter: Filter) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Filter todos"
      className="flex gap-1 rounded-lg bg-black/[.04] p-1 dark:bg-white/[.06]"
    >
      {FILTERS.map((filter) => {
        const selected = filter.value === value;
        return (
          <button
            key={filter.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(filter.value)}
            className={`h-8 rounded-md px-3 text-sm font-medium transition-colors ${
              selected
                ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-800 dark:text-zinc-50"
                : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            }`}
          >
            {filter.label}
          </button>
        );
      })}
    </div>
  );
}
