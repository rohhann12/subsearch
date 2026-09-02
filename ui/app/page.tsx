// Scaffold shell only — the search behaviour lands in a follow-up change.
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3004';

export default function Home() {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-6 py-24">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">SubSearch</h1>
        <p className="text-sm opacity-70">
          semantic search over reddit — type a concept, not keywords.
        </p>
      </header>

      <input
        type="search"
        placeholder="indie hackers building in public"
        className="w-full rounded-lg border border-current/20 px-4 py-3 text-base outline-none"
      />

      <p className="text-xs opacity-50">api: {API_URL}</p>
    </main>
  );
}
