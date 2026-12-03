# Game Night

Game Night is the home page for a set of party and board-game companion apps that a group plays together in one room, each person on their own phone. It is a phone-first, installable hub: a full-screen feed of game cards, each opening a short sheet with the rules pitch and a Play link to that game's own site. It is one Cloudflare Worker serving static assets with no framework and no runtime dependencies. It works offline as a PWA, and a 136-test Node suite (routing, layout, motion budgets, font coverage, deploy gate) runs with nothing to install.

**Live:** https://gamenight.hatethespurs.com

<p>
  <img src="docs/screenshots/hub-phone.png" width="260" alt="Game Night hub on a phone: the Mafia Night card filling the screen">
  <img src="docs/screenshots/hub-desktop.png" width="720" alt="Game Night hub on a desktop browser">
</p>

## Features

- One full-height card per game (Mafia Night, Quest Night, The Gilded Chamber, Brass Wallet), each with its own color scheme, layered SVG art, player count and tagline. A scroll-snap feed moves one card at a time.
- Tapping a card opens a bottom sheet with a short description and a Play button. The sheet closes on drag down, backdrop tap, Escape or the phone's Back gesture, and focus returns to the card.
- A search pill jumps to a game by name or alternate name. A dot rail on the right edge shows the current card and jumps on tap.
- Every card is a plain link, so the page still works without JavaScript.
- Installable PWA: a web app manifest, an install hint (an "Install app" button on Chromium, short how-to steps on iOS) and a service worker that keeps the page usable offline.
- Respects `prefers-reduced-motion`. Low-end devices and browsers without `backdrop-filter` get a solid sheet instead of a blurred one.
- Custom 404 and error pages. The old `games.hatethespurs.com` host 301-redirects to the canonical domain.
- Games can be hidden behind a `visible` flag in `public/games.js`. Black Aces is listed there but hidden; it now lives on as a mode of Mafia Night.

## Unlocking the new games

Last Letter, Two Truths and Table Questions are listed in `public/games.js` with `visible: false`, because their domains (`lastletter`, `truths` and `table` `.hatethespurs.com`) do not resolve until each game is deployed. To show one on the shelf after its deploy:

1. Set that game's `visible` to `true` in `public/games.js`.
2. Run `node scripts/prerender-games.mjs` to refresh the card markup in `public/index.html`.
3. Update the description meta tag in `public/index.html` so it names every visible game (`test/prerender.test.js` checks this).
4. Update the `VERSION` in `public/sw.js` to the hash that `scripts/sw-version.mjs` computes (`computeVersion()`).
5. Run `npm test`. Two tests will fail until they are updated on purpose: `test/brass-card.test.js` pins the exact visible list, and `test/motion-budget.test.js` caps the shelf stagger. Five games already use the whole 400ms budget (4 steps of 25ms plus 300ms), so a sixth card needs the per-card stagger in `public/styles.css` (`transition-delay:calc(var(--i,0)*25ms)`) made shorter first. Decide that before unlocking.

## Stack

- **Language:** JavaScript (ES modules on the server, plain scripts in the browser). No TypeScript, no build step.
- **Runtime:** Cloudflare Workers with Static Assets (`assets.directory: ./public`, `run_worker_first: true`). No Durable Objects, KV or other bindings.
- **Client:** vanilla HTML, CSS and JS with no framework, inline SVG art and a self-hosted Rubik variable font.
- **PWA:** `manifest.webmanifest` plus a service worker with a content-hashed cache version.
- **Tooling:** Node's built-in test runner, Wrangler for local dev and deploys, Playwright (Chromium) for browser tests. `package.json` has no dependencies.

## How it works

```
src/worker.js          Worker: 301 for the old host, else serve public/; unknown paths get 404.html, errors get error.html
public/index.html      page shell; visible game cards are pre-rendered so the links work without JavaScript
public/games.js        the game list (name, link, players, copy, SVG art, visible flag)
scripts/prerender-games.mjs  writes those cards into index.html (run after editing games.js)
public/app.js          renders the cards, dot rail, search and bottom sheet
public/back-sheet.js   makes Back close an open sheet instead of leaving the page
public/sw.js           service worker: network-first pages and code, cache-first fonts and icons
public/family.css      design tokens shared with the game sites
scripts/               deploy-file builder, test gate, service-worker version check
test/                  node --test suites; test/e2e/ has the browser tests
```

## Run locally

Requires Node 20 or newer.

```sh
npx wrangler dev
```

Then open http://localhost:8787. Nothing else needs installing: the repo has no dependencies, and `npx` fetches Wrangler.

## Tests

```sh
npm test        # 136 tests, node --test test/*.test.js, about half a second
```

The unit suite checks the Worker's routing, the game list, copy, button sizes, corner radii, motion budgets, font glyph coverage, the service worker and the deploy builder.

The browser tests (`test/e2e/`) drive Chromium on two phone sizes and a desktop size. They check the cards, the sheet, Back navigation, the 404 page, offline use, console errors and sideways scrolling. They need Wrangler installed locally, `playwright-core`, and Chrome:

```sh
npm install --no-save wrangler
PW=/path/to/node_modules/playwright-core CHROME=/path/to/chrome npm run e2e
node test/e2e/back-nav.e2e.mjs
BASE=https://gamenight.hatethespurs.com npm run e2e   # read-only smoke test against the live site
```

## Deploying

The project deploys to the Worker `games-home` with `npx wrangler deploy`. It needs a Cloudflare API token with Workers edit access.
There is also a test-gated build (`npm run build-deploy <outFile>`) that embeds `public/` into a single Worker module for API uploads.
See [docs/deploying.md](docs/deploying.md) for the details and gotchas.

## Credits

- Font: [Rubik](https://github.com/googlefonts/rubik), SIL Open Font License 1.1 ([license](public/fonts/LICENSE-rubik.txt)), self-hosted.
- All game art is original to Game Night. The visual style (stacked, saturated full-bleed cards with icon badges) is inspired by the Transit iPhone app. No assets were copied.
- Brass Wallet is a companion money tracker for the board game *Brass: Birmingham*. It is not the game itself.
