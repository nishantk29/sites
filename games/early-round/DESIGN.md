# Early Round design

Uses the Game Night family kit (`packages/game-kit`) and the games' table look (`public/table.css`). Do not edit
`public/family.css` or the Rubik font here; run `npm run sync-kit`.

| Variable | Value |
| --- | --- |
| `--f-accent` | `#E2643C` |
| `--f-on-accent` | `#17121F` |
| `--f-display-font` | Rubik |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css` |
| `--f-band` | `#23284F`, the sky at four in the morning |

## The world
- A real old city before dawn: brick and stone terraces, lit shop windows, lamps, cobbles, a clock over the finish. Deep blue
  goes to pink and then gold across the twelve tracks, and a little within each race.
- Working carts with rounded bodies and people in work clothes. No go-karts, shells, mystery boxes, rainbow roads, mascots,
  blocky 3D or paper texture.
- You can read what somebody has left by looking at the back of their cart. The load is drawn, not only counted.
- Each cart is known by its outline and by its paint, which is also its dot on the map and in the results.
- Everything is drawn by the page (`public/js/draw`), with WebGL 2. The pictures on the pages are taken from the game by
  `tools/art.mjs`; run it again after changing the drawing.

## The screen
- In a race the street fills the screen and the site's header is out of the way. Pause brings the header back over it.
- Words in a race sit on solid dark plates, in light and dark mode alike.
- Steering starts wherever the left thumb lands, so nobody has to look for a wheel. Slide and the load sit under the right
  thumb. With keys, only the load is shown.
- On an upright phone the camera stands higher, and there is more sky, so the road ahead stays in view above the thumbs.

## Smooth
The rules take fixed steps, 60 a second, and the picture is drawn in between them. A track is sent to the graphics chip once.
If pictures come late for a second or so, the picture gets softer instead of slower. If that doesn't help, it goes back to
sharp and stays there.

## Motion
The race is the game, so it moves for as long as it is being raced. With reduced motion there is no shaking and there are
fewer sparks and petals. No petals cover the screen.

## Title face (2026-12-25)

Titles use Paytone One, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
