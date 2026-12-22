# sites-hub

A one-page directory of small sites by Hate the Spurs, served at https://sites.hatethespurs.com by a Cloudflare Worker with static assets.

- `data/sites.json`: the sites, in order. Every site gets the same card, in this order.
- Layout: a quiet personal index with its own neutral ground (not the games' paper): the title, one plain line and a Pick one for me button, then one card per site with a banner that redraws a piece of that site's real screen (light or dark to match the page), its name, what it does and one fact line read from the site's own data at build time. Phones stack the banner above the words; from 740px each site is a row with the banner on the right.
- Type: Young Serif for the page title, site names and text-page headings, Familjen Grotesk for everything else (owner approved 2026-12-21). Both are SIL OFL 1.1, served from `public/fonts/` and set at the top of `public/site.css`. Young Serif has one weight, so those headings are 400. The footer sign-off stays in the design system's Instrument Serif.
- Banners: `scripts/banners.mjs` draws each card's banner as inline SVG at build time from the site's own data in this repo (the Receipts scorecard counts, NYC Trains route colours, Reelmap's step text, the Manuals file name, the Power plant count and check date, the Game Night covers), so a banner changes when the site's data does. Colours are classes in `public/site.css`, matched to each site's light and dark themes. If a site's data moves, that banner falls back to an empty frame and `npm test` fails.
- `npm run build`: writes `public/index.html` from the data. `npm test` builds first, then runs the checks.
- `public/ds/`: a pinned copy of the shared nk design system (see `public/ds/ds.lock`). Don't edit it here; change the design-system repo, tag it, then copy it in.
- `src/worker.js`: serves the assets with security headers (strict CSP: everything is self-hosted).
- Deploy: `npx wrangler deploy` (workers.dev and preview URLs are off; custom domain in `wrangler.jsonc`).
