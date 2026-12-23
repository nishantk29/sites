# Eights Wild design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#3F36A8` (the one primary action colour) |
| `--f-on-accent` | `#111113` |
| `--f-display-font` | `var(--f-ui-font)` (Geist) |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## Card table

Cards come from `packages/card-table` (synced to `public/js/card-table/` and `public/card-table.css`). The game draws its own
faces with the kit's `.ct-card` classes, placed by `fanLayout`. The curtain draws no cards.

## Exceptions

None yet. Record any deliberate difference from the family look here.

## The table look

Eights Wild wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a deep plum: a deep top and foot, a clear pale table by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Nothing is boxed: buttons are filled or plain, and the only white things are the cards.

