# Gather design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#7A2A6B` (the one primary action colour) |
| `--f-on-accent` | `#111113` |
| `--f-display-font` | `var(--f-ui-font)` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme and the kit's light and dark button |

## Choices made on purpose

- The four set colours (`--fg-t0` to `--fg-t3`) are the same in light and dark, each with dark text. A set is also told apart by a shape, so colour is never the only cue.
- The loose words are three across on a phone and six across from 36rem, so a phone tile is wide enough to read. A word still wider than its tile is shrunk to fit (owner ask 2026-12-15). A picked word turns to the ink colour.
- A linked bunch is one wide button in its set's colour ending "and more"; a named set shows its name.
- Links against par and misses left are written out; misses also show as dots.
- Arrow keys move between loose words (one tab stop for the grid).

## Exceptions

- The four set colours are fixed tints, not the accent colour.

## The table look

Gather wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a mulberry: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

