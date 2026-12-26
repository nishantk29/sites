# On the Hour design

Uses the Game Night family kit (`packages/game-kit`) and the games' table look (`public/table.css`). Do not edit
`public/family.css` or the Rubik font here; run `npm run sync-kit`.

| Variable | Value |
| --- | --- |
| `--f-accent` | `#E4603A`, the red of Bas's coat |
| `--f-on-accent` | `#17120F` |
| `--f-display-font` | Rubik |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css` |
| `--f-band` | `#1E2B42`, slate: the top, the foot and the front picture |

## The world
- One city, seen from one in the morning until noon. Every level is an hour and has that hour's light: moonlight and lamps, a
  pink sky at five, long shadows at seven, small ones at noon. `draw/hours.js` holds all twelve.
- Brick, slate, stone, brass and iron. The one red thing is Bas, so he can always be found.
- The sun and the moon cast real shadows. Everything is drawn by the page with WebGL 2, and brick, slate and windows are
  worked out by the shader, so they stay sharp close up. Nothing is downloaded in play.
- Avoid: animal mascots, checkerboard hills, rings to collect, spring pads, boost arrows, paper texture, blocky 3D.
- A place is known by what stands behind it: ships at the dock, chimneys at the works, columns at the exchange, glass domes at
  the glasshouse.

## The screen
- In play the scene fills the screen and the site's header is out of the way. Pause brings it back.
- Held upright, the camera turns to look along the road, so a phone shows as many seconds ahead as a laptop does.
- The left half of a touch screen is Tuck and the right half is Jump. Two small words at the foot say which is which.
- The watch turns red for its last ten seconds, and the music thins to a tick.
- Words sit on solid slate plates, because the scene behind them can be midnight or midday.

## Smooth
The rules take fixed steps, 60 a second, and the picture is drawn in between them. The city is sent to the graphics chip once
per level. If pictures come late, the shadows get plainer first and then the picture gets softer, instead of slower.

## Motion
The scene is the game, so it moves for as long as it is being played. With reduced motion the camera doesn't shake, pigeons
stay put, and cloth and clouds are still.

## Title face (2026-12-25)

Titles use Exo 2, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
