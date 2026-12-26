# Game Night hub: design

The hub is the family's front door, laid out like a game launcher (owner, 2026-12-21: "more like a game hub"): a question and a Players chip row, a **Tonight's pick** card, **Recently played**, then **collection shelves** of game tiles (Party games, Card table, Daily puzzles, Action games, Helpers). Tapping a tile opens a **details sheet** with Play and How to play. The page opens on a violet table top with the pieces out on it (owner, 2026-12-25: each site's design should match what it is for); in dark it is the same table at night. The header and footer are the table's darker edge. Nothing is boxed: each game is its own glossy object in its own colour (`tools/art`), standing on the table with its name under it. No resting shadows, Rubik for everything (redesign, owner 2026-12-22).

## Patterns borrowed (2026-12-21)

- Featured tile at the top, chosen for you: Apple Games' featured game and Steam's library home. Ours is one game a day for the players chosen; "Another pick" steps on.
- Recent shelf first: Steam's "Recent" shelf and the Switch HOME menu's most-recently-played order. Ours remembers what was opened from this page (the games are on other subdomains, so their saved rounds are out of reach).
- Shelves per collection: Steam's custom shelves and Board Game Arena's "Family & Party games" groups.
- A chip row for player count that answers at once: Ludoya's collection filter chips.
- A compact daily set: the NYT Games feed of daily cards; the greeting changes with the time of day ("Today's pick" before 5pm, "Tonight's pick" after).

## Hub has no game rules

The hub is a launcher. It has no rules engine, so there is no `RULES.md`. The filter logic is a pure function in `public/shelf.js`, tested by `test/filter.test.js`; the rest is visual and structural, covered by `test/*.test.js`.

## Tokens

`public/family.css` is the shared file, copied **unchanged** from `packages/game-kit/family.css` (`npm run check-kit` at the repo root fails if it drifts). It is linked first in `index.html`, `404.html` and `error.html`. The hub sets five per-site variables on `:root` (in `styles.css` and `error.css`):

| Variable | Hub value |
| --- | --- |
| `--f-accent` | `#17123A` (ink: the primary button, a pressed filter, the install banner's primary) |
| `--f-on-accent` | `#EFECFF` |
| `--f-display-font` | `"Unbounded"` |
| `--f-bg` | `#D6CEFF` (the table; the light theme has to be a light page, scripts/theme-toggle.test.mjs) |
| `--f-ink` | `#17123A` |

`--f-line` is also set to the ink, because the family's outlined button uses it (the family default is white on black). Spacing `--f-s1..s8`, type `--f-fs-*`, the radius tokens and `--f-tap` come from the family file. The page's own muted text is `#433D6B`; the table's edge (`--band`: header and footer) is `#2A1F6E`.

## Fonts

- **Rubik only.** The `@font-face` (in the kit's `family.css`) declares 100 to 900, the real range of `rubik-var.woff2`. Nothing else is named in a font stack.
- Every control inherits the page font (`button,input,select,textarea,summary{font-family:inherit}`), and `html` turns font synthesis off.
- The test suite checks that every character the UI can print has a glyph in Rubik, so no arrow or tick falls back per glyph.

## Buttons

One filled button per view and the rest are words (underlined), 4px corners, never a pill, no outlines. **Play** on Tonight's pick is the filled primary in the page; the sheet has its own (it is a separate screen). The chosen Players chip is filled. Labels are sentence case.

## Tiles and shelves

- One template, `tile()` in `public/shelf.js`, for every game and helper tool: a link (`a.box`, so the page works without JavaScript) holding the game's picture, the name and one row of icons with a word or number each (owner, 2026-12-24): players, length, devices, offline, TV. The icons are one set in `shelf.js` (24 grid, 2px strokes, `currentColor`); each has a full sentence for screen readers. Shelves have a title only. No pills, no borders. The lift and hard shadow appear only on hover and press.
- Pictures are one set made by `tools/art` from rounded solids (`npm i` there, then `node tools/art/build.mjs`); each takes its colour from `games.js`. A new game needs an entry in `tools/art/objects.js`, in `ART` in `shelf.js` and in the `sw.js` precache list (`test/shelf.test.js` checks all three); until then it can only show its flat mark.
- Colour: `tone()` in `shelf.js` moves each game's colour into one OKLab lightness band per theme, keeping the hue. It colours the flat mark of a game that has no picture yet. The tile carries both pairs (`--cl/--tl`, `--cd/--td`).
- On a phone the two pictures (the pieces, the pick) stand beside their words, not above them, so they are larger and Play is on the first screen at 375x548. From 48rem the top is two columns.
- A tile says its facts in two quiet lines: players, minutes and TV, then the phones and offline. Offline and TV are the icon alone on a tile (its title and hidden words say it); the pick spells them out. Below 40rem the phone icon gives way to its words.
- Tonight's pick and each shelf stand on their own full-width area of colour, light and dark (`--sec-*` in `styles.css`), with the number it holds beside the heading (owner, 2026-12-26: sections were hard to tell apart). The colour runs to the screen edge; no borders or boxes.
- A shelf on a phone scrolls sideways under the thumb: it bleeds to the screen edge, snaps tile by tile (`scroll-snap-type:x mandatory`) and shows 42% wide tiles so the next one peeks in. From 64rem it lies flat, six across. The Daily puzzles and Helpers shelves are compact rows (`box--row`): stacked on a phone, two across from 40rem, five across from 64rem.
- Collections are an id list in `shelf.js` (`COLLECTIONS`), not a games.js field. A visible game that no collection names lands on "More games", so unlocking a game never loses it.
- Players chips: Any, 1, 2, 3-4, 5+. A game fits when its player range overlaps the choice. They filter every shelf and the pick; an emptied shelf hides; the choice is remembered on the device.

## The pieces at the top

The picture at the top is a still (`public/art/hero.webp`) that turns into the same pieces in 3D once the page has loaded: drag one to throw it, tap a die to roll it, tap a pawn to knock it over or stand it up, tap the cards to bring them down. They stay where they land. The blue pawn rocks once on arrival, then nothing moves until it is touched, and drawing stops when all is still. The still stays for reduced motion, a data saver, a very short phone, no WebGL and software-drawn graphics. The source is `tools/play` (`table.js` has the weights and falls, `night.js` the drawing, `team.js` the hidden line-up, `play.js` the hands); `node tools/play/build.mjs` writes `public/js/night.js` with three.js and cannon-es inside. It is loaded after the page and is not in the offline list. A change to a piece's look needs a new still, taken from the same drawing.

## Details sheet

The kit's `<dialog class="f-sheet">`, opened with `showModal()`, so the browser traps focus, closes it on Escape and makes the page inert. Opening pushes one history entry, so the phone's Back button closes it; closing returns focus to the tile. A tap outside closes it. Ctrl, Cmd, Shift and middle clicks on a tile keep their normal meaning (open the game in a new tab). It shows the cover, the about line, Players, How it's played, Good for, Offline, then Play and How to play (`<game>/help`).

## Accessibility and motion

- Keyboard and focus: every control is a real button, link or input. Focus rings are 3px ink and sit 2-3px outside their control.
- Text contrast is at least 4.5:1 on the tint and on the band.
- Taps are at least 44px.
- Motion: a tile lifts 3px on hover, on one soft shadow (Nishant, 2026-12-23: no hard edge on tiles) (hover-capable pointers only) and presses to `.97` (`--f-press`, 120ms); the sheet rises 12px and fades in over 160ms. One ease. All motion is off under `prefers-reduced-motion`. Nothing loops; nothing animates layout.
- Shadows on the family's buttons are hard offsets with no blur. The tiles are the one exception: a soft shadow that is set on hover and press, never animated, while the box moves on transform only.

## Settings

Owner, 2026-12-21: simple automatic dark mode, with the choice behind a settings page. A **Settings** button by the count line opens a sheet (the same native dialog): **Theme** (Automatic, the default, then Light and Dark) writes the family's shared `theme` cookie (`Domain=.hatethespurs.com`) and localStorage key, the ones the head theme script reads on every Game Night page, and Automatic clears them; **Motion** (Automatic follows the device, Reduce sets `data-motion="reduce"`, which turns off the tile lift and the sheet slide here); **Clear recently played**. The header's sun and moon toggle stays until the family removes it centrally.

## Helper tools

Each entry in `public/games.js` has a `kind`. `"game"` puts it on a collection shelf and makes it a candidate for Tonight's pick. `"helper"` puts it on the Helpers shelf, under the games, and it is never the pick. A helper may set `kicker`, its note line ("Helper tool for Brass: Birmingham"). Brass Wallet is the first helper.

## Hidden games

Quest Night, The Gilded Chamber, Two Truths and Table Questions are hidden from the hub (owner, 2026-12-21: "too many games that are all kinda mid"); their code and sites stay. Black Aces and Waystone stay hidden too. Flip `visible` in the game's `app.json`, then `npm run build-registry` at the root and `node scripts/prerender-games.mjs` here.

## Footer

`public/footer.js` (`window.gnFooter`) builds a family `.f-footer` under the shelves: a Credits expander for the Rubik licence only. The boxes are the links to every game and helper tool, so the footer does not repeat them. Credits is underlined like a link, and its tap target is at least 44px. It is prerendered too.

## 404 and error pages

`public/404.html` and `public/error.html`, styled by `public/error.css`: violet ground (inlined before the stylesheet), the three-card mark, a heading, one short Rubik sentence, a primary "Go to Game Night home" and a secondary "See all games". No gradients, no scripts, `hyphens:none`. The worker (`src/worker.js`) serves `/404.html` with status 404 and `/error.html` with 500.

## Build and tests

- `node --test test/*.test.js` runs the unit suite (no network, no browser).
- `test/e2e/` drives Chromium (see the README); it is separate from the gate.
- `node scripts/build-deploy.mjs <out.js>` runs the gate first (no bypass), refuses a stale `public/sw.js`, then writes the upload function.
- After any change in `public/`: restamp `VERSION` in `public/sw.js` from `computeVersion()` in `scripts/sw-version.mjs`.

## QA checklist

- [ ] 360, 390, 768, 1280 px, light and dark: no page sideways scroll; shelves scroll on a phone with the next tile peeking; flat on a laptop.
- [ ] Players 5+: only games for five or more; an emptied shelf hides; the pick changes to one that fits.
- [ ] Tap a tile: the sheet opens; Escape, Close, a tap outside and the phone's Back each close it and focus returns to the tile.
- [ ] Keyboard only: Tab reaches the chips, the pick's buttons, every tile and the footer.
- [ ] Reduced motion: no hover lift, no press shift, no sheet slide.

## Title face (2026-12-25)

Titles use Unbounded, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
