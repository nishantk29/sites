# Hearts design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#FFBE98` (the one primary action colour; white text on it) |
| `--f-on-accent` | `#FFFFFF` |
| `--f-display-font` | `var(--f-ui-font)` (Rubik) |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## Card table

Cards come from `packages/card-table` (synced to `public/js/card-table/` and `public/card-table.css`). The game draws its own
faces with the kit's `.ct-card` classes, placed by `fanLayout`. The curtain draws no cards. The trick is four slots in seat order; the hand is a `fanLayout` fan, with playable cards tinted.

## Rooms

The same table, with you always in the first slot. "Your turn" is a filled accent band; anyone else's turn is a plain heading. A slot
says "away" when that phone has dropped out, and the line under the trick names the computers. On a phone, Play and Pass stick to the bottom edge.

## Exceptions

None yet. Record any deliberate difference from the family look here.

## The table look

Hearts wears the games' table look (`public/table.css`, the kit's copy) in its own deep wine: a wine top and foot, a pale rose table by day and a dark wine one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Nothing is boxed: buttons are filled or plain, seats are names with a line under the one whose turn it is, and the only white things are the cards.

## Cards and cloth (Dec 25)

- `js/card-table/faces.js` draws every face: pips as printed decks lay them out, and our own king, queen and jack in this game's colours. In a hand only a card that nothing covers shows its picture; the rest show the corner index.
- The hand curves like a held hand on phones upright, tablets and laptops. On a short phone (under 640px of page) the rows stay level and the second lies over the foot of the first, so the button stays on screen.
- The table is one full cloth in this game's colour (`--ft-cloth`) with its mark woven in (`--ft-mark`). Setup wears the game's picture, and a result opens on the cloth with the winner's name.
- A picked card rises 160ms, has a 3px outline in the band colour and a tint, and is still under reduced motion.

## Title face (2026-12-25)

Titles use Lobster Two, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
