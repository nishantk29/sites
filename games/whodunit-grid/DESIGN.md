# False Alibi design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#8CC63F` (the one primary action colour) |
| `--f-on-accent` | `#111113` |
| `--f-display-font` | `var(--f-ui-font)` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

Room, true and false colours are set in `public/styles.css` (`--fa-room`, `--fa-ok`, `--fa-no`). True and false also differ by shape (tick and cross).

## Exceptions

- The house is blocks of one room colour set together as a plan, with no frame.

## The table look

False Alibi wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a leaf green: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

