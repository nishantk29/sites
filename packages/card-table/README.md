# card-table

Shared card-table kit for the Game Night card games. Plain ES modules, no dependencies. The logic has no DOM, so the same
code runs in the browser and in a Worker. Rendering lives in `dom.js` and takes the document as an argument.

Step 1 of the card games. Property Deal is the first game to use it; syncing into `games/` lands with that game.

## Files

| File | What it is |
| --- | --- |
| `index.js` | Re-exports everything below, plus `toggleSelection` |
| `cards.js` | `standardDeck({ jokers })`, `makeCard`, `shuffle(cards, seed)`, `createRng`, `cardName`, `rankValue`, `isRed` |
| `piles.js` | `deal`, `draw`, `topCard`, `putOnTop`, `removeById`, `recycleDiscard`, `playToTrick`, `trickWinner`, `nextSeat`, `turnOrder`, `nextDealer`, `firstToAct` |
| `machine.js` | `createGame({ state, reducer, limit })` with `dispatch`, `undo`, `redo`, `log`; `InvalidMove`, `expectPhase` |
| `curtain.js` | `openCurtain`, `lowerCurtain`, `viewFor(state, seat)` |
| `scoring.js` | `defineScoring({ name, score, isOver })`, `scoreRound`, `leaderboard` |
| `layout.js` | `fanLayout({ count, width, cardWidth })`, `TAP_MIN` (44) |
| `dom.js` | `cardElement`, `renderHand`, `renderPile`, `renderCurtain` |
| `drag.js` | Opt-in grab, throw and snap: `makeDraggable(card, { targets, onDrop, bounds })`, plus the pure `project`, `rubberband`, `soften`, `nearestTarget`, `spring`, `velocity` |
| `cards.css` | Card and curtain rules on the family tokens (load `game-kit/family.css` first) |
| `demo/` | Demo page: hand, stock, discard and curtain at phone, laptop and TV widths |

## Model

- A card is `{ id, rank, suit }`. Ids are `"AS"`, `"10H"`; jokers are `"JK1"`, `"JK2"`. Ids are unique.
- A pile is an array. Its top is its last element. Helpers return new arrays and never mutate input.
- `shuffle(cards, seed)` is Fisher-Yates over a mulberry32 generator seeded by FNV-1a. No `Math.random`. The same seed gives
  the same order, and a golden order is pinned in the tests. Changing the generator changes every saved game.
- A game is a pure reducer `(state, action) -> state`. Throw `InvalidMove` for an illegal move and `dispatch` returns
  `{ ok: false, error }` without changing state. Undo and redo walk the history; a new move clears redo.
- Pass the phone: `openCurtain(state, seat, name)` puts the curtain up. `viewFor` then returns only the next player's
  name and counts, with no card ids and no faces. `lowerCurtain` brings the hand back.
- Scoring is supplied by each game. `defineScoring` checks the shape, `leaderboard` ranks with shared places.

## Layout rule

`fanLayout` never lets an exposed card edge fall below 44px. When a hand cannot fit that strip in one row, it wraps onto
balanced rows (13 cards at 390px become 5, 5, 3). At 390px the strips are 48 to 64px, so the cards overlap a little and
the lower-right index of each card is partly covered; the top-left index and the tap target stay clear.

## Style

Card faces are drawn with text and plain suit glyphs (U+FE0E, so no colour emoji). No shadow at rest; the offset shadow
is the hover and press state. Type is on the scale (15px minimum), and controls are 44px or more. Light and dark follow
the game's `--f-bg` and `--f-ink`. Reduced motion removes the transitions.

## Drag to play (opt-in)

`drag.js` adds a Pointer Events drag on top of tap-to-select. It is not re-exported from `index.js` (so no game's offline
file list changes): a game imports `./card-table/drag.js` and is added to `CARD_DRAG_GAMES` in `scripts/sync-kit.mjs`,
which then copies the file into its `public/js/card-table/` (and its sw.js file list needs `/js/card-table/drag.js`).

```js
import { makeDraggable } from './card-table/drag.js';
makeDraggable(cardButton, {
  targets: () => (isLegal(id) ? [trickAreaEl] : []), // valid drop zones right now; none means the card goes home
  onDrop: () => play(id),                            // call the SAME handler a click would; never new rules
  // bounds: () => ({ left, top, right, bottom })     // default: the viewport; past it the drag resists
});
```

Only wire a card where its click-to-play action already exists. Feel: 10px before a drag starts (taps still select), the
card keeps the offset it was grabbed at, release velocity over the last 80ms is projected with `(v/1000)*d/(1-d)`,
d = 0.998, and the card springs (critically damped, no overshoot) to the nearest target or home from its live position
and velocity. Grabbing a card in flight takes over from where it is. A cancelled pointer returns home. With
`prefers-reduced-motion` the card just snaps. Cards that opt in get `touch-action: none` (class `ct-card--grab`), because
a browser decides whether a touch scrolls before the first move; other cards keep `manipulation`. Keyboard, aria and the
44px hit area are untouched.

## Not in step 1

Rooms and the Durable Object, the TV route, and copying into games
with `sync-kit`. These land with Property Deal.

## Tests

```sh
node --test packages/card-table/test/*.test.mjs
```

## Drawn faces (`faces.js`)

`dress(node, card)` puts the picture on a card that already has its corner index. `arcHand(box, nodes, layout)` runs after a fan is placed: it curves the hand (or keeps it level where CSS sets `--ct-flat:1`) and marks the uncovered cards, the only ones drawn in full. `lifted(root)` before a redraw and `lift(root, was)` after it make a picked card rise. Each picture is built once and copied, so a deal stays light on a slow phone. Styles are in `felt.css`; the per-game knobs are `--ft-cloth`, `--ft-mark`, `--ct-gap` (space between rows, negative to overlap) and `--ct-lift`.
