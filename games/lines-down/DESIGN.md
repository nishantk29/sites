# Lines Down design

Uses the Game Night family kit (`packages/game-kit`) and the games' table look (`public/table.css`). Do not edit
`public/family.css` or the Rubik font here; run `npm run sync-kit`.

| Variable | Value |
| --- | --- |
| `--f-accent` | `#F2A541` |
| `--f-on-accent` | `#1B1A17` |
| `--f-display-font` | Rubik |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css` |
| `--f-band` | `#2A2147`, dusk plum: the top, the foot and the front picture |

## The world
- Wide areas of flat evening colour, clean silhouettes, and light as the only sparkle. No pixel art, candy colours, floating
  brick blocks, paper texture or blocky 3D.
- A level starts at dusk and ends at night. The colour of every shape is stored twice, once for each, and the page mixes them
  by how far Ines has come.
- The light is the reward. A bulb, a lamp post or a window stays lit behind her and really lights what is near it.
- Each world has its own land, colours and tune, and keeps the same lamp, poles and bulbs. The Terraces: apricot over plum hills,
  farmhouses, a tune in four. The Gorge: pale jade sky, tall pale cliffs over a green river, pines and one iron-red bridge, a
  tune in six. The Pass: rose light on snow with blue shadow, sharp peaks, firs, log huts with a stove each, a slow sparse tune.
  `draw/scenery.js` holds the first and the parts they share, `draw/gorge.js` the second, `draw/pass.js` the third. The Old Works: inside, with buff walls, tall windows full of sunset, bottle green
  machines banded with brass, a low tune over a machine. `draw/works.js` holds it.
- Everything is drawn by the page (`public/js/draw`), with WebGL 2. There are no picture files in play. The pictures on the
  front page and in the list of levels are taken from the game by `tools/art.mjs`; run it again after changing the drawing.

## The screen
- In play the scene fills the screen and the site's header is out of the way. Pause brings the header back over the scene.
- The play screen is always dusk or night, in light and dark mode alike, so its words sit on solid plum plates.
- An upright phone keeps its lower part for thumbs: arrows left, Jump and Pole right. A thumb can roll between keys without
  lifting. The first key press on a keyboard or controller hides them, and the hints change to match.
- A level's name sits where the hints go and leaves as soon as she moves.

## Smooth
The rules take fixed steps, 60 a second, and the picture is drawn in between them, so a faster screen looks smoother. The
hillside is sent to the graphics chip once per level. If pictures come late for a second and a half, the picture gets softer
instead of slower. If that doesn't help, it goes back to sharp and stays there.

## Motion
The scene is the game, so it moves for as long as it is being played. With reduced motion the camera doesn't shake, lightning
is a faint flash and the wind stops.

## Title face (2026-12-25)

Titles use Chewy, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
