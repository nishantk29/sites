# Game Night

Game Night is the home page for a set of party and board-game companion apps that a group plays together in one room, each person on their own phone. It is a flat, phone-first, installable hub: a shelf of game boxes on warm paper, with a left rail for the headline, search and filters. It is one Cloudflare Worker serving static assets with no framework and no runtime dependencies. It works offline as a PWA, and a Node suite (routing, layout, filters, font coverage, deploy gate) runs with nothing to install.

**Live:** https://gamenight.hatethespurs.com

## Features

- One box per game (Mafia Night, Quest Night, The Gilded Chamber, The Odd Card). Each box has the game's colour, a flat SVG mark, its name, tagline, player count and situations. All boxes are the same size at any given width.
- A second shelf, **Helper tools**, sits under the games. Brass Wallet is there: a helper for the board game Brass: Birmingham, not a game. Helper tools are not filtered and are not picked by "Pick a game"; the shelf shows every visible one. See "Helper tools" below.
- **Filters:** situation (living room, road trip, dinner, big group), how many people (2 to 12+) and play style (one phone, everyone's own phone, secret roles, no setup). They combine. A live count line reads "6 games fit 5 people", and an empty state offers "Clear filters".
- **Search** matches a game's name or an alternate name, as you type.
- **Pick a game** marks and focuses a random visible game.
- Every box is a plain link to the game's own site, so the page works without JavaScript: the shelf and footer are pre-rendered into `public/index.html`. Search, filters and the pick button need JavaScript and are hidden without it.
- Installable PWA: a web app manifest, an install banner (an "Install app" button on Chromium, short how-to steps on iOS) and a service worker that keeps the page usable offline.
- Respects `prefers-reduced-motion`. Keyboard works throughout: real buttons, real links, visible 3px focus rings.
- Custom 404 and error pages. The old `games.hatethespurs.com` host 301-redirects to the canonical domain.
- Games can be hidden behind a `visible` flag in `public/games.js`. Black Aces and Bluff Dice are listed there but hidden, and Last Letter, Two Truths and Table Questions too until their sites are live.

## Helper tools

Each entry in `public/games.js` has a `kind`: `"game"` puts it on the games shelf (and in the filters, the count line and "Pick a game"), and `"helper"` puts it on the Helper tools shelf under the games. A helper may also set `kicker`, a short line such as "Helper tool for Brass: Birmingham" that shows on its box. Both shelves use the same box template (`box()` in `public/shelf.js`), so a new helper tool needs only one new entry with `kind: "helper"`, then the prerender step (`node scripts/prerender-games.mjs`) and a restamp of `public/sw.js`. Helper tools stay out of the filters, the count and the pick, and hidden entries stay off both shelves.

## Unlocking hidden games

Last Letter, Two Truths, Table Questions, Bluff Dice and Clue Board are listed in `public/games.js` with `visible: false`. Their domains (`lastletter`, `truths`, `table`, `bluff` and `clueboard` `.hatethespurs.com`) do not resolve until each game is deployed. To show one on the shelf after its deploy:

1. Set that game's `visible` to `true` in `public/games.js`.
2. Run `node scripts/prerender-games.mjs` to refresh the shelf and footer markup in `public/index.html`.
3. Update the description meta tag in `public/index.html` so it names every visible game (`test/prerender.test.js` checks this).
4. Restamp the `VERSION` in `public/sw.js` with `computeVersion()` from `scripts/sw-version.mjs`.
5. Run `npm test`. `test/brass-card.test.js` pins the exact visible list and order, so update it on purpose. Check `filter.test.js` too if the new game changes a filter's answer.

A game's filter data lives in the same entry: `min` and `max` (the players it runs with; `max: null` means no upper limit), `situations` (`living-room`, `road-trip`, `dinner`, `big-group`) and `styles` (`one-phone`, `own-phones`, `secret-roles`, `no-setup`). The ids are defined in `public/shelf.js`.

## Stack

- **Language:** JavaScript (ES modules on the server, plain scripts in the browser). No TypeScript, no build step.
- **Runtime:** Cloudflare Workers with Static Assets (`assets.directory: ./public`, `run_worker_first: true`). No Durable Objects, KV or other bindings.
- **Client:** vanilla HTML, CSS and JS with no framework, inline SVG marks and a self-hosted Rubik variable font.
- **PWA:** `manifest.webmanifest` plus a service worker with a content-hashed cache version.
- **Tooling:** Node's built-in test runner, Wrangler for local dev and deploys, Playwright (Chromium) for browser tests. `package.json` has no dependencies.

## How it works

```
src/worker.js                  Worker: 301 for the old host, else serve public/; unknown paths get 404.html, errors get error.html
public/index.html              page shell; the shelf and footer are pre-rendered between the games and foot markers
public/games.js                the game list (name, link, players, min/max, situations, styles, colours, mark, visible flag)
public/shelf.js                pure shelf logic: filters, the count sentence, the pick, and the box markup (window.gnShelf)
public/footer.js               the footer: game links and the Credits expander (window.gnFooter)
public/app.js                  renders the shelf and footer from games.js; wires search, the filter panel, the count and pick
scripts/prerender-games.mjs    writes the shelf and footer into index.html (run after editing games.js)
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
npm test        # 150 tests, node --test test/*.test.js, well under a second
```

The unit suite checks the Worker's routing, the game list, the shelf and its uniform box size, the filter logic and count sentence, the pre-rendered markup, copy, button looks, the radius tokens, font coverage, motion limits, the service worker and the deploy builder. It needs no network and no browser.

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
