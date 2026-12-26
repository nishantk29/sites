# Rooftops design (folder: property-deal)

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#FF6B4A` (the one primary action colour) |
| `--f-on-accent` | `#0B0B0D` |
| `--f-display-font` | `"Rubik"` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## Exceptions

None yet. Record any deliberate difference from the family look here.

## The table look

Rooftops wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a brick coral: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

## The town as a picture

`public/js/street.js` draws a town: a house for each plot in its quarter's colour, coral roofs on a finished quarter, a flag for a shed or tower. It is the one picture on every screen after the front page: across the top of the pass and end screens (the winner's town), and above your own town on a tablet or laptop. An upright phone leaves it out of the table so a turn fits one screen. Solid colours only; at night the sky is dusk, not black.

Motion is short and once only: new cards rise into the hand one after another, a new house goes up, a quarter that grew gives one small pop, and the winner's town builds itself. All off under reduced motion. Keep `session.seen` right when changing how the table draws, or old houses will go up again on every tap.

## Title face (2026-12-25)

Titles use Bowlby One, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
