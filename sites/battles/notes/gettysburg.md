# Gettysburg: the quilt and the movement pass

`notes-gettysburg.md` (one folder up) has the sources and the choices made first. This is what came after.

## The quilt of Pickett's Charge (step 9, clock 133.2 to 150)
What it shows and what is arranged is in `notes/moments.md`. Files, all in `public/js/gettysburg/`:
- `charge.js`: no drawing. Which triangle is where at any moment, when it falls, which shot does it, and every size that depends on the picture (`layout`). `seam()` is the quilt's own clock.
- `bedcover.js`: the outlines of everything that is not a soldier. `cottons.js`: the shaders (prints, light, fold, thread, batting, the throw). `quilting.js`: the renderer. `quilt-moment.js` mounts it.
- The fields are cut once into two pictures, colour and facing, so a frame is one full-screen pass plus 224 folding pieces, the stitches (about 4,000 on a laptop, all worked out beforehand) and some 70 tufts of batting.
- Delete the frame buffer before its render buffers. The other way round, Chromium silently stops drawing to the page.
- The triangles are at least 14 points on every screen; `layout` gives up files, not size.
- Tests: `test/gettysburg-quilt.test.mjs`.

## The print (second pass)
- The reader now stands on the ground where each step happens. `main.js` gives every step two to four standing places (`walk`); a shot reads the
  slider for the time, because the player has no hook for several places in one step. The camera turns about a point at height 0, so `on` aims it
  past men who stand on a hill. On the two wooded hills it stands below and looks up: from behind the crest the hill itself hides the line.
- Soldiers are jointed models (`men.js`), swung in `strokes.js` from what `figures.js` says each is doing: stride from the ground covered, lean on a
  climb, front rank kneeling, load with the ramrod, aim, fire on each man's own beat, run, fall, lie where he fell (`graves`). A line fires when it
  stands inside one of the battle's `FIRES` or is `wild` and halted. Officers, colours and drummers are among a unit's own figures. Cavalry that
  halts gets down: every fourth trooper holds horses behind the line. Gun crews, limbers, teams and wagons are dressing, not in `UNITS`.
- Far men use a 5-times cheaper model in the page key's blue and red, and are drawn larger from high up so the fishhook reads as lines.
- `lithograph.js`: sky with clouds and the blue line of hills, haze by distance, long gold evenings, a blue dusk instead of night, heat on 3 July.
  Shadows are the cheap model pressed on the ground through the stencil. `country.js`: worm fences, the stone wall, log breastworks, boulders,
  gravestones, barns, and `trodden` (ground a division has crossed stays worn).
- Men are 0.85 of a field unit tall, houses 1.5 and trees 1.35 times their surveyed size; the relief is unchanged (7 times).
- Never put a `//` comment inside a one-line shader string: it swallows the rest of the program.

## The print (third pass, 25 Dec)
- Ranks are closed. `drill()` in `figures.js` gives every foot soldier a file, a rank and a company: two ranks, files 0.4 apart, companies of eight
  files with a gap, officers and drummers behind. The count is the unit's own. As `wild` rises past 0.3 the men spread back over the unit's
  whole ground. Cavalry keep the engine's places (a thin dismounted line).
- The nearest unit is filled first, so the 225 full models go to the men in front. Gun crews are full models only within 17 units.
- Trees and crops are their own sheet (`paintTrees`, `GROW`): two oaks, two tall forest trees, a cedar, an orchard tree, scrub, a tree a shell
  has gone through, a clump of wheat, grass, corn, weeds. No outline round a whole tree: stippled masses, dark underneath. The drawing shader
  leaves out trees in a cone between the eye and where the line of sight meets the ground (`aim`), and any within 5 to 9 units of the eye.
- `buildGrowth` in `country.js`: standing wheat in the Wheatfield (it lies down where `trodden` says a division has crossed), a patch of corn
  west of McPherson's Ridge, and tufts round each standing place (`STANDS`; add a place there when a camera moves).
