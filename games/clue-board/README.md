# Top Rung

A trivia board game for the living room. Six ladders of five questions each, an optional second board, and turns: climb for a bigger pot or bank it, and steal when someone misses. A phone or a laptop on the TV is the board; everyone else buzzes in from their own phone with a 6-letter room code. The Host judges right or wrong.

**Domain:** `clueboard.hatethespurs.com` (set in `wrangler.jsonc`; it does not resolve until the Worker is deployed).

## Ways to play

- **Host a game**: the Host's device runs a room. Players scan the QR code in the lobby, open the shared link (`/?room=CODE`; the older `/#join=CODE` still works), or tap Join a game and type the code. For a TV, open `/#tv=CODE` on a laptop: a read-only screen that shows the board, the QR code in the lobby, and never an answer. Someone who joins mid-game watches and plays from the next game. If the Host's phone is away for 15 seconds, a player can take over as Host.
- **Play on one phone**: one device, no network. The Host taps who buzzed. Installs as a PWA and works offline; a game in progress is saved and can be resumed.
- **Teams**, **one or two boards**, and **Edit questions** (your own categories and tie-break questions, stored in the Host's browser; **Copy my clues** and **Add pasted clues** move them between devices as JSON).

Rules: [RULES.md](RULES.md). Look: [DESIGN.md](DESIGN.md).

## Layout

```
public/
  index.html, styles.css      shell and the paper look (family.css and Rubik come from the kit)
  js/engine.js                pure rules: play(state, action), viewOf(state, role) (shared by Worker and browser)
  js/room.js                  pure room reducer and per-viewer projections (who may do what, who sees what)
  js/fresh.js                 loads fresh categories from /api/fresh (3 s timeout, localStorage copy, never blocks a game)
  js/content.js               validation and dealing a pool of categories into boards
  js/app.js, game-ui.js       screens;  editor.js  board editor;  net.js  WebSocket;  store.js  localStorage
  rooms/                      shared from packages/rooms (npm run sync-kit): the code card with its QR code, the room bar
                              with Take over as Host, the late-joiner note and the phone settings. The room rules stay
                              in js/room.js, because here the Host judges and doesn't play, and there are teams and a TV.
  data/categories.json        14 original starter categories and 6 tie-break questions
  sw.js                       offline cache (VERSION stays 'dev'; the deploy build stamps it)
src/fresh.js                  live trivia from Open Trivia DB: convert, validate, cache (Worker only)
src/worker.js                 routes and the SQLite-backed Room Durable Object (WebSocket Hibernation)
test/                         unit tests (node:test);  test/e2e/room.e2e.mjs  plays a room over real sockets, with a late
                              joiner, a takeover after the Host's phone goes away, and the room maker getting their seat back
```

Each room is one Durable Object holding the whole board. A phone is sent `viewOf(game, 'player')`: board values only, the current question's text, and no answer until it is revealed. The Host gets the current answer only.

## Fresh questions

The Host's lobby asks `GET /api/fresh` in the background and adds up to 10 extra categories named `Fresh: <subject>` to the pool. The built-in set is always there and is what a game uses if the fetch is slow (3 seconds), fails or returns nothing; starting a game never waits for it. The lobby says "Fresh questions loaded." or "Fresh questions didn’t load, so you’ll play with the built-in questions."

- **Source:** [Open Trivia DB](https://opentdb.com), free, no key. Only the Worker calls it, with a category id and nothing else, so no user data leaves. It allows 1 request per 5 seconds per IP, so the Worker fetches one subject at a time, at most once every 6 seconds, backs off for a minute on a rate-limit answer, and keeps results in the Cache API for 12 hours. The browser keeps its copy in localStorage for 6 hours (`cb.fresh`). Session tokens are not used: the Worker is stateless and the cache already avoids repeats within a day.
- **Safety:** only 10 family-safe subjects (general knowledge, science and nature, geography, history, art, film, music, sports, animals, mythology), a word block list, and only questions that still make sense without their answer choices. HTML entities are decoded, anything with markup characters is dropped, text is capped (question 280, answer 90, name 40), and the browser re-validates it all and renders text only.
- **Service worker:** `/api/*` is never cached by `public/sw.js`.
- **Tests:** `test/fresh.test.js` uses a stubbed fetch (success, timeout, bad JSON, entities, cap, fallback, rate limit).

## Run and test

```sh
npm run dev       # wrangler dev --local, then open http://localhost:8787
npm test          # unit tests
npm run e2e       # needs `npm run dev` running; BASE=http://localhost:8787 by default
# no stamp step: VERSION stays 'dev' in public/sw.js and the deploy build (scripts/stamp-assets.mjs, run by wrangler) stamps dist/public/sw.js
```

Do not deploy from here without the go-ahead; see `AGENTS.md` at the repo root.

## Writing questions

Questions are original. A category is a name and five question and answer pairs, easiest first; a tie-break is a category, a question and an answer. Do not copy questions from any TV show or clue archive. The word for the TV show this style comes from is not used anywhere in the product, and `test/content.test.js` fails if it appears.
