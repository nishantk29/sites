# Hearts design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#E7A782` (the light colour of the game's hub tile, written by `npm run sync-logos`; fills only) |
| `--f-on-accent` | `#1B1A17` (8.5:1 on the accent) |
| `--f-display-font` | `var(--f-ui-font)` (Geist) |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## Card table

Cards come from `packages/card-table` (synced to `public/js/card-table/` and `public/card-table.css`). The game draws its own
faces with the kit's `.ct-card` classes, placed by `fanLayout`. The curtain draws no cards. The trick is four slots in seat order; the hand is a `fanLayout` fan, with playable cards tinted.

## Exceptions

None yet. Record any deliberate difference from the family look here.
