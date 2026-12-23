# Waystone design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Geist font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#8CC084` (the one primary action colour) |
| `--f-on-accent` | `#0B0B0D` |
| `--f-display-font` | `"Geist"` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## Exceptions

None yet. Record any deliberate difference from the family look here.

## The table look

Waystone wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a moss green: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.


## The stones

Three waystones stand as tall blocks in the stone's own colour (slate blue, flint clay, chalk), and fill from the foot
with the players' deep colours, block height to scale. Those colours stay the same by day and night so a kind is always
recognised. The stone you pick shows, on each waystone, the weight it would add and where it would leave you.
