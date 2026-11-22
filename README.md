# sites-hub

A one-page directory of small sites by Hate the Spurs, served at https://sites.hatethespurs.com by a Cloudflare Worker with static assets.

- `data/sites.json`: the sites, in order. The first one is featured as "Newest".
- `npm run build`: writes `public/index.html` from the data.
- `npm run shots`: re-screenshots each live site into `public/shots/` (needs playwright-core and a Chromium; set `PLAYWRIGHT_CHROMIUM`), then rebuilds.
- `public/ds/`: a pinned copy of the shared nk design system (see `public/ds/ds.lock`). Don't edit it here; change the design-system repo, tag it, then copy it in.
- `src/worker.js`: serves the assets with security headers (strict CSP: everything is self-hosted).
- Deploy: `npx wrangler deploy` (workers.dev and preview URLs are off; custom domain in `wrangler.jsonc`).
