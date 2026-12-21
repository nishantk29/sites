# sites-hub

A one-page directory of small sites by Hate the Spurs, served at https://sites.hatethespurs.com by a Cloudflare Worker with static assets.

- `data/sites.json`: the sites, in order. Every site gets the same card, in this order.
- Layout: a quiet personal index with its own neutral ground (not the games' paper): the title, one plain line and a Pick one for me button, then one card per site with a preview of the live site (light or dark to match the page), its name, what it does and one fact line read from the site's own data at build time. Phones stack the preview above the words; from 740px each site is a row with the preview on the right.
- Previews: `scripts/previews.mjs` captures each live site at 390px (WebKit) and writes `public/previews/<host>-<light|dark>.avif|.webp`. Run it by hand after a site's look changes; CI and the build never open a browser.
- `npm run build`: writes `public/index.html` from the data. `npm test` builds first, then runs the checks.
- `public/ds/`: a pinned copy of the shared nk design system (see `public/ds/ds.lock`). Don't edit it here; change the design-system repo, tag it, then copy it in.
- `src/worker.js`: serves the assets with security headers (strict CSP: everything is self-hosted).
- Deploy: `npx wrangler deploy` (workers.dev and preview URLs are off; custom domain in `wrangler.jsonc`).
