# ESMAIRO-Hub License Worker

A small Cloudflare Worker that answers license checks with proper JSON and
**never** returns `{"ok":false,"error":"Not found."}`.

## Why the old one said "Not found"
That JSON is a custom 404 — the Worker was deployed, but the route the app
hit (often the bare `/`) was not handled, so it fell through to a default
`Not found` response. This worker handles `/`, `/check`, `/verify`, query
params (`?key=`), path keys (`/check/KEY`), and POST bodies, so any of
those shapes now return a real answer.

## Deploy

### Option A — Cloudflare Dashboard (no install)
1. Open **Workers & Pages → your `esmairo-hub-license` worker → Edit code**.
2. Replace the editor contents with `worker.js` from this folder.
3. **Save & Deploy**. (No `wrangler.toml` needed for this option.)

### Option B — Wrangler CLI
```bash
cd license-worker
npm i -g wrangler
wrangler login
wrangler deploy
```

## Configure valid keys
Edit the `VALID_KEYS` array at the top of `worker.js`, or bind a KV namespace
`LICENSES` (see the commented block in `wrangler.toml`) to store keys
externally.

## Responses
- `GET /`                       → `{"ok":true,"service":"esmairo-license",...}`
- valid key                     → `{"ok":true,"plan":"pro","expires":null,...}`
- missing/invalid key           → `{"ok":false,"error":"..."}`  (HTTP 403)
