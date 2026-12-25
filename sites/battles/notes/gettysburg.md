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

## The print
- `soldiers.js` draws every pose on the sheet (eight steps of a march, a charge, load, ram, kneel, fire, hit, drop, down). `figures.js` picks the pose: the step comes from the ground the unit has covered, the rest from its speed, its `wild` and `FIRES`. A unit on the move never fires, and one going back turns round.
- Men follow their unit by up to half a second, which is what makes a line ragged. The front half of a firing line kneels.
- Cannon smoke rises from the guns themselves, so the gun that made it flashes and rolls back. All smoke drifts one way (`WIND`).
- The cream margin of the sheet is gone: round the map is the dark of the stage, with only the word North.
- The camera is closer in steps 2, 3, 5, 6, 7 and 8, and glides.
- Tests: `test/gettysburg-motion.test.mjs`.
