# Threestep design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#BFA600` (the one primary action colour) |
| `--f-on-accent` | `#0B0B0D` |
| `--f-display-font` | `"Geist"` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## Exceptions

None yet. Record any deliberate difference from the family look here.

## The table look

Threestep wears the games' table look (`public/table.css`, the kit's copy) in its own colour, an olive green: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.


## The board

The pieces are the game: three shapes, each its own colour as well as its own outline, on soft tiles with no frame round the board. The path is one thick ribbon that the shapes turn light on. Walls are thick ink bars. The solved board gives the shapes one short bounce, turned off by reduced motion.
