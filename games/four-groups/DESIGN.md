# Gather design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#7A2A6B` (the one primary action colour) |
| `--f-on-accent` | `#FFFFFF` |
| `--f-display-font` | `var(--f-ui-font)` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme and the kit's light and dark button |

## Choices made on purpose

- The four set colours (`--fg-t0` to `--fg-t3`) are the same in light and dark, each with dark text. A set is also told apart by a shape, so colour is never the only cue.
- The table: the mulberry band runs on from the top bar and fills the play screen, the same by day and in the dark. The words are pale blocks on it; the buttons are on the page under it, always in reach on a phone.
- The loose words are three across at every upright size and on laptops, and six across on a phone on its side. They share out the height that is left. A word still wider than its block is shrunk to fit (owner ask 2026-12-15). A picked word is pressed in: magenta with a white edge.
- Four trays, one for each set, always in the same order. On tablets and laptops they are there from the start, marked with their shapes; on phones a tray appears when it has something in it. A linked bunch is a button ending "and more"; a whole set shows its name.
- Linked words glide from the table into their tray (`public/js/motion.js`, the kit's copy), and Shuffle moves the blocks to their new places.
- The end: the four trays fill the table as four blocks of colour, like the picture on the front page.
- Links against par and misses left are written out; misses also show as dots.
- Arrow keys move between loose words (one tab stop for the grid).

## Exceptions

- The four set colours are fixed tints, not the accent colour.

## The table look

Gather wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a mulberry: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

## Title face (2026-12-25)

Titles use Fredoka, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
