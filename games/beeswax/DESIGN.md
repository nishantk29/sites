# Beeswax design

Uses the Game Night family kit (`packages/game-kit`) and the games' table look (`public/table.css`). Do not edit
`public/family.css` or the Rubik font here; run `npm run sync-kit`.

| Variable | Value |
| --- | --- |
| `--f-accent` | `#5FB58C` |
| `--f-on-accent` | `#1B1A17` |
| `--f-display-font` | Rubik |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css` |
| `--f-band` | `#143B33`, museum green: the top, the foot and the wall the front picture hangs on |

## The world
- A real museum after hours: baize showcases, brass rails, marble, terrazzo and parquet. Deep greens, reds and blues.
  No neon maze, dots, ghosts, cartoon monsters, paper texture or blocky 3D.
- The shine is the reward. A polished tile shows its true colours and reflects whatever stands on it, so progress is read
  off the floor and not off a bar.
- Every exhibit is recognisable by its outline alone, and each cleaner has a coat of their own colour.
- Everything is drawn by the page (`public/js/draw`), with WebGL 2. The front picture and the pictures of the floors are
  taken from the game by `tools/art.mjs`; run it again after changing the drawing.

## The screen
- In play the museum fills the screen and the site's header is out of the way. Pause brings the header back over it.
- It is always night in there, in light and dark mode alike, so words in play sit on solid dark plates.
- On an upright phone the whole floor is turned on its side, so its tiles stay as large as they can be. The rules don't
  know; `stage.turn` changes a swipe into the plan's direction.
- Swiping works anywhere on the screen, so no buttons cover the floor. Arrows are there for anyone who wants them.
- The clock face fills as the night goes. The way to six o'clock turns red in the last hour.
- A phone that only steers shows its cleaner's colour and nothing to look at, because the eyes belong on the big screen.

## Smooth
The rules take fixed steps, 60 a second, and the picture is drawn in between them. The room is sent to the graphics chip once
per floor. If pictures come late for a second and a half, the picture gets softer instead of slower. If that doesn't help, it
goes back to sharp and stays there.

## Motion
The museum is the game, so it moves for as long as it is being played. With reduced motion there are fewer sparks and no
shaking or blinking.

## Title face (2026-12-25)

Titles use Sniglet, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
