# Film renderer

Makes the film on `/how/gas-simple-cycle/`. Development only: nothing in this folder is served, and frames are never committed.

The machine is built from code (`src/scene.js`), so there are no model files. Each frame is drawn many times with small shifts of time, lens and pixel, then averaged, which gives motion blur, depth of field and smooth edges. The first surface each pixel sees is rasterised; shadows, reflections and bounced light are ray traced through a tree of triangles per moving body (`src/shaders.js`). The flame, hot gas, mist and plume are volumes in the same shader. It needs WebGL2 with float blending, and runs in Playwright's WebKit, which uses Metal on a Mac.

| File | What it holds |
|---|---|
| `src/scene.js` | the machine, in metres, and the material ids |
| `src/geom.js` | mesh builder: solids of revolution, blades, tubes, boxes |
| `src/flow.js` | the air and gas streaks, and their colour from cold to hot |
| `src/shots.js` | camera moves for the wide and phone cuts, when each part wakes up, shaft speed, label positions |
| `src/shaders.js`, `src/renderer.js` | light, materials, volumes, final grade |
| `render.mjs` | runs it: stills, or the whole film in one second chunks |
| `encode.sh`, `labels.mjs` | the shipped files |

## Render again

Needs Node, ffmpeg and the repo's own Playwright with WebKit.

```sh
cd sites/power/tools/film
npm install
OUT=/tmp/film
node render.mjs still wide 2.6,7.4,11.2,14.6,19.4,23.9 32 $OUT/still-   # look first
node render.mjs film wide 32 $OUT      # 1440 x 810
node render.mjs film tall 32 $OUT      # 896 x 1120, for phones
./encode.sh $OUT                       # writes public/how/gas-simple-cycle/film/
node labels.mjs                        # label positions from the same cameras
```

`film` skips chunks that already exist, so after a change delete only the seconds that changed. `SCALE=0.4` with 10 samples makes a rough cut of the whole film in about three minutes. `./sheet.sh wide 24 0.5 $OUT/s t1 t2 t3 t4 t5 t6` puts six moments on one sheet.

## Rules of the picture

- Air flows left to right. Compressor rows shrink towards the combustors and turbine rows grow towards the exhaust.
- One shaft carries the generator rotor, compressor and turbine, so they share one angle (`angle()` in `shots.js`). It never turns more than about a third of a blade gap per frame, or the blades would seem to run backwards.
- Streaks are blue when cold, amber once squeezed and orange after burning. They keep an even speed through the compressor, so they crowd together as the passage narrows.
- No words in the picture. Labels are HTML, placed from `labels.json`.
- Steps are four seconds each. The encoder puts a keyframe at every second so jumping to a step is quick.

three.js and three-mesh-bvh (both MIT) are used only here, to build the triangle tree. Neither is shipped.
