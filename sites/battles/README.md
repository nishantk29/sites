# Battles

Famous battles as moving pictures, each drawn in the art of its own place and time. Working name; the name and address are not decided.

Not live. There is no `wrangler.jsonc`, so a merge cannot deploy it, and it is not listed on sites.hatethespurs.com.

Built so far:

- **Cannae, 216 BC** (`/cannae/`): a Roman floor mosaic that plays the battle in six chapters. Play, pause, speed, a slider to any moment, Back and Next between chapters, drag to turn, pinch or Ctrl and wheel to zoom, name tags on or off, and a button that hands the camera back. Below the picture: how to read it, the numbers, what happened next, where historians disagree, a note on the art, and the sources.
- **Home** (`/`): the Cannae mosaic, live, as the picture; then all ten battles on a world map and in a list, with filters by age and by place. A battle that is not ready shows as planned and has no link.
- **Help** (`/help/`) and a 404 page.

The other nine battles (Red Cliffs, Agincourt, First Panipat, Siege of Malta, Austerlitz, Ayacucho, Gettysburg, Adwa, Midway) are built on their own branches on top of this one. `NOTES.md` says how a battle plugs in and who owns which file.

## How it is made

Plain HTML, CSS and ES modules. No framework and no bundler.

- `public/js/engine/`: the shared player. `timeline.js` (where every unit is at any moment; pure and tested), `camera.js`, `gl.js` (WebGL2 tiles with shadows) and `player.js` (clock, camera, controls, name tags).
- `public/js/<slug>/`: one battle. `battle.js` is the history (units, keyframes, chapters), the art file draws it, `main.js` mounts the player.
- `battles.mjs`: the list of ten, with each one's age, place and map position. The home page is built from it.
- `pages/*.mjs` and `build.mjs`: the pages are written to `public/` by `node pages.mjs`. Then `npm run sync-ds` at the repo root fills the shared top bar and footer.
- `map-data.mjs`: the home page's coastline, made from Natural Earth by `scripts/build-map.mjs`.
- Fonts ship in `public/fonts/` with their licences. Nothing loads from another site.

## Run it

```sh
node pages.mjs                               # rebuild the pages after changing pages/ or battles.mjs
python3 -m http.server 8788 -d public        # then open http://localhost:8788
npm test                                     # node --test test/*.test.mjs
```

## Tests

- `npm test`: the timeline and Cannae's history (`test/battle.test.mjs`), and the home page (`test/home.test.mjs`: all ten battles listed, only ready ones linked, every map position inside its place's box).
- `test/e2e/play.mjs`: plays the whole battle in Chromium at laptop and phone size with every control and saves screenshots of the opening, the encirclement and the end. It serves `public/` itself. Run it as `PW_DIR=<folder that holds node_modules/playwright> node test/e2e/play.mjs <screenshot folder> [light|dark]`; `QUICK=1` skips the full play. It takes about twelve minutes without a graphics card.
- `test/e2e/hero.mjs`: remakes `public/cannae.jpg`, the still shown before the live picture starts and under reduced motion.
- `test/e2e/stills.mjs`: takes one still of each ready battle (`public/stills/<slug>.webp`) for its row on the home page. Run it after a battle's art changes, then `node pages.mjs`. A ready battle without a still is listed in words only.

## Not done

- No Worker config, service worker, security headers or hub listing. Those come with the decision on its name and address.
- Not checked in Safari or on a real phone.
