# sites-hub

A one-page directory of small sites by Hate the Spurs, served at https://sites.hatethespurs.com by a Cloudflare Worker with static assets.

- `data/sites.json`: the sites, in order. Every site gets the same card, in this order.
- Layout: one long page with no cards or boxes. A large masthead, one sentence naming the six sites, a Pick one for me button, then one screen per site: a 3D object made from that site's subject, the name, what it does, one fact line read from the site's own data, and a link. Its own footer signs the page. This site draws its own top bar and footer (`scripts/site-identity.json`).
- Type: Young Serif for the page title, site names and text-page headings, Familjen Grotesk for everything else (owner approved 2026-12-21). Both are SIL OFL 1.1, served from `public/fonts/` and set at the top of `public/site.css`. Young Serif has one weight, so those headings are 400. The footer sign-off stays in the design system's Instrument Serif.
- 3D scene: `tools/stage/src` holds one file per object. `node tools/stage/build.mjs` (after `npm i` in `tools/stage`) writes `public/stage-3d.js`, and `node tools/stage/stills.mjs` renders the pictures in `public/art`. The pictures are what you see without JavaScript, without WebGL or with reduced motion; `public/stage.js` fetches the scene only otherwise.
- `npm run build`: writes `public/index.html` from the data. `npm test` builds first, then runs the checks.
- `public/ds/`: a pinned copy of the shared nk design system (see `public/ds/ds.lock`). Don't edit it here; change the design-system repo, tag it, then copy it in.
- `src/worker.js`: serves the assets with security headers (strict CSP: everything is self-hosted).
- Deploy: `npx wrangler deploy` (workers.dev and preview URLs are off; custom domain in `wrangler.jsonc`).
