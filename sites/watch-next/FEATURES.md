# Watch Next: feature map

| Feature (user's view) | Files | Tests |
|---|---|---|
| Search titles, Like, Remove | `public/app.js`, `public/index.html` | `test/worker.test.js` (API), browser check in the PR |
| Mood and movie/show filter, picks with reasons | `public/js/recommend.js`, `public/app.js` | `test/recommend.test.js` |
| Titles from TMDB (live mode) | `src/worker.js` (`/api/search`, `/api/pool`, `/api/status`) | `test/worker.test.js` |
| Titles shaped the same in browser and Worker | `public/js/normalize.js` | `test/normalize.test.js` |
| Built-in sample list (no token) | `public/data/sample.json`, `scripts/make-sample.mjs` | `test/sample.test.js` |
| Look and fonts | `public/site.css`, `public/ds/` (pinned copy of the design system v3.0.1, do not edit) | n/a |
| Security headers (strict CSP) | `src/worker.js` | `test/worker.test.js` |
