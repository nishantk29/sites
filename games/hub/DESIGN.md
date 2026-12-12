# Game Night hub: design

The hub is the family's front door: a **flat game shelf** on warm paper. Each game is a coloured box with a 3px ink outline and a hard offset shadow, in one uniform grid. A left rail holds the headline, search and filters ("Pick a game" and "Filter"). Geist for everything. The games keep their own accent colour; the hub's own action colour is ink.

## Hub has no game rules

The hub is a launcher. It has no rules engine, so there is no `RULES.md`. The filter logic is a pure function in `public/shelf.js`, tested by `test/filter.test.js`; the rest is visual and structural, covered by `test/*.test.js`.

## Tokens

`public/family.css` is the shared file, copied **unchanged** from `packages/game-kit/family.css` (`npm run check-kit` at the repo root fails if it drifts). It is linked first in `index.html`, `404.html` and `error.html`. The hub sets five per-site variables on `:root` (in `styles.css` and `error.css`):

| Variable | Hub value |
| --- | --- |
| `--f-accent` | `#1B1A17` (ink: the primary button, a pressed filter, the install banner's primary) |
| `--f-on-accent` | `#F4EFE6` |
| `--f-display-font` | `"Geist"` |
| `--f-bg` | `#F4EFE6` (warm paper) |
| `--f-ink` | `#1B1A17` |

`--f-line` is also set to the ink, because the family's outlined button uses it (the family default is white on black). Spacing `--f-s1..s8`, type `--f-fs-*`, the radius tokens and `--f-tap` come from the family file. The page's own muted text is `#4D4A42` (7.7:1 on the paper).

## Fonts

- **Geist only.** The `@font-face` (in the kit's `family.css`) declares 100 to 900, the real range of `geist-var.woff2`. Nothing else is named in a font stack.
- Every control inherits the page font (`button,input,select,textarea,summary{font-family:inherit}`), and `html` turns font synthesis off.
- The test suite checks that every character the UI can print has a glyph in Geist, so no arrow or tick falls back per glyph.

## Buttons

Exactly the family's three looks: the filled primary, the outlined secondary and the red-outlined danger (the hub has no danger action). The hub gives them a 3px ink outline and a 4px corner (`--f-r-inset`), never a pill.

- **Pick a game** is the one filled primary on the page. It marks, focuses and scrolls to a random visible box; it does not navigate away, so a tap on the box itself does the opening.
- **Filter** opens the panel (secondary, `aria-expanded`).
- Filter choices are secondary buttons with `aria-pressed`. A pressed choice takes the primary look, so the panel shows which filters are on without a new style.
- **Clear filters** (secondary) sits in the empty state.
- Labels are sentence case, Geist, `white-space:nowrap`.
- The install banner (`pwa-install.js`, a shared script we do not edit) is restyled in `styles.css`: a paper card with the ink outline and hard shadow, ink primary, outlined secondary.

## The shelf

- One template (`public/shelf.js`, `box(game)`): a link with a flat SVG mark, the name, the tag, and a meta block (players and situations). The game's about line is the link's `title`.
- **Cards size to their content.** No fixed height: padding (`--f-card-pad`, 16px, 24px from 740px) on every side, so text never touches the border; a grid row is as tall as its tallest card. A card is a head row (32px mark + name), one description (17px), then tags pinned to the bottom: a filled players tag (`5-10 players`, `5+ players`) and one or two outlined lowercase context tags (`big group`, `living room`), 15px/700. Descriptions are one imperative sentence, 60 characters or fewer.
- The last card on a shelf spans the cells left in its row (`lastSpan` in shelf.js, set by app.js; CSS does the same before JavaScript), so the right edge is never ragged. The main column ends 48px above the footer and the helper shelf sits 48px under the games.
- In dark the card outline takes the card's own colour and the one cream hard shadow stays, so outline and shadow never read as a double edge.
- Card text is ink or cream, whichever reads better on the card colour, in both themes (`test/shelf.test.js` checks 4.5:1 for every game).
- Columns follow the room the shelf gets (container queries on `.main`): **1** under 34rem, **2** from 34rem, **3** from 48rem. There is no fourth column.
- Colour arrives as two custom properties on each box (`--c` the fill, `--t` the text), from `games.js`. No per-game CSS.
- Box type: the name is `clamp` sized and holds two lines; the tag and meta are fixed small sizes.
- No planks, no tilt, no shelf-row lines: they would have to follow the column count, and the uniform grid does not need them.

## Filters

- Three groups: **Where** (All, Living room, Road trip, Dinner, Big group), **How many people?** (Any, 2, 3, 4, 5, 6, 8, 10, 12+) and **How it's played** (All, One phone, Everyone's own phone, Secret roles, No setup). The search is a text box that matches names and alternate names. All filters combine.
- A game fits a group size when that size is inside its `min`..`max` (`max: null` means no upper limit). "12+" means a game fits when 12 is inside its range.
- The **count line** is `aria-live="polite"` and reads as a sentence: "6 games fit 5 people", "2 games for dinner with one phone", "No games fit 4 people for road trip". With no filter on it also names the helper tool ("11 games, plus 1 helper tool"), so the number always matches the cards.
- With no matches the empty state says so and offers **Clear filters**.
- Without JavaScript the search, filters, pick button and count line are hidden (they carry the `hidden` attribute), and every visible box still shows as a link.

## Accessibility and motion

- Keyboard and focus: every control is a real button, link or input. Focus rings are 3px ink and sit 2-3px outside their control.
- Text contrast is at least 4.5:1 on the paper and on every box colour.
- Taps are at least 44px.
- Motion: a box lifts 2px on hover (hover-capable pointers only) and presses to `.97` (`--f-press`, 120ms). One ease. All motion is off under `prefers-reduced-motion`. Nothing loops; nothing animates layout.
- Shadows are hard offsets with no blur, and the box moves on transform only, so the shadow stays put.

## Helper tools shelf

Each entry in `public/games.js` has a `kind`. `"game"` puts the box on the games shelf, where the filters, the count line and "Pick a game" act. `"helper"` puts it on a second shelf, under a "Helper tools" heading, which shows every visible helper. It leaves the page while a search or filter is on, and it is never picked. A helper may set `kicker`, a short line shown on its box ("Helper tool for Brass: Birmingham"). Both shelves render through one template (`box()` in `public/shelf.js`), so the boxes match. The shelf filter in `shelf.js` (`matches`, `pick`) only accepts `kind: "game"`. Brass Wallet is the first helper.

## Gilded Chamber

The Gilded Chamber has no special look any more: it is a box like every game, in its own colours (`#F07A22` fill, `#2A0606` text) and its own copy. Its colours and copy are pinned word for word in `test/shelf.test.js`.

## Footer

`public/footer.js` (`window.gnFooter`) builds a family `.f-footer` under the shelves: a Credits expander for the Geist licence only. The boxes are the links to every game and helper tool, so the footer does not repeat them. Credits is underlined like a link, and its tap target is at least 44px. It is prerendered too.

## 404 and error pages

`public/404.html` and `public/error.html`, styled by `public/error.css`: paper ground (inlined before the stylesheet), the three-card mark, a heading, one short Geist sentence, a primary "Go to Game Night home" and a secondary "See all games". No gradients, no scripts, `hyphens:none`. The worker (`src/worker.js`) serves `/404.html` with status 404 and `/error.html` with 500.

## Build and tests

- `node --test test/*.test.js` runs the unit suite (no network, no browser).
- `test/e2e/` drives Chromium (see the README); it is separate from the gate.
- `node scripts/build-deploy.mjs <out.js>` runs the gate first (no bypass), refuses a stale `public/sw.js`, then writes the upload function.
- After any change in `public/`: restamp `VERSION` in `public/sw.js` from `computeVersion()` in `scripts/sw-version.mjs`.

## QA checklist

- [ ] 320, 390, 768, 1024 and 1440 px: no horizontal scroll; every box the same size at each width; no text clipped.
- [ ] Road trip with 4 people: the filtered count and the empty state read correctly; "Clear filters" restores the shelf.
- [ ] Keyboard only: Tab reaches search, Pick, Filter, every choice, each box, the footer; Enter and Space work on every button.
- [ ] Reduced motion: no hover lift, no press shift, no transition.
- [ ] Unknown path shows the 404 page with status 404; a forced error shows the error page with 500.
