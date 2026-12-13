# Watch Next

Name a few movies or shows you like, or sign in with Trakt, and get picks with up to two plain reasons each. Live (once merged) at https://watchnext.hatethespurs.com. It is hidden: not in the sites hub, the front page or the shared 404 list until Nishant approves a reveal; `robots.txt` also disallows crawlers.

## The engine is Trakt

No ranking is written here. `src/worker.js` calls Trakt API v2 and `public/js/picks.js` only merges and filters what Trakt returns.

- Signed in (Trakt OAuth, authorization code, done by the Worker): `/recommendations/movies` and `/shows` (personalised), `/sync/ratings` (titles rated 8 or higher are your likes), `/sync/watched` (hidden from the picks), `/sync/watchlist`, and `/movies/{id}/related` or `/shows/{id}/related` for "because you rated X". Thumbs down also calls `DELETE /recommendations/{type}/{id}`.
- Not signed in: `/search/movie,show`, `/movies/trending` and `/shows/trending` for the first view, and `/related` for each title you add.
- The mood and type filters run in the browser over the genres Trakt returns (Trakt has no moods). Hide, share-as-text and the reasons are also client side.
- The Worker sends `trakt-api-version: 2` and `trakt-api-key`, caches public lists at the edge for 10 minutes, never caches user data, and passes a 429 and its `Retry-After` back to the page.
- The session is an HttpOnly cookie holding the Trakt tokens, encrypted with AES-GCM using a key derived from the client secret. Tokens refresh before they expire. The client secret and tokens never reach the browser.

## Demo mode

With no Trakt keys the page runs on `public/js/demo.js`, 30 titles written by hand, and says "Demo mode". It exists so the page renders and can be reviewed. It is not a ranking: related titles are the ones that share the most genres with a like.

## Setup the owner does (nothing here can be done from the repo)

1. Sign in at trakt.tv, open https://trakt.tv/oauth/applications and create an application.
2. Set the redirect URI to `https://watchnext.hatethespurs.com/auth/callback`.
3. In this folder: `npx wrangler secret put TRAKT_CLIENT_ID` and paste the client ID at the prompt.
4. `npx wrangler secret put TRAKT_CLIENT_SECRET` and paste the client secret at the prompt.

`/api/status` then reports `configured: true` and the page leaves demo mode by itself. Never commit either value.

## Sources studied

Read for how they use Trakt API v2; no code was copied: kud/mcp-trakt (MIT), hmoghani/trakt-ai (no licence file), aayushrautela/trakt-ai-recommendation-engine, swack-tools/trakt-ai-plugin (GPL-3.0). Credited in `app.json`.

## Test

`npm test`: pure picks and filter logic (`test/picks.test.mjs`) and the Worker with a mocked Trakt (`test/worker.test.mjs`). `scripts/e2e-overflow.mjs` is the WebKit width check. Saved likes and hidden titles live in the browser's localStorage.
