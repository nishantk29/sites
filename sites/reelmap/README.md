# Reelmap

Watch any show with the subscriptions and VPN you already have. Pick a show; Reelmap finds a country where a service you pay for has it and gives you the steps to switch your VPN there.

**Live:** https://reelmap.hatethespurs.com

| First run, phone | Title page, phone, dark |
|---|---|
| <img src="docs/screenshots/first-run-390-light.png" width="300" alt="First run on a phone: which services do you pay for"> | <img src="docs/screenshots/title-390-dark.png" width="300" alt="Title page on a phone in dark mode, leading with the watch button"> |

| Title page, laptop | Settings, laptop, dark |
|---|---|
| <img src="docs/screenshots/title-1280-light.png" alt="Title page on a laptop"> | <img src="docs/screenshots/settings-1280-dark.png" alt="Settings on a laptop in dark mode"> |

Regenerate them with `npm run screenshots` (WebKit, 390 and 1280 px, light and dark). `node scripts/shots.mjs <dir>` takes every width from 320 to 1920.

## Features

- **First run.** The first visit asks which services you pay for and which VPN you use. Both are saved in the browser (localStorage), can be skipped, and can be changed on Settings.
- **Instant search.** Debounced (200 ms) as you type, stale requests aborted, posters, year and type in the list. `/` focuses search, arrow keys move, Enter opens, Escape closes. Built on the ARIA combobox pattern.
- **The watch action.** A title page leads with one button, such as "Watch on Netflix via Japan", chosen from your services, with the steps under it. The country you are in comes first (no VPN step), then the last country you chose, then common VPN countries. Other services of yours that carry it are listed below.
- **Watch sheet.** Country and VPN pickers, the steps as a list you tick off, a link that opens the service, and a recipe for a one-tap Apple shortcut. See [Watch it](#watch-it).
- **Every service and country.** Behind one disclosure: each service with its countries as flag chips, split into stream, free, with ads, rent and buy, with type chips, "Only my services" and a country filter.
- **Settings.** Appearance (Automatic, Light, Dark), my services, my VPN.
- **Preview mode.** With no TMDB token the API returns `503 {"error":"not_configured"}` and the app says so, then serves fictional sample titles with generated posters. Every feature works in preview.
- **Its own look.** The front of a cinema. The sign hangs on a fluted teal wall that runs behind every page (`public/img/wall-*.png`, drawn by `scripts/wall.mjs` with the sums in `src/client/marquee.ts`); by night its bulbs light the flutes below it, by day it throws a shadow. Services are light cases: dark until they are yours, then lit. Posters hang in the sign's red frames, and the search is a strip of its milk glass. Instrument Sans for text, Big Shoulders for headings, service names and poster titles. The name and the menu have neon tubes, and the page ends on the cinema's glass doors after rain (`src/client/glass.ts`; rules in `docs/design-standard.md`, "Glass"). It is built as token overrides on the shared nk design system (`packages/nk-design-system`, served under `/ds`), so the shared top bar and footer stay shared.
- **Popular this week.** The front hangs the week's most looked-up titles (`/api/popular`, TMDB's weekly trending list, kept 6 hours). If it does not load, the row goes and the search stays.
- **Motion.** Sheets slide up in 240 ms, results settle with a 30 ms stagger, steps tick. Under reduced motion everything is a short cross-fade.
- **Themes.** Light and dark follow the device. The manual choice is on Settings, not in the header, and uses the family's shared `theme` cookie so it applies to the other sites too.
- **Small.** Vanilla TypeScript and esbuild, no framework. About 57 kB of JS and 21 kB of app CSS before compression, plus the design system's CSS and 66 kB of fonts (Instrument Sans and Big Shoulders, latin).

## Stack

- Cloudflare Worker (TypeScript) serving static assets and a validated TMDB proxy under `/api/*`
- Client: vanilla TypeScript, bundled with esbuild, code-split preview data
- Tests: Vitest for logic, the Worker and the design system copy; Playwright for end-to-end flows at 390 and 1280 px, plus layout checks from 320 to 1920 px

## Architecture

```mermaid
flowchart LR
  B[Browser SPA] -- "/api/search, /api/title/:type/:id,\n/api/regions, /api/providers" --> W[Worker]
  B -- "/, /title/*, /assets/*" --> W
  W -- static files --> A[(Assets)]
  W -- "1. Cache API" --> C[(Edge cache)]
  W -- "2. optional KV" --> K[(KV: CACHE)]
  W -- "3. Bearer token" --> T[TMDB API v3]
  B -- images --> I[image.tmdb.org]
```

