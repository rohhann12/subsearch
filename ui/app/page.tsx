import { TodoApp } from "./todos/todo-app";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center bg-zinc-50 font-sans dark:bg-black">
      <main className="w-full max-w-2xl px-4 py-12 sm:py-20">
        <TodoApp />
        <p className="mt-6 text-center text-xs text-zinc-400 dark:text-zinc-600">
          Saved in your browser. Click a todo to rename it.
        </p>
      </main>
    </div>
  );
}
