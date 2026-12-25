# Wards design

Uses the Game Night family kit (`packages/game-kit`) and the games' table look (`public/table.css`). Do not edit
`public/family.css` or the Rubik font here; run `npm run sync-kit`.

| Variable | Value |
| --- | --- |
| `--f-accent` | `#E0A83C`, polished brass |
| `--f-on-accent` | `#21100F` |
| `--f-display-font` | Rubik |
| `--f-bg` / `--f-ink` | light and dark pairs in `public/styles.css` |
| `--f-band` | `#2A1218`, oxblood: the top, the foot and the front picture |

## The world
- The inside of a lock, made the way fine locks and watches are: enamel floors with thin metal wire let into them, and moving
  parts finished in small overlapping circles, as a watch plate is. `draw/looks.js` holds the metal and enamel of all twelve.
- What moves is bare metal. What stays is enamel. Nobody has to be told which floor will turn.
- The rim of a moving part, the knob of its lever and the gem on its door are one colour.
- Big gears turn in the dark underneath, seen through every gap.
- Keys have marks as well as colours: a ring, a peak, a square and a cross.
- Odo wears white with a red scarf and a ring of keys on his back, so he can be found on any floor.
- Avoid: stone dungeons, torches, treasure chests, hearts, swords, pixel art, blocky 3D, paper texture.

## The screen
- In play the scene fills the screen and the site's header is out of the way. Pause brings it back.
- The camera stops at the edge of the lock, so a phone isn't half full of darkness.
- A thumb put down anywhere on the picture makes a stick there. Two round buttons sit under the right thumb, and the words on
  them say what they'll do. They turn brass when there's something to do.
- Words sit on solid dark plates.

## Smooth
The rules take fixed steps, 60 a second, and the picture is drawn in between them. The hint is worked out in the background. If
pictures come late, the shadows get plainer first and then the picture gets softer, instead of slower.

## Motion
The scene is the game, so it moves for as long as it is being played. With reduced motion the camera doesn't shake, and the
floor and the hint's lights don't pulse.

## Title face (2026-12-25)

Titles use Pirata One, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
