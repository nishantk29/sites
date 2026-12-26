# Game Night

Game Night is the home page for a set of party, card and puzzle games that a group plays together in one room, most on one phone. It is laid out like a game launcher: a Players chip row, Tonight's pick, Recently played, then collection shelves of game tiles, and a details sheet for each game. It is one Cloudflare Worker serving static assets with no framework and no runtime dependencies. It works offline as a PWA, and a Node suite runs with nothing to install.

**Live:** https://gamenight.hatethespurs.com

## Features

- **Players** chips (Any, 1, 2, 3-4, 5+) filter every shelf and the pick. A game fits when its player range overlaps the choice. The choice is remembered on the device.
- **Tonight's pick**: one game a day for the players chosen, with Play, Details and Another pick.
- **Recently played**: games opened from this page, newest first, from the hub's own localStorage. The hub cannot see a game's saved round, because each game is on its own subdomain.
- **Collections**: Party games, Card table, Daily puzzles (compact rows) and Helpers. They are an id list in `public/shelf.js` (`COLLECTIONS`); a visible game that none names lands on "More games".
- **Settings** (a sheet): Theme (Automatic, Light, Dark) on the family's shared theme cookie, Motion (Automatic, Reduce) and Clear recently played.
- Every tile has one row of icons: players, about how long, devices (one phone, or a phone each), offline, and TV where there is a big-screen view. Lengths are estimates kept in `MINUTES` in `public/shelf.js`; a new game needs one. Top Rung says **Offline after setup**, because its answers are not in the offline copy.
- Tap a tile for its **details sheet** (a native `<dialog>`): about, players, how it's played, Play and How to play. Back, Escape and Close shut it.
- Every tile is a plain link to the game, so the page works without JavaScript: the pick and the shelves are pre-rendered into `public/index.html` by `scripts/prerender-games.mjs`.
- Installable PWA, `prefers-reduced-motion` respected, keyboard throughout, custom 404 and error pages. The old `games.hatethespurs.com` host 301-redirects to the canonical domain.
- Games can be hidden with the `visible` flag. Hidden now: Quest Night, The Gilded Chamber, Two Truths, Table Questions (owner, 2026-12-21), Black Aces and Waystone.

## Helper tools

Each entry in `public/games.js` has a `kind`: `"game"` puts it on a collection shelf and in the pick, and `"helper"` puts it on the Helpers shelf. A helper may set `kicker`, its note line. `public/games.js` is generated: edit the game's `app.json` (`"hub"`), run `npm run build-registry` at the repo root, then `node scripts/prerender-games.mjs` here.

## Unlocking hidden games

1. Set that game's `visible` to `true` in its `app.json`, then `npm run build-registry` at the root.
2. Add its id to a collection in `public/shelf.js` (or let it land on "More games").
3. Run `node scripts/prerender-games.mjs` and update the description meta tags in `public/index.html` so they name every visible game (`test/prerender.test.js` checks this).
4. Run `npm test`. `test/brass-card.test.js` and `test/filter.test.js` pin the visible list and the shelves, so update them on purpose.

## Stack

- **Language:** JavaScript (ES modules on the server, plain scripts in the browser). No TypeScript, no build step.
- **Runtime:** Cloudflare Workers with Static Assets (`assets.directory: ./dist/public`). No Worker code, so visits don't count toward the daily request limit (`docs/deploying.md`). No Durable Objects, KV or other bindings.
- **Client:** vanilla HTML, CSS and JS with no framework, inline SVG marks and a self-hosted Rubik variable font.
- **PWA:** `manifest.webmanifest` plus a service worker with a content-hashed cache version.
- **Tooling:** Node's built-in test runner, Wrangler for local dev and deploys, Playwright (Chromium) for browser tests. `package.json` has no dependencies.

## How it works

```
public/_headers                security headers; a page opened on the old host goes on to the new one (a line in its head)
public/index.html              page shell; the shelf and footer are pre-rendered between the games and foot markers
public/games.js                the game list (name, link, players, min/max, situations, styles, colours, mark, visible flag)
public/shelf.js                pure hub logic: players filter, collections, Tonight's pick, cover colours, tile/hero/sheet markup (window.gnShelf)
public/footer.js               the footer: game links and the Credits expander (window.gnFooter)
public/app.js                  renders the shelves, the pick and Recently played; wires the players chips and the details sheet
scripts/prerender-games.mjs    writes the pick and the shelves into index.html (run after editing games.js)
public/sw.js                   service worker: network-first pages and code, cache-first fonts and icons
public/family.css              design tokens shared with the game sites (a copy: never edit it)
scripts/                       deploy-file builder, test gate, service-worker version check, prerender
test/                          node --test suites; test/e2e/ has the browser tests
```

## Run locally

Requires Node 20 or newer.

```sh
npx wrangler dev
```

Then open http://localhost:8787. Nothing else needs installing: the repo has no dependencies, and `npx` fetches Wrangler.

## Tests

```sh
npm test        # 151 tests, node --test test/*.test.js, well under a second
```

The unit suite checks the security headers and the embedded build's routing, the game list, the shelf and its uniform box size, the filter logic and count sentence, the pre-rendered markup, copy, button looks, the radius tokens, font coverage, motion limits, the service worker and the deploy builder. It needs no network and no browser.

The browser tests (`test/e2e/`) drive Chromium on two phone sizes and a desktop size. They check the shelf, the links, the 404 page, offline use, console errors and sideways scrolling. They need Wrangler installed locally, `playwright-core`, and Chrome:

```sh
npm install --no-save wrangler
PW=/path/to/node_modules/playwright-core CHROME=/path/to/chrome npm run e2e
BASE=https://gamenight.hatethespurs.com npm run e2e   # read-only smoke test against the live site
```

## Deploying

The project deploys to the Worker `games-home` with `npx wrangler deploy`. It needs a Cloudflare API token with Workers edit access.
There is also a test-gated build (`npm run build-deploy <outFile>`) that embeds `public/` into a single Worker module for API uploads.
See [docs/deploying.md](docs/deploying.md) for the details and gotchas.

## Credits

- Font: [Rubik](https://github.com/googlefonts/rubik), SIL Open Font License 1.1 ([license](public/fonts/LICENSE-rubik.txt)), self-hosted.
- All game marks are original to Game Night: flat SVG shapes, no artwork copied.
- Brass Wallet is a companion money tracker for the board game *Brass: Birmingham*. It is not the game itself.