- The Worker validates input (query 1 to 100 characters, positive integer ids, `movie` or `tv`), allows only GET, HEAD and OPTIONS, and returns 400 JSON for anything else.
- It adds `Authorization: Bearer <token>` upstream. The token lives only in the Worker secret and never reaches the client, a response or a cache key.
- Responses are normalized to small JSON shapes, then cached: search 10 minutes, regions and provider lists 7 days. Title details are 24 hours and watch providers 12 hours; because the title response carries both, it uses 12 hours. A KV namespace bound as `CACHE` adds a second layer when present.
- Every response gets a strict CSP (`self` plus `image.tmdb.org` for images, no inline scripts or styles), `nosniff`, `strict-origin-when-cross-origin`, a minimal Permissions-Policy, `frame-ancestors 'none'` and HSTS. The API is same-origin; OPTIONS answers without a wildcard origin.
- Hashed assets are cached for a year as immutable; HTML is `no-cache`. `/title/movie/123` style paths get the SPA shell.

## Run it

```sh
npm install
npm run build          # client into dist/public
npm run serve          # Worker in Node on http://localhost:8787, preview mode
MOCK_TMDB=1 npm run serve   # live mode against a mocked TMDB built from fixtures
npm run dev            # build, then wrangler dev
```

Live data needs a TMDB v4 Read Access Token (it works for all v3 endpoints). Store it as a Worker secret:

```sh
npx wrangler secret put TMDB_READ_ACCESS_TOKEN
```

For `wrangler dev`, put it in `.dev.vars` (git-ignored) as `TMDB_READ_ACCESS_TOKEN=...`.

### Deploy layouts

- `wrangler.jsonc` deploys the Worker `reelmap` with the `dist/public` assets directory on the custom domain `reelmap.hatethespurs.com`, with the old `watch.hatethespurs.com` kept (page loads there are sent on to reelmap).
- It deploys on merge to `main`, like every other app (`.github/workflows/deploy-on-merge.yml`): tests, `wrangler deploy` (which runs `npm run build` first), then a live check. The TMDB secret lives on the Worker, so deploys keep it.
- Only `/api` runs the Worker. The app's page and files are served as files, with `public/_headers` and `public/_redirects`, so visits don't count toward the daily request limit (`docs/deploying.md`).
- `npm run build:embedded` writes `dist-embedded/worker.js`: one ES module with every static file inlined as base64 plus a content-type map. Upload it through the Cloudflare API as a single module, no assets upload step.

## Tests

```sh
npm test            # Vitest: grouping, filters, validation, Watch it builders, Worker proxy, design system import
npm run e2e         # Playwright, Chrome at 390x844 and 1280x800
PW_BROWSER=webkit npm run e2e   # the same suite in WebKit
BASE_URL=https://reelmap.hatethespurs.com npm run e2e   # same suite against a live site
PREVIEW=1 BASE_URL=https://reelmap.hatethespurs.com npm run e2e   # live site still in preview mode (no token)
npm run typecheck
npm run lint
npm run screenshots # regenerate docs/screenshots from local preview mode (WebKit)
npm run check:links # ask each service search link whether it still exists
```

The e2e run starts two local servers: one in preview mode and one in live mode against a mocked TMDB. Every test fails on any console error or warning.

## Watch it

A website cannot connect or switch a VPN, so Reelmap gives the steps and you do them:

1. **Steps.** Plain steps for your VPN and the country, as a list you tick off, always including "Fully close and reopen the streaming app so it re-detects your region." When the title is on your service in the country you are in, there is no VPN step.
2. **Open the service.** TMDB gives no per-service title ids, so the link opens the service's own search for the title, or the TMDB watch page when there is no known search URL. The label says which.
3. **Shortcut (iPhone, iPad or Mac).** You build one shortcut called "Reelmap Watch" once, following the recipe in the sheet. The Run button opens `shortcuts://run-shortcut?name=Reelmap%20Watch&input=text&text=<CC>|<url>`. The shortcut switches the VPN (Proton VPN's "Connect to region" takes a country; for the others it uses Apple's Set VPN with per-country configurations you installed, or asks you to pick the country), waits, and opens the link. Reelmap does not ship a `.shortcut` file, because Apple only signs them with `shortcuts sign` on macOS.

There are no command-line commands. They were removed on 2026-12-21 because vendors change them and nothing checked them.

The service search URLs are in `src/shared/service-search.json`. A weekly GitHub Action (`.github/workflows/reelmap-service-links.yml`, no AI) asks each one whether it still exists and opens a pull request that drops any that answer 404 or 410 twice. A dropped service falls back to the TMDB watch page.

Every VPN claim, with its official source and the date checked, is in [docs/vpn-support.md](docs/vpn-support.md). No affiliate links, and no promises about any service's terms.

## Attribution

<a href="https://www.themoviedb.org"><img src="public/img/tmdb-logo.svg" height="14" alt="TMDB"></a>

This product uses the TMDB API but is not endorsed or certified by TMDB.

Streaming availability data is provided by [JustWatch](https://www.justwatch.com).

The typefaces are Josefin Sans, Stint Ultra Condensed and, for the sign, Big Shoulders, under the SIL Open Font License (see the `-OFL.txt` files in `public/fonts`).

## License

[MIT](LICENSE) © 2026 Hate the Spurs
