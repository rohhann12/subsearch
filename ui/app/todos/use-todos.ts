"use client";

import { useCallback, useEffect, useState } from "react";
import { STORAGE_KEY, createId, loadTodos, saveTodos } from "./storage";
import type { Todo } from "./types";

/**
 * Owns the todo list and mirrors it into localStorage.
 *
 * The first render always starts from an empty list so the server-rendered
 * markup matches; `hydrated` flips once the stored list has been read.
 */
export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setTodos(loadTodos());
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveTodos(todos);
  }, [todos, hydrated]);

  // Keep other tabs of the app in sync.
  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key !== null && event.key !== STORAGE_KEY) return;
      setTodos(loadTodos());
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const addTodo = useCallback((title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setTodos((current) => [
      ...current,
      {
        id: createId(),
        title: trimmed,
        completed: false,
        createdAt: Date.now(),
      },
    ]);
  }, []);

  const toggleTodo = useCallback((id: string) => {
    setTodos((current) =>
      current.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo,
      ),
    );
  }, []);

  const editTodo = useCallback((id: string, title: string) => {
    const trimmed = title.trim();
    setTodos((current) =>
      trimmed
        ? current.map((todo) =>
            todo.id === id ? { ...todo, title: trimmed } : todo,
          )
        : // An emptied title means "remove it".
          current.filter((todo) => todo.id !== id),
    );
  }, []);

  const removeTodo = useCallback((id: string) => {
    setTodos((current) => current.filter((todo) => todo.id !== id));
  }, []);

  const clearCompleted = useCallback(() => {
    setTodos((current) => current.filter((todo) => !todo.completed));
  }, []);

  const toggleAll = useCallback(() => {
    setTodos((current) => {
      const allDone = current.every((todo) => todo.completed);
      return current.map((todo) => ({ ...todo, completed: !allDone }));
    });
  }, []);

  return {
    todos,
    hydrated,
    addTodo,
    toggleTodo,
    editTodo,
    removeTodo,
    clearCompleted,
    toggleAll,
  };
}
