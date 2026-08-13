'use client';

import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  clearRecentQueries,
  fetchPostSuggestions,
  highlightParts,
  loadRecentQueries,
  matchRecent,
  type Suggestion,
} from '../lib/suggestions';

const DEBOUNCE_MS = 250;
const MIN_QUERY_LENGTH = 2;
const MAX_RECENT_SHOWN = 3;

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSearch: (query: string) => void;
  loading: boolean;
  /** bumped by the parent after a search so recents re-read from storage */
  recentsVersion?: number;
};

export default function SearchBox({
  value,
  onChange,
  onSearch,
  loading,
  recentsVersion = 0,
}: Props) {
  const [open, setOpen] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [posts, setPosts] = useState<Suggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [pending, setPending] = useState(false);

  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  // query -> completions, so backspacing doesn't re-embed text we've already asked about
  const cacheRef = useRef<Map<string, Suggestion[]>>(new Map());

  useEffect(() => {
    setRecent(loadRecentQueries());
  }, [recentsVersion]);

  // debounced lookup — only while the menu is open, so picking a suggestion
  // doesn't immediately trigger another round-trip
  useEffect(() => {
    const trimmed = value.trim();

    if (!open || trimmed.length < MIN_QUERY_LENGTH) {
      abortRef.current?.abort();
      setPosts([]);
      setPending(false);
      return;
    }

    const cached = cacheRef.current.get(trimmed.toLowerCase());
    if (cached) {
      setPosts(cached);
      setPending(false);
      return;
    }

    setPending(true);
    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const results = await fetchPostSuggestions(trimmed, controller.signal);
        cacheRef.current.set(trimmed.toLowerCase(), results);
        setPosts(results);
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
        setPosts([]); // suggestions are a nicety; never surface their failures
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }, DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [value, open]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const suggestions = useMemo(() => {
    const fromRecent = matchRecent(recent, value, value.trim() ? MAX_RECENT_SHOWN : 5);
    const seen = new Set(fromRecent.map((s) => s.text.toLowerCase()));
    const fromPosts = posts.filter((s) => !seen.has(s.text.toLowerCase()));
    return [...fromRecent, ...fromPosts];
  }, [recent, posts, value]);

  // keep the highlight valid as the list changes underneath it
  useEffect(() => {
    setActiveIndex((i) => (i >= suggestions.length ? -1 : i));
  }, [suggestions.length]);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(e: MouseEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  useEffect(() => {
    if (activeIndex < 0) return;
    listRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const close = useCallback(() => {
    setOpen(false);
    setActiveIndex(-1);
  }, []);

  const submit = useCallback(
    (query: string) => {
      close();
      onSearch(query);
    },
    [close, onSearch]
  );

  const select = useCallback(
    (suggestion: Suggestion) => {
      onChange(suggestion.text);
      submit(suggestion.text);
      inputRef.current?.focus();
    },
    [onChange, submit]
  );

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Escape') {
      close();
      return;
    }

    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!open) {
        setOpen(true);
        return;
      }
      if (!suggestions.length) return;

      e.preventDefault();
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setActiveIndex((i) => {
        const next = i + delta;
        if (next < 0) return suggestions.length - 1;
        if (next >= suggestions.length) return 0;
        return next;
      });
      return;
    }

    if (e.key === 'Enter' && open && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      select(suggestions[activeIndex]);
    }
  }

  const expanded = open && suggestions.length > 0;
  const showClearRecents = !value.trim() && recent.length > 0;

  return (
    <div ref={rootRef} className="relative flex-1">
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder="indie hackers building in public"
        className="w-full rounded-md border border-border bg-surface px-4 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listboxId}
        aria-autocomplete="list"
        aria-activedescendant={
          expanded && activeIndex >= 0 ? suggestions[activeIndex].id : undefined
        }
        autoComplete="off"
        spellCheck={false}
      />

      {pending && !loading && (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">
          …
        </span>
      )}

      <ul
        ref={listRef}
        id={listboxId}
        role="listbox"
        aria-label="search suggestions"
        hidden={!expanded}
        className="absolute z-10 mt-1.5 max-h-72 w-full overflow-y-auto rounded-md border border-border bg-surface py-1 shadow-lg shadow-black/40"
      >
        {suggestions.map((suggestion, i) => {
          const { before, match, after } = highlightParts(suggestion.text, value);
          return (
            <li
              key={suggestion.id}
              id={suggestion.id}
              role="option"
              aria-selected={i === activeIndex}
              onMouseEnter={() => setActiveIndex(i)}
              // keep focus on the input so blur doesn't close the menu first
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => select(suggestion)}
              className={`flex cursor-pointer items-center gap-2 px-4 py-2 text-sm ${
                i === activeIndex ? 'bg-border/60' : ''
              }`}
            >
              <span className="shrink-0 text-xs text-muted">
                {suggestion.kind === 'recent' ? '↺' : '⌕'}
              </span>
              <span className="truncate">
                {before}
                {match && <span className="font-medium text-accent">{match}</span>}
                {after}
              </span>
              {suggestion.hint && (
                <span className="ml-auto shrink-0 text-xs text-muted">{suggestion.hint}</span>
              )}
            </li>
          );
        })}

        {showClearRecents && (
          <li role="presentation" className="border-t border-border px-4 pb-1 pt-2">
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                clearRecentQueries();
                setRecent([]);
              }}
              className="text-xs text-muted hover:text-accent"
            >
              clear recent searches
            </button>
          </li>
        )}
      </ul>
    </div>
  );
}
