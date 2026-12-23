# Whodunit grid design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#8CC63F` (the one primary action colour) |
| `--f-on-accent` | `#111113` |
| `--f-display-font` | `var(--f-ui-font)` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

Room colours are set in `public/styles.css` (`--wd-r0` to `--wd-r4`) with a letter and a pattern on each room, so colour is never the only cue.

## Exceptions

- Mansion cells use fixed room tints and a pattern per room, not the accent colour.

## The table look

Whodunit grid wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a leaf green: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

