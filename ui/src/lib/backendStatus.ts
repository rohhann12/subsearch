const BACKEND_URL =
  process.env.BACKEND_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://backend:3004";

const TIMEOUT_MS = 5000;

export type BackendStatus = {
  backend: "up" | "down";
  backendUrl: string;
  backendStatusCode?: number;
  latencyMs: number;
  checkedAt: string;
  error?: string;
};

export async function checkBackendStatus(): Promise<BackendStatus> {
  const startedAt = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(BACKEND_URL, {
      signal: controller.signal,
      cache: "no-store",
    });

    return {
      backend: res.ok ? "up" : "down",
      backendUrl: BACKEND_URL,
      backendStatusCode: res.status,
      latencyMs: Date.now() - startedAt,
      checkedAt: new Date().toISOString(),
    };
  } catch (err) {
    return {
      backend: "down",
      backendUrl: BACKEND_URL,
      latencyMs: Date.now() - startedAt,
      checkedAt: new Date().toISOString(),
      error: err instanceof Error ? err.message : "unknown error",
    };
  } finally {
    clearTimeout(timeout);
  }
}
