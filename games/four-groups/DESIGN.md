# Four groups design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#8A6CFF` (the one primary action colour) |
| `--f-on-accent` | `#111113` |
| `--f-display-font` | `var(--f-ui-font)` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme and the kit's light and dark button |

## Choices made on purpose

- The four level colours (`--fg-t0` to `--fg-t3`) are the same in light and dark, each with dark text. A level is also told apart by a name and a shape (circle, square, triangle, diamond) in the group row, so colour is never the only cue.
- The sixteen words are two columns on a phone (so words up to 12 letters fit at 17px) and four columns from 36rem. A picked word turns to the ink colour with the page colour as text, which also works without colour.
- Mistakes left are dots (filled for left, ring for used) and always written out as text.
- Arrow keys move between words (one tab stop for the grid); focus stays on the same word after each redraw.

## Exceptions

- The four level colours are fixed tints, not the accent colour.
