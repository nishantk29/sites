# Threestep design

Uses the Game Night family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#BFA600` (the one primary action colour) |
| `--f-on-accent` | `#0B0B0D` |
| `--f-display-font` | `"Rubik"` |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css`; follows the system colour scheme, no toggle |

## Exceptions

None yet. Record any deliberate difference from the family look here.

## The table look

Threestep wears the games' table look (`public/table.css`, the kit's copy) in its own colour, an olive green: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.


## The play screen

- The olive band runs on from the top bar and fills the screen, the same by day and in the dark theme. The squares are sunk in it. On a laptop, a TV and a phone on its side, what to do next stands to the left of the board and the buttons to the right, so the board can have the full height.
- The pieces are the game: three shapes, each its own colour as well as its own outline. Each is at least 4.5:1 against its square, and the dark shapes are against the path (`test/layout.test.js`).
- The path is one thick, bright ribbon. A new step draws itself in 110ms. Walls are thick white bars.
- The three shapes in order show which comes next: the lit one.
- On a phone the board, the status and Undo, Hint and Restart all fit one screen, from 375x548 up. Practice sizes come under the buttons.
- The end is the one celebration: a light runs along the finished path for about a second and each shape jumps as it passes (`runAlong()` in `app.js`). Off under reduced motion and when animations are off.

## Title face (2026-12-25)

Titles use Comfortaa, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
