# First Panipat: how it is built

Seven chapters, 100 seconds, 100 men per figure. The reader stands among the riders, inside a picture in the manner of the battle scenes
Akbar's painters made for the Baburnama in the 1590s: flat bright colour, fine dark outlines, curled clouds, pastel rocks, tufts of flowers.
There is no page, border or paper. The research and its sources are in `panipat-NOTES.md`.

## Files (`public/js/panipat/`)
- `battle.js`: chapters, units, when the guns fire (`SHOTS`), the cart line, the town, the ditch. No art in it.
- `figures.js`: the painter's colours and what each kind wears (one row of a dye table per look). Babur's side is warm, the Sultan's cool, on coats and on horse cloths.
- `moves.js`: pure. Every figure's own path, worked out once: his place in the ranks, how the wings wheel, stride tied to ground covered. Poses, archers, matchlock drill, elephants, how a man and his horse fall.
- `views.js`: the eye's path, one row per place. Next lands a second before the following step, so those frames were chosen first.
- `near.js`, `elephant.js`: people, horses, arms and elephants carved in the round, part by part, at four grains. The joints are `engine/bones.js`.
- `country.js`, `carts.js`, `backdrop.js`: carts, screens, guns, town, tents, trees, smoke; the sky's clouds and the ring of rocks; grass and flowers; the town's name on the ground.
- `extras.js`: people outside the armies (gunners, the parasol bearer, drummers, drovers), who carries which standard, gun smoke, dust.
- `gouache.js`: every shader. `painting.js` puts it together. `enamel.js` and `press.js` are the close-up (notes/moments.md).

## Shared with Agincourt
`engine/bones.js`, `anatomy.js`, `brush.js`, `trodden.js`, `pace.js`, `things.js`, `studio.js`. A change there must leave Agincourt as it was: look at both.

## Traps
- Rows of `views.js` and paths in `moves.js` depend on each other: whoever would pass within a horse's length of the eye goes round it (`goRound`). Move the eye and the crowd parts somewhere else.
- A push outwards from a point flips sides when a man crosses the point, and he jumps. Work out the direction once, from where he passes closest, and keep it.
- The living draw away from the fallen Sultan from 79 so that he can be seen, and close up again as they leave.
- The rows after 63 are under the close-up until 76, but the reader can still draw back and see them.
- Smoke is balls that shrink, not clear sheets: sheets sorted wrongly and tore.

## Cost
- 766,000 to 1,449,000 triangles a frame on a laptop and 390,000 to 752,000 on a phone, shadows included; Agincourt is 627,000 to 1,258,000 and 398,000 to 631,000. Script 1 to 2 ms a frame here.

## Checks
- `test/panipat.test.mjs`: places, numbers, and what the page must say. `test/panipat-moves.test.mjs`: standing units do not walk, nobody covers more ground than his legs can, the dead stay put. `test/panipat-views.test.mjs`: the eye's height, who is in the picture where Next stops, nobody in the reader's face, the carvings, side colours.
- `PW_DIR=<folder with playwright> node test/e2e/panipat.mjs <folder> light` (then `dark`).
- Not tried on a real phone or in Safari.
