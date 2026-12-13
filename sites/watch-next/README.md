# Watch Next

Name a few movies or shows you like, pick a mood and a type, and get a ranked list of picks, each with up to two plain reasons. Live (once merged) at https://watchnext.hatethespurs.com. It is hidden: not in the sites hub, the front page or the shared 404 list until Nishant approves a reveal. `robots.txt` also disallows crawlers.

## Two modes

- **Sample data (no key, the default).** `public/js/titles-movies.js` and `titles-shows.js` hold about 400 titles written by hand: title, year, genres, moods and a one-line description in our own words. Nothing is scraped or copied. Years and genres are from memory and unverified.
- **Live (TMDB).** When the Worker has the secret `TMDB_READ_ACCESS_TOKEN`, `/api/status` says `{"live":true}`, search and picks come from TMDB through `src/worker.js` (`/api/search`, `/api/pool`), and the page shows the TMDB notice. The token never reaches the browser or the repo. Without it the page shows "Sample data".

### Turning live mode on (the owner does this)

1. Make a free TMDB account and request an API key. Use the "API Read Access Token".
2. In this folder: `npx wrangler secret put TMDB_READ_ACCESS_TOKEN` and paste it at the prompt. (Or `cf` equivalent.)
3. TMDB's terms also require their logo next to the notice. The notice text is on the page; add the official logo from TMDB's brand page before turning the key on. This site is non-commercial; TMDB requires a separate agreement for commercial use.

## Ranking

`public/js/recommend.js` (pure, unit tested): a title scores on cosine similarity of its genres with each like, a small credit for a shared mood, a boost or penalty for the chosen mood, a nudge from a live rating, and a penalty for resemblance to titles you hid. Ties break on title, so the order is stable. Titles with nothing in common are dropped. `public/js/tmdb.js` shapes TMDB records into the same form.

## Files

- `public/` static site (`index.html` is the app, `help/`, `404.html`, `sw.js` with the deploy-time stamp placeholder; `ds/` and the header and footer blocks come from `npm run sync-ds` at the repo root).
- `src/worker.js` security headers and the `/api/*` routes.
- `test/` `npm test`: ranking, the sample list, the Worker with a stubbed TMDB. `scripts/e2e-overflow.mjs` is the WebKit width check.
- Saved likes and hidden picks live in the browser's localStorage only.
