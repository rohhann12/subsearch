# ui

Next.js frontend for SubSearch. Dark theme, Poppins, Tailwind v4.

## running

Normally you just want the whole stack:

```bash
docker-compose up
```

then hit `localhost:3000`.

Standalone:

```bash
npm install
npm run dev
```

## backend wiring

Everything is called from the browser — the backend sends permissive CORS
headers and is published on the host, so there is no server-side proxy.

`NEXT_PUBLIC_API_URL` (default `http://localhost:3004`) points at the Express
backend. docker-compose sets it as a **runtime** env var, but Next normally
inlines `NEXT_PUBLIC_*` at build time. To keep the compose value meaningful,
`app/layout.tsx` reads it per request and republishes it on
`window.__SUBSEARCH_ENV__`; `lib/api.ts` prefers that over the inlined value.
That is also why the Dockerfile does *not* set `NEXT_PUBLIC_API_URL` at build
time — doing so would freeze it into the bundle.

Endpoints used (see `backend/src/api/index.ts`):

| call | endpoint |
| --- | --- |
| index count | `GET /status` |
| index a subreddit | `GET /index?subreddits=<name>&limit=<n>` |
| search | `POST /search` `{ query, limit }` |

Note the index endpoint reads `subreddits` (plural), not `subreddit` as the
top-level README suggests.

## layout

```
app/
  layout.tsx              root layout — loads Poppins, injects runtime env
  page.tsx                search box + results
  globals.css             Tailwind theme (colours, font stack)
  components/
    IndexPanel.tsx        index-a-subreddit form
    ResultCard.tsx        single search hit
lib/
  api.ts                  backend client
```
