# Battles

Famous battles as moving pictures, each drawn in the art of its own place and time. Live at https://battles.hatethespurs.com (the owner chose the name and address on 2026-12-22).

A merge to `main` that changes this folder deploys it (`.github/workflows/deploy-on-merge.yml`, which then checks the live address). `wrangler.jsonc` holds the site's name and address. The site is files only, with no Worker code, so visits don't count toward the daily request limit (`docs/deploying.md`); `public/_headers` puts the security headers on every page and file.

What is here:

- **Cannae, 216 BC** (`/cannae/`): the battle in six chapters, seen from among the men, as a Roman mosaic come to life. Play, pause, speed, a slider to any moment, Back and Next between chapters, drag to turn, pinch or Ctrl and wheel to zoom, name tags on or off, and a button that hands the camera back. Below the picture: how to read it, the numbers, what happened next, where historians disagree, a note on the art, and the sources.
- **Home** (`/`): one full screen to each battle, with a moving picture made in a craft of its own place (`public/js/plates/`, played by `public/js/plates.js`) and its strategy; then a map and list filtered by strategy, age and place.
- **Help** (`/help/`) and a 404 page.

The other nine battles (Red Cliffs, Agincourt, First Panipat, Siege of Malta, Austerlitz, Ayacucho, Gettysburg, Adwa, Midway) each have their own page, art file and tests here, built the same way. `NOTES.md` says how a battle plugs in and who owns which file.

## How it is made

Plain HTML, CSS and ES modules. No framework and no bundler.

- `public/js/engine/`: the shared player. `timeline.js` (where every unit is at any moment; pure and tested), `camera.js`, `gl.js` (WebGL2 tiles with shadows) `finely.js` (fewer dots on a device that cannot keep up, and all of them again once it can), `player.js` (clock, camera, controls, name tags) and `moment.js` (the one stretch of each battle that is drawn a second time, close up, in the material of its home page picture; `notes/moments.md` lists all ten and what was arranged in each).
- `public/js/<slug>/`: one battle. `battle.js` is the history (units, keyframes, chapters), the art file draws it, `main.js` mounts the player.
- `battles.mjs`: the list of ten, with each one's age, place and map position. The home page is built from it.
- `pages/*.mjs` and `build.mjs`: the pages are written to `public/` by `node pages.mjs`. Then `npm run sync-ds` at the repo root fills the shared top bar and footer.
- `map-data.mjs`: the home page's coastline, made from Natural Earth by `scripts/build-map.mjs`.
- Fonts ship in `public/fonts/` with their licences. Nothing loads from another site.

## Other languages

All ten battles have draft translations in Spanish, German, Chinese, Arabic and Hindi. `public/` holds English only; a deploy builds `dist/` (public plus the translated pages) and serves that. Each translated page says no native speaker has read it.

- `scripts/i18n/languages.json` (at the repo root): the 50 languages, from Unicode CLDR 49 by estimated speakers, one entry per written form (the spoken Arabics share `ar`).
- `i18n/<battle>/<code>.json`: one file per language, keyed by the English text. When the English changes, that line shows in English and `test/i18n.test.mjs` reports the count; `node scripts/i18n-build.mjs <folder>` warns too.
- `node scripts/i18n-strings.mjs gettysburg` lists a page's English strings.
- `node scripts/i18n-build.mjs <folder>` writes a copy of the site with `/<code>/<battle>/` pages, a language switcher and search-engine tags.
- Adding a language is data only: one JSON file (and its row, if it is not one of the 50). Read a sample back against the English before using it.
- Fonts: the battle's own faces wherever they cover the script. Devanagari and Chinese get Noto (serif for reading text, sans for controls) and Arabic gets Amiri (some engines misplace the dots of Noto Arabic), joined to the same family names for those letters only, so weights and digits match English and only the script on screen downloads. After changing a translation, `python3 scripts/i18n/fonts.py <download folder>` (needs `fonttools` and `brotli`) rebuilds `scripts/i18n/client/fonts/` (shared by every translated site).
- Not translated on purpose: titles of sources, and the names lettered into the painted ground.

## Run it

```sh
node pages.mjs                               # rebuild the pages after changing pages/ or battles.mjs
python3 -m http.server 8788 -d public        # then open http://localhost:8788
npm test                                     # node --test test/*.test.mjs
```

## Tests

- `npm test`: the security headers, policy and address (`test/worker.test.mjs`), the timeline and Cannae's history (`test/battle.test.mjs`), each other battle's own test, and the home page (`test/home.test.mjs`: all ten battles listed, only ready ones linked, every map position inside its place's box).
- `test/e2e/play.mjs`: plays the whole battle in Chromium at laptop and phone size with every control and saves screenshots of the opening, the encirclement and the end. It serves `public/` itself. Run it as `PW_DIR=<folder that holds node_modules/playwright> node test/e2e/play.mjs <screenshot folder> [light|dark]`; `QUICK=1` skips the full play. It takes about twelve minutes without a graphics card.
- `test/e2e/plates.mjs`: takes the last moment of each home page picture (`public/plates/`: wide, square, and a strip for the opening). Run it after a picture changes.
- `test/e2e/stills.mjs`: takes one still of each ready battle (`public/stills/<slug>.webp`) for its row on the home page. Run it after a battle's art changes, then `node pages.mjs`. A ready battle without a still is listed in words only.
- `test/e2e/openings.mjs`: takes each battle's first frame (`public/openings/`), which stands in the picture's place until the moving one is drawn. Run it after a battle's art or opening shot changes.

## Not done

- No service worker, so it does not work offline. Sites are not required to (`scripts/check-basics.mjs`), and the pictures are drawn live.
- The security policy in `public/_headers` lets a page load only this site's own files. A page that needs a file from elsewhere, an inline style or a second inline script fails `test/worker.test.mjs` first.
- Not checked in Safari or on a real phone.
