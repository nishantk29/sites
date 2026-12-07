# Clue Board

A trivia board game for the living room. Six categories, five clues each, two rounds, wager clues and a secret-wager final. A phone or a laptop on the TV is the board; everyone else buzzes in from their own phone with a 6-letter room code. The Host judges right or wrong.

**Domain:** `clueboard.hatethespurs.com` (set in `wrangler.jsonc`; it does not resolve until the Worker is deployed).

## Ways to play

- **Host a game**: the Host's device runs a room. Players tap Join a game and type the code, or open `/#join=CODE`. For a TV, open `/#tv=CODE` on a laptop: a read-only screen that shows the board and never an answer.
- **One phone, no room**: one device, no network. The Host taps who buzzed. Installs as a PWA and works offline; a game in progress is saved and can be resumed.
- **Teams**, **one or two rounds**, and a **board editor** (your own categories and finals, stored in the Host's browser, with JSON export and import).

Rules: [RULES.md](RULES.md). Look: [DESIGN.md](DESIGN.md).

## Layout

```
public/
  index.html, styles.css      shell and the paper look (family.css and Geist come from the kit)
  js/engine.js                pure rules: play(state, action), viewOf(state, role) (shared by Worker and browser)
  js/room.js                  pure room reducer and per-viewer projections (who may do what, who sees what)
  js/content.js               validation and dealing a pool of categories into boards
  js/app.js, game-ui.js       screens;  editor.js  board editor;  net.js  WebSocket;  store.js  localStorage
  data/categories.json        14 original starter categories and 6 final clues
  sw.js                       offline cache (stamp with npm run stamp)
src/worker.js                 routes and the SQLite-backed Room Durable Object (WebSocket Hibernation)
test/                         unit tests (node:test);  test/e2e/room.e2e.mjs  plays a room over real sockets
```

Each room is one Durable Object holding the whole board. A phone is sent `viewOf(game, 'player')`: board values only, the current clue's text, and no answer until it is revealed. The Host gets the current answer only.

## Run and test

```sh
npm run dev       # wrangler dev --local, then open http://localhost:8787
npm test          # unit tests
npm run e2e       # needs `npm run dev` running; BASE=http://localhost:8787 by default
npm run stamp     # after ANY change in public/: rewrites VERSION in public/sw.js (a stale stamp fails npm test)
```

Do not deploy from here without the go-ahead; see `AGENTS.md` at the repo root.

## Writing clues

Clues are original. A category is a name and five clue and answer pairs, easiest first; a final is a category, a clue and an answer. Do not copy clues from any TV show or clue archive. The word for the TV show this style comes from is not used anywhere in the product, and `test/content.test.js` fails if it appears.
