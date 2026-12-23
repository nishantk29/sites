# Hearts design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#FFBE98` (the one primary action colour; white text on it) |
| `--f-on-accent` | `#FFFFFF` |
| `--f-display-font` | `var(--f-ui-font)` (Geist) |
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
