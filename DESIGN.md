# Game Night hub: design

The hub is the family's front door: a **shelf of boxed games**. One full-screen card per game, each in its own art, all in the same box.
Black base, Rubik for everything, one gold primary (Play). This is the hub section of the family system; the games keep their own accent and display font.

## Hub has no game rules

The hub is a launcher. It has no rules engine, so there is no `RULES.md`. What is testable is visual and structural, and `test/*.test.js` covers it.

## Tokens

`public/family.css` is the shared file, copied **unchanged** from `/workspace/code-team/shared/family/family.css` and linked first in `index.html`, `404.html` and `error.html`. The hub sets the four per-site variables on `:root` (in `styles.css` and `error.css`):

| Variable | Hub value |
| --- | --- |
| `--f-accent` | `#F2C14E` (gold: Play, and the install banner's primary) |
| `--f-on-accent` | `#2A0508` |
| `--f-display-font` | `"Rubik"` (the hub has no display face) |
| `--f-bg` | `#0B0B0D` |
| `--f-ink` | `#fff` |

Spacing `--f-s1..s8`, type `--f-fs-*`, radii, `--f-tap` and `--f-header-h` come from the family file. The header is `.head.f-header` (title in `--f-fs-lg`, 900 weight). Sheet title is `--f-fs-2xl`, sheet text and search are `--f-fs-md`, search results' count is `--f-fs-xs`.

## Fonts (brief item 1)

- **Rubik only.** Everything on the hub, the 404 and the error page is Rubik. The `@font-face` now declares **300 to 900**, which is the real range of `rubik-var.woff2` (its `wght` axis). It used to declare 500 to 900, so anything lighter was clamped.
- Every control inherits the page font: `button,input,select,textarea,summary{font-family:inherit}`. The browser default for buttons and inputs is the system font (Arial on many devices), which is where a fallback shows up. `html` also sets `font-synthesis:none`.
- Where Arial really came from: the deployed (embedded) worker answered unknown paths with a bare `Not found` text response, which renders in the browser's default font. It now serves `404.html`. The test suite also checks every character the UI can print has a glyph in Rubik, so no arrow or tick can fall back per glyph.
- Install banner (`pwa-install.js`, a shared file we do not edit): its own CSS inherits the font; `styles.css` finishes the job (Rubik token, no wrapping, pill shape).

## Buttons and colour (item 2)

Exactly three looks, all from family.css: gold filled primary, outlined secondary, red-outlined danger (the hub has no danger action).

- **Play** (sheet) is `.f-btn.f-btn--primary`, full width, sized as on main: 76px tall, 34px label, weight 900, with the drop shadow and press. It is the one primary on that screen: gold on every sheet except **The Gilded Chamber**, whose sheet is part of the Gilded look, so its Play stays cream (`#FFE9C7` on `#3A0A0A`, as on main) and that screen has no gold button.
- Home screen: no gold button at all. The "Tap to play" chip on a card is a label inside the card, not a button (the card is the button).
- Install banner: "Install app" is the gold primary, "Not now" the outlined secondary (the string is "Not Now" in the shared script). While a sheet is open the banner is held back (`data-pwa-quiet`) so Play is the only gold button.
- 404 and error pages: "Go to Game Night home" gold primary, "See all games" outlined secondary.
- Labels are sentence case, Rubik, `white-space:nowrap`.

## The shelf (item 11)

- Every game card is built from one template and shares one frame: same radius (30px), padding (26/40/28/24), gap, layer stack (`base`, `l1..l3`, optional `fx`), badge position and text block: **name, tag, players, "Tap to play"**. Per-game rules only set colour variables.
- **Coming soon** is the same card: same frame and layers, its own art (a closed box with a question mark, a lock badge), text block "New games coming soon", "A new game unlocks every month.", a hidden players line (`visibility:hidden`, `aria-hidden`: the count is unknown, the slot keeps its space so the block lines up), and a "Coming soon" chip in the chip slot. The old dashed, centred, differently padded shell is gone. It is not a link and does not open the sheet.
- Scroll-snap and the progress rail are unchanged: one dot per shelf item (games + coming soon).
- **Footer:** the last snap stop under the shelf, outside the rail and search. See below.

### Gilded Chamber exception

The Gilded Chamber's card look is unchanged: art layers, colours (`#F07A22` base, `#2A0606` ink, `#7A1410` badge), badge and text treatment. The `gilded` entry in `games.js` and every `.g-gilded` CSS rule are byte-identical to `origin/main` (tests enforce it), and so are the Gilded sheet's colours, badge and cream Play button. **Frame change: none.** All cards already shared the frame, so nothing had to move; the soon card was brought to the Gilded/Mafia/Quest frame, not the other way round.

## Footer (item 12)

A family `.f-footer` in its own final snap stop below the coming-soon card: one row of game links by name (only visible games), and a small "Credits" expander (Rubik licence). Every link and the summary is at least 44px tall. Titles are descriptive ("Play Mafia Night: 5 or more players, Secret roles. One long night."). It has extra right padding so links never sit under the rail, and extra bottom room while the install banner shows. Built by `public/footer.js` (`window.gnFooter`).

## 404 and error pages (item 10)

`public/404.html` and `public/error.html`: noir (inline `#0B0B0D` before CSS), the three-card mark, heading "This page slipped into the shadows", one short Rubik sentence-case line, gold full-width "Go to Game Night home" (`https://gamenight.hatethespurs.com/`) and a secondary "See all games" (`/`). `hyphens:none`, no soft hyphens. Styles in `public/error.css` (family.css first). JS-free.

The worker (`src/worker.js`, and the same logic embedded by `scripts/embed.mjs`): an assets 404 serves `/404.html` with status 404; a thrown error serves `/error.html` with status 500 (plain 500 text if even that fails); both `no-cache`. `games.hatethespurs.com` still 301s to the hub.

## Motion

`:root{--dur-scale:2}`; every CSS duration and delay is `calc(<ms> * var(--dur-scale))`, JS reads it through `dur()`. Reduced motion and `html.flat` switch motion off. Kept as before: the first-reveal float-in, Mafia knife strike, Quest pennant flutter, Gilded spiral rays, pointer and press tilt, and the Play handoff (overlay in the game's page colour, logo FLIP to the 112px pose centred at 45% of the viewport height, prefetch on pointerenter/touchstart/focus, navigation after `dur(430)`). Error pages use the same scaling and stop under reduced motion.

## Build and tests

- `node --test test/*.test.js` runs the suite (no network, no browser). `tests/hub-check.mjs` is the puppeteer check and is not part of the gate.
- `node scripts/build-deploy.mjs <out.js>` runs the gate first (no bypass; on failure: `Deploy file NOT written: N test(s) failed`), then refuses a stale `public/sw.js`, then writes the upload function (worker `games-home`, no bindings or migrations).
- After any change in `public/`: `node /workspace/code-team/shared/pwa/make-pwa.mjs public pwa/pwa.json`.

## QA checklist

- [ ] 390px: no horizontal overflow; the footer links wrap, never clip.
- [ ] Play is the only gold button with the sheet open, and the install banner is hidden then.
- [ ] Every text node renders in Rubik (`tests/hub-check.mjs` checks the platform font).
- [ ] Unknown path shows the shadows page with a 404 status; a forced error shows it with 500.