- Smoke: besides each shot's puff, every `FIRES` line leaves a bank that thickens while it fires and thins for 11 s after. Puffs live in one
  block of numbers and are sorted by index: nothing is allocated per frame.
- The lettered names are their own texture and fade out as the eye comes below about 30 units. Lot lines on the ground are thin straight
  lines now; the zigzags turned into cracks close to.
- Light: mist in the low ground before about 8 am (`mist`); on 4 July rain from 8 am (`rain`: grey light, slanting strokes over the print).
  That it rained on 4 July is not on the page; it is in every account of the retreat (Imboden, "The Confederate Retreat from Gettysburg",
  Battles and Leaders vol. 3). The wagons of wounded on the Chambersburg pike from clock 164 are dressing, like the ambulances on the field
  after 156.5, the hospital tents, the cattle at Culp's farm and the people at their doors in Baltimore Street.
- Cameras: `from({ ex, ez, h, yaw, pitch })` in `main.js` places the eye itself; `raw` skips the lift for the target's height. The relief is
  seven times too tall, so a low eye behind a crest sees only the crest. `/tmp` scripts are gone; to scout a place, march a ray from the eye
  to each unit's ends against `heightAt` before rendering.
- Town houses stand 1.02 back from their street (was 0.75), which leaves a street a man can stand in.
- Cost on 25 Dec, third pass: 903k vertices at the peak sampled (131 s). `cost` at 4 times slowdown on a machine shared with two other
  renders read 9.6 ms middle and 45 ms at the 95th for 126 to 133 s, and 8.8 and 12.7 ms for a quiet wide stretch (60 to 64 s) in the same
  minute, so the number is the machine's as much as the page's. Measure again on a quiet machine.
- Not done: chickens, men who keep out of houses in the town, a real phone.
- Tests: `test/gettysburg-motion.test.mjs`.

## Round three: one camera path

- The camera is one path in `public/js/gettysburg/views.js` (`main.js` hands the player a single shot that reads it). Most rows give the
  eye itself (place, height over the ground, the point looked toward, tip), because the ground is hilly; a repeated time is a break, which
  `engine/glide.js` flies over the heads, as it does for Next, Back and the slider.
  `test/gettysburg-views.test.mjs` keeps the eye out of the ground and keeps every frame that Next lands on clear of a cut.
- Houses are lower than a man is tall (men are drawn far larger than life), so a view from inside a street does not work: the eye is at
  roof height. The retreat is watched from the open ground north of the town, then from behind the men climbing Cemetery Hill.
- Dusk is seen from the foot of both hills, behind the attackers, with the defenders against the last light: the attacks came from the east,
  so the sunset really was behind the Union men. Culp's Hill is a steep cone here, and a view from the top or along the wall shows only
  bare slope. Johnson's men stop outside Greene's log wall (`test/gettysburg-views.test.mjs` holds them there), and what the firing
  leaves lying is thinned with `bank` in `FIRES`, because the usual bank hid the wall and both lines.
  Between 109 s and 122 s the rule that clears trees from the artist's line of sight clears only a narrow way (`aim.w` of 2 in
  `strokes.js`), so the picture is among trunks and leaves.
- The horse has a rump, belly, deep girth, arched neck, long head, mane, tail, jointed legs with black points, a blanket and a saddle.
- Hachures on the painted map are finer and paler; near the eye the crayon strokes are finer and there are daisies and buttercups.
- The wagons of wounded start at 158 s, and more keep coming, so the last ten seconds have a train going past.
- Dawn (0 to 14 s) is seen from behind the troopers at the rail fence, over their caps, along the pike to the ridge. Buford's 28 figures
  stand a field unit apart, so sixteen more troopers, an officer and a guidon are dressing near the eye (`figures.js`, outside `UNITS`).
  Waiting troopers kneel or stand with carbines up; the held horses are five units behind the line and only every second holder has a pair.
