import type { SearchHit } from "@/lib/api";

/** Strip the title prefix the backend prepends to each stored document. */
function bodyOf(hit: SearchHit): string {
  const doc = (hit.document ?? "").trim();
  const title = (hit.title ?? "").trim();
  const body = title && doc.startsWith(title) ? doc.slice(title.length) : doc;
  return body.trim();
}

function relativeTime(createdAt?: number): string | null {
  if (typeof createdAt !== "number" || !Number.isFinite(createdAt)) return null;

  const seconds = Math.floor(Date.now() / 1000 - createdAt);
  if (seconds < 60) return "just now";

  const units: [number, string][] = [
    [31536000, "y"],
    [2592000, "mo"],
    [604800, "w"],
    [86400, "d"],
    [3600, "h"],
    [60, "m"],
  ];

  for (const [size, label] of units) {
    if (seconds >= size) return `${Math.floor(seconds / size)}${label} ago`;
  }
  return "just now";
}

function Meta({ children }: { children: React.ReactNode }) {
  return <span className="text-muted text-xs">{children}</span>;
}

export default function ResultCard({
  hit,
  rank,
}: {
  hit: SearchHit;
  rank: number;
}) {
  const body = bodyOf(hit);
  const age = relativeTime(hit.createdAt);

  return (
    <li className="group border-line bg-surface hover:border-accent/40 hover:bg-raised rounded-xl border transition-colors">
      <article className="flex gap-4 p-5">
        <div className="text-muted group-hover:text-accent w-6 shrink-0 pt-0.5 text-sm font-medium tabular-nums transition-colors">
          {rank}
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] leading-snug font-medium text-balance">
            {hit.url ? (
              <a
                href={hit.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-accent focus-visible:ring-accent rounded-sm transition-colors focus:outline-none focus-visible:ring-2"
              >
                {hit.title || "(untitled)"}
              </a>
            ) : (
              hit.title || "(untitled)"
            )}
          </h2>

          {body && (
            <p className="text-muted mt-2 line-clamp-3 text-sm leading-relaxed">
              {body}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
            {hit.subreddit && (
              <span className="text-accent text-xs font-medium">
                r/{hit.subreddit}
              </span>
            )}
            {hit.author && <Meta>u/{hit.author}</Meta>}
            {typeof hit.score === "number" && (
              <Meta>{hit.score.toLocaleString()} pts</Meta>
            )}
            {typeof hit.numComments === "number" && (
              <Meta>{hit.numComments.toLocaleString()} comments</Meta>
            )}
            {age && <Meta>{age}</Meta>}
          </div>
        </div>

        {typeof hit.distance === "number" && (
          <div
            className="border-line text-muted h-fit shrink-0 rounded-md border px-2 py-1 text-[11px] tabular-nums"
            title="Vector distance from your query — lower is closer"
          >
            {hit.distance.toFixed(3)}
          </div>
        )}
      </article>
    </li>
  );
}
