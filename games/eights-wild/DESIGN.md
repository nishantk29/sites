# Eights Wild design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#3F36A8` (the one primary action colour) |
| `--f-on-accent` | `#111113` |
| `--f-display-font` | `var(--f-ui-font)` (Rubik) |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## Card table

Cards come from `packages/card-table` (synced to `public/js/card-table/` and `public/card-table.css`). The game draws its own
faces with the kit's `.ct-card` classes, placed by `fanLayout`. The curtain draws no cards.

## Exceptions

None yet. Record any deliberate difference from the family look here.

## The table look

Eights Wild wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a deep plum: a deep top and foot, a clear pale table by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Nothing is boxed: buttons are filled or plain, and the only white things are the cards.

## Cards and cloth (Dec 25)

- `js/card-table/faces.js` draws every face: pips as printed decks lay them out, and our own king, queen and jack in this game's colours. In a hand only a card that nothing covers shows its picture; the rest show the corner index.
- The hand curves like a held hand on phones upright, tablets and laptops. On a short phone (under 640px of page) the rows stay level and the second lies over the foot of the first, so the button stays on screen.
- The table is one full cloth in this game's colour (`--ft-cloth`) with its mark woven in (`--ft-mark`). Setup wears the game's picture, and a result opens on the cloth with the winner's name.
- A picked card rises 160ms, has a 3px outline in the band colour and a tint, and is still under reduced motion.

## Title face (2026-12-25)

Titles use Chango, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