- Cast shadows are at most 1.15 times a figure's height and paler: at low sun they ran across the ground as long dark smears.
- A gun is tipped to the slope it stands on (the `lean` number of its record), so the one on Little Round Top no longer hangs level in the air.
- Dusk: nights are lifted (`night` times 0.6), a warm strip is left low in the sky, and at Culp's Hill volleys light the whole scene for
  a moment. The flare follows battle time, not the reader's clock, so a held step or reduced motion shows a still.
- From 120 s the crews of the Confederate gun line load (ram, one kneeling at the trail) before the guns open at 130 s. The page's 1 o'clock is
  131 s and 126 s is still mid-morning, so nothing fires earlier.
- Speed: a CPU profile of 126 to 131 s shows under one percent of the time in this battle's script (about 30 ms in 5 s); the rest is the
  software drawing itself. Per-frame script work is not what the cost figure measures here.

## Up close (25 Dec)

- Three grades of figure now. `near.js` draws a man round (5,400 to 8,100 corners) when he is within 9.5 units of the eye, at most 54 at once;
  then the full model of `men.js` out to 24; then the cheap one. Horses, riders, guns and limbers are drawn round within 14 (`STABLE`). Nobody
  is drawn nearer than 2.45 (`LAP`): the camera's near plane is at 2, and a man it cuts leaves only a hand or a boot in the picture.
- Faces, hair, beards, buttons and folds are drawn by the shader (`faceAt` in `strokes.js`) on every head, from the man's `luck`, in the
  print's flat colours. Heads are joints 1 (on foot) and 23 (in the saddle or on a wagon seat).
- The national flag has 34 stars and 13 stripes. The thirty-fifth star, for West Virginia, was added on 4 July 1863, the day after the battle.
- The retreat: wagons with canvas on hoops, wheels that turn with the ground covered (the last number of the record), a driver, and walking
  wounded with an arm in a sling (`confederate-hurt`, role 6). The last view stays south of the pike; it used to cross it, through the wagons.
- From 44 to 50 s the reader stands in front of the first houses, not among them. From the old place a wall filled the picture for four
  seconds while the slider ran. No step stops there, so no still of the steps showed it: look at the seconds between the steps too.
- `men()` takes the camera's matrix and leaves out whoever is outside the picture (2.6 units of margin for shadows). At 130 s that took the
  load from 2,117k corners to 1,241k. The same count on the version before this one was 856k. At 53 s it is 1,025k, and script time for 50 to
  53 s at 4 times slowdown is 6.4 ms middle and 9.9 ms at the 95th (before: 7.0 and 12.3).
- Grass that has been walked on springs back to 70 percent of its height, and corn and wheat stay down; nothing grows in a road (`TRACKS` in
  `country.js`). Tufts are pulled toward the eye much less than trees, or they are drawn over a man's coat.
- Horses are bay, brown, dark, chestnut or grey, by `luck` (`dress` in `strokes.js`).

## Smoother men (25 Dec)
- Buford's troopers fight on foot until clock 27.5 (`mounts`), fall back through the First Corps with their horses led beside them, and mount
  behind the reader's back. Before, the whole line turned into riders in one frame. Farnsworth's men are mounted throughout.
- The first morning view stands behind the southern end of Buford's line above Willoughby Run, with Heth's men coming down the pike; the
  afternoon view stands behind the middle of the Eleventh Corps. The First Corps and Sickles's men come a little earlier, so both are seen
  coming. The hours on 2 July follow: 1 pm at clock 68, 4 pm at 78.
- The fallen fall from the stance they had. `test/gettysburg-motion.test.mjs` walks the whole path thirty times a second.
- The two far ranges are painted in the sky (`SKY_FS` in `strokes.js`): rough crests, crayon on their sides, paler at the foot, and the country before them
  goes pale green with distance. As one flat blue band they read as a lake.
