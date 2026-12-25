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
- Cost on 25 Dec: up to about 0.95 million vertices before the near cap was lowered to 340 figures; measure again after any change to `NEAR` or `MOST`.
- Not done: films, broken fences, wheat that stands up, townspeople and farm animals, a real phone.
- Tests: `test/gettysburg-motion.test.mjs`.
