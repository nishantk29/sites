# Four groups design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#7A2A6B` (the one primary action colour) |
| `--f-on-accent` | `#111113` |
| `--f-display-font` | `var(--f-ui-font)` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme and the kit's light and dark button |

## Choices made on purpose

- The four level colours (`--fg-t0` to `--fg-t3`) are the same in light and dark, each with dark text. A level is also told apart by a name and a shape (circle, square, triangle, diamond) in the group row, so colour is never the only cue.
- The sixteen words are always a 4x4 board, phones included (Nishant, 2026-12-15). Tiles are square on a phone with 15px text; from 36rem they are 17px (20px from 60rem), and long words (`.is-long`, seven or more letters) drop one step. A word that still does not fit breaks with a hyphen inside its tile. A picked word turns to the ink colour with the page colour as text, which also works without colour.
- Mistakes left are dots (filled for left, ring for used) and always written out as text.
- Arrow keys move between words (one tab stop for the grid); focus stays on the same word after each redraw.

## Exceptions

- The four level colours are fixed tints, not the accent colour.

## The table look

Four groups wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a mulberry: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

