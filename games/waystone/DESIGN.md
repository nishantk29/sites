# Waystone design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#8CC084` (the one primary action colour) |
| `--f-on-accent` | `#0B0B0D` |
| `--f-display-font` | `"Rubik"` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## Exceptions

None yet. Record any deliberate difference from the family look here.

## The table look

Waystone wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a moss green: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.


## The road

The road is one solid scene, the same by day and night: a dusk hillside with three waystones standing on it in their own
stone colour (slate blue, flint clay, chalk). A low one stands lower than a tall one. Laid stones are boulders in the
players' deep colours, piled against the waystone to scale, so the pile reaches the top when it is raised. The stone you
pick shows, on each waystone, the weight it would add and where it would leave you. An empty pocket turns into the "Keep
it" button while a quarry stone is picked, so every choice stays on one phone screen.

The end screen is the same hillside with the seven raised waystones, each topped with a stone of whoever took it.

Motion, each thing once: a stone drops on to its pile, a raised waystone lifts away and the next comes up. Nothing moves
when you only pick a stone, and nothing moves under reduced motion.

## Title face (2026-12-25)

Titles use Caudex, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
