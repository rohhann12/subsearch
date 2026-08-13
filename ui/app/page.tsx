const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function getBackendStatus() {
  try {
    const res = await fetch(`${API_URL}/health`, { cache: "no-store" });
    if (!res.ok) return { ok: false, detail: `HTTP ${res.status}` };
    return { ok: true, detail: await res.text() };
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : "unreachable" };
  }
}

export default async function Home() {
  const status = await getBackendStatus();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-zinc-50 p-16 font-sans dark:bg-black">
      <h1 className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
        SubSearch
      </h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Backend at <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-sm dark:bg-white/[.08]">{API_URL}</code>{" "}
        is{" "}
        <span className={status.ok ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>
          {status.ok ? "reachable" : "unreachable"}
        </span>
        .
      </p>
    </div>
  );
}
