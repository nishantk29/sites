# False Alibi design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#8CC63F` (the one primary action colour) |
| `--f-on-accent` | `#111113` |
| `--f-display-font` | `var(--f-ui-font)` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

True and false colours are set in `public/styles.css` (`--fa-ok`, `--fa-no`), and the house's own on `.fa-layout`. True and false also differ by shape (tick and cross).

## Exceptions

- The house is the same by day and by dark theme: it is a picture of a house at night.

## The play screen

- A house in its garden at night on the deep green, running straight on from the top bar (`public/js/rooms.js` draws the roof, the trees and one piece of furniture per room). Rooms are dark until someone is in them; then the light comes on. The liar's room turns red at the end.
- People wait on the lawn in front and glide to their rooms (`public/js/motion.js`, the kit's copy). When everyone is in, the same row asks who is lying and a tap accuses, so nothing scrolls away under a finger. To move someone after that, tap their room.
- What everyone said is under the house on a phone, in two columns under it on a tablet, and beside it on a laptop or a phone on its side, where the house stays in view.
- The end leads with the answer and Share, then the statements.
- All motion is off under reduced motion and Effects off.

## The table look

False Alibi wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a leaf green: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

## Title face (2026-12-25)

Titles use Special Elite, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
