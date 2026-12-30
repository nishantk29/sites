# Design standard

One design for every Game Night game and every site. The source of truth is this file and the kit in `packages/game-kit/family.css`. The gallery at `packages/game-kit/standard-gallery.html` shows every component in light and dark, at phone and laptop width (serve `packages/game-kit`, for example `npx serve packages/game-kit`).

`npm test` runs `scripts/design-standard.test.mjs`, which fails when an app adds a violation of this standard. The current violations are listed in `scripts/design-standard-known.json`. Remove an entry once its app is fixed; the test fails until you do.

## Where the rules apply (2026-12-21)

Nishant, 2026-12-21: "We dont need every site to have the same design language cause it looks weird" and "And might be an impediment". So the rules split in two, and `scripts/design-scope.json` is the one list that says which apps get the second half (today: every folder under `games/`).

- **Quality floors, every app (games and sites):** accessibility (48px taps, a visible focus ring, 4.5:1 contrast, axe A/AA), light and dark both work and follow the system, no sideways scroll or clipping from 320 to 1920 wide, no console errors or 404s, the Lighthouse budgets, offline where the app says it works offline, and the header, content and footer sharing one left and one right edge *within* each app (`scripts/header-align.e2e.mjs`, per page). A header light/dark button is not a floor.
- **Sameness, the Game Night family only (`games/*`):** one container edge shared by every game, a title face per game over one reading face, the warm paper ground, Rubik and the 2px ink outline on buttons, and no resting shadow (`scripts/no-resting-shadow.test.mjs` and `.e2e.mjs`). Sites are exempt from these and may each have their own look.

Checks that moved to sameness-only: the cross-app container comparison in `header-align.e2e.mjs` (the 32x32 logo check is gone with the logo), both no-resting-shadow guards, the smoke test's Rubik, paper-ground, ink-outline and resting-shadow findings, and the own-font and forbidden-root-var rules (a site may ship its own fonts; loading them from Google stays banned). Not yet split (still apply to sites): the shared site top bar and footer (`site-chrome.test.mjs`, the Sites rules in `design-standard-check.mjs`) and the foundation type scale for the sites in `scripts/sites-template.json`; loosening those is a follow-up.

## Tokens

- **Colour roles.** Apps set only `--f-accent` (the one primary action and hero fill), `--f-on-accent` (text on the accent), `--f-bg` (the paper ground), `--f-ink` (text and outlines) and `--f-display-font`. Every other colour is derived in the kit (`--f-muted`, `--f-wash`, `--f-surface`, `--f-danger-ink`). Dark mode is handled by the kit.
- **Spacing.** 4px base: `--f-s1` 4, `--f-s2` 8, `--f-s3` 12, `--f-s4` 16, `--f-s5` 24, `--f-s6` 32, `--f-s7` 48, `--f-s8` 64.
- **Borders.** `--f-border` 2px ink outline on boxes, buttons, fields and the header rule (owner ask 2026-12-16: thinner boxes; was 3px). The focus ring stays 3px.
- **Shadow.** `--f-shadow` is the 5px hard offset, ink, no blur, used ONLY for the hover and press state of a tappable card. Nothing has a shadow at rest (see "No resting shadow" under Interaction states).
- **Radius.** `--f-r-inset` (`--f-r-std`) 4px. Sheets and pills keep their own kit tokens.
- **Type.** Rubik (`--f-ui-font`) for text and controls; `--f-display-font`, each game's own face, for titles. Text is held back until its font is here (`font-display:block`), and each face is followed by a stand-in, Arial at the same width, so nothing moves when it arrives: `node scripts/font-standin.mjs` prints one for a new font. Scale: `--f-fs-sm`, `--f-fs-md`, `--f-fs-lg`, plus the `.f-h1` to `.f-h3` and `.f-lede` classes. Sentence case everywhere, never all caps.
- **Layout.** `--f-frame` 76rem is the widest content frame, `--f-col` 40rem the phone column, `--f-frame-pad` the side padding that lines content up with the frame. Breakpoints: 48rem (two columns), 60rem (two panes), and a phone held sideways.
- **Motion.** One ease, 150 to 250ms. Motion turns off under `prefers-reduced-motion`. Ambient backgrounds may loop (see `CLAUDE.md`).
- **Card motion** (owner ask 2026-12-21: "animations would make it easier to follow"). Card games animate every move through one
  helper, `packages/card-table/motion.js` (opt-in per game in `scripts/sync-kit.mjs`, `CARD_MOTION_GAMES`): before a redraw
  `snapshot(app)`, after it `play(app, snap, hints)`. Cards are keyed by `data-id` and glide from where they were (the FLIP
  technique, on the Web Animations API, no library); a card that is new comes from a `data-zone` (`stock`, `deck`, `seat-N`),
  so a computer's play visibly leaves its seat; a vanished card flies to a zone as a ghost (a trick sweeping to the winner); a
  deal is staggered and ends within 900ms; `data-count` numbers count up. Each flight is 230ms with the kit ease, transform and
  opacity only, and a new move finishes the last one at once. Only moves animate (hints come from `dispatch`), never a
  select tap, a resume or a lifted curtain; nothing moves under reduced motion or `data-fx="off"`. Rules, AI and turn timing
  are unchanged.

## Page shell

Every page has `<body class="f-std">`, a skip link, then the kit's top bar, the page and the kit's footer. Games that use the template (listed in `scripts/games-template.json`) never write the top bar or footer by hand: each static page holds a marker block that `npm run sync-kit` fills from `packages/game-kit/chrome.mjs`, and `npm run check-kit` fails when a block drifts.

```html
<a class="f-skip" href="#main">Skip to content</a>
<!-- gk-header {"name":"Bluff Dice"} --><!-- /gk-header -->
<main id="main">…</main>
<!-- gk-footer {} --><!-- /gk-footer -->
```

- **Top bar** (48px on a phone to 60px on a laptop, 2px ink rule): the game's name on the left (no logo in the bar, Nishant 2026-12-25), going to the game's HOME screen through the game's own router (`guardLeave({ goHome })`; a plain link to `/` does nothing in a single-page app that is already at `/`). On the right, the Game Night icon (to https://gamenight.hatethespurs.com/, accessible name "Game Night") and the help icon (to `/help`, accessible name "How to play and FAQ"). Both icons are 44px targets. A game may open How to play in place by handling the help icon's click, so a game in progress isn't lost. There is no "All games" link, button or menu anywhere.
- **Footer**: "Credits" on the left (the game's own `/credits` page, which `sync-kit` writes from `docs/credits.json`), "Made by hatethespurs" on the right (to https://sites.hatethespurs.com/) in Instrument Serif 400, the one place a second face appears. It sits at the bottom of a short page.
- The same pattern as the sites' chrome (`packages/nk-design-system/chrome/chrome.mjs`): brand left, family link right, credits and the maker in the footer.

Other screens use `.f-wrap` (or `.f-page` / `.f-page--narrow`), and play screens `.f-wrap--play` with `.f-pane--lead` and `.f-pane--side`.

**The one-row bar (owner, 2026-12-22).** A header marker with `"menu": true` draws the name and one menu button; Home, the family link, light/dark and help are rows in that menu (`menu()` in `packages/foundation/components.mjs`, opened by the browser's popover). In a game, `mountMenu()` puts the game's own choices (New game, End game, Settings) at the top of that same menu and adds no second Menu button; Home and How to play are the header's rows. A footer marker with `"sites": true` adds a quiet All sites link. Games and sites move to it one at a time; `docs/redesign-direction.md` has the look.

## Page grid (shared with the sites)

The games use the sites' spacing contract (`packages/nk-design-system/css/tokens.css`), name for name with the kit's `f-` prefix and value for value, so a game and a site line up. `scripts/kit.test.mjs` fails if the two drift.

| Kit token | Site token | Value |
|---|---|---|
| `--f-frame` | `--frame` | 76rem |
| `--f-maxw` | `--maxw` | the frame less 32px: the container's widest |
| `--f-margin` | `--margin` | 16px from each edge on phones, 32px from 740px |
| `--f-page-top` | `--page-top` | 24px under the top bar |
| `--f-page-bottom` | `--page-bottom` | 48px above the footer |
| `--f-section-gap` | `--section-gap` | 48px: between sections, and between the home screen's two columns |
| `--f-card-gap` | `--card-gap` | 16px: between cards and groups in a column |
| `--f-card-pad` | `--card-pad` | 16px inside a card or the hero, 24px from 740px |
| `--f-tap` | `--tap` | 48px |
| `--f-bar-h` | `--bar-h` | the top bar (48 to 60px, following the screen) and its 2px rule |

The 4px scale `--f-s1` to `--f-s7` matches `--s1` to `--s7`. Spacing is always one of these tokens. In a template game, a raw `margin`, `padding` or `gap` length fails the checker (`raw-spacing`).

## Home screen

One template for every game, built by `homeHtml()` from `packages/game-kit/home.js` (synced to each game's `public/js/home.js`):

```js
homeHtml({ title, tagline, players, mascot, emblem, facts, steps, setup, primary, secondary: [] })
```

Owner ask 2026-12-21 ("the main pages look too boring"): the home may also carry, in fixed places and all optional, a larger
**emblem** (an original line drawing of the game from `packages/game-kit/emblem.js`, in the mascot's place, paper and ink on
the accent), short **fact chips** (`facts`: player count, how to play it, how long; square 2px labels, never pills or
controls), a three-step **How a round goes** strip (`steps: [{ icon, text }]`, icons from `STEP_ICONS`; a glance, not the rules)
at the top of the action panel, and a **Continue card** when a game is saved (`primary: { act: 'resume', detail }`: a tappable
card with the saved game's state, New game then becomes the one primary button, and the steps strip steps aside). Start stays in
the first screen at 390 by 844.

- **Hero** (the page's one accent surface): mascot (or the game's icon), title, a one-line tagline, the player count, always in that order and place, and as tall as its content (never stretched, title never pinned to the bottom).
- **Action panel**: the primary action (Start game), then the other ways to play. Each action may have a one-line note under it. **No settings form on the home screen**, however short (no `setup`, inputs, selects or textareas): Start game opens the setup step. The `home-form` foundation rule fails a game whose `homeHtml()` call passes `setup:`.
- **No How to play, rules or FAQ** on the home screen: they live on `/help`, behind the top bar's help icon.
- **Layout**: one column on phones (hero, then panel, 16px apart). From 60rem, and on a phone held sideways, two equal columns that start on the same top line under the header. Inputs and buttons share one height (52px).
- **Mascot**: a small character per game, in the spirit of Odd Card's Odd: an SVG with `.f-mascot__body` and `.f-mascot__eye`. The kit blinks it every few seconds and wiggles it when tapped. Both are one-shot classes (never loops), transform only, and off under reduced motion and `data-fx="off"`. A game with no character shows its icon.
- Placement can't drift: `family.css` fixes it, `scripts/kit.test.mjs` checks the values, and the checker fails a template game whose own CSS names `.f-home`, `.f-header`, `.f-footer` or `.f-mascot` (`template-restyle`).

## Sites: the shared top bar and footer

Every page of every site (`sites/*`) uses the same top bar and footer from `packages/nk-design-system/chrome/chrome.mjs`, styled by `css/chrome.css` (tokens only). They follow the Game Night top bar above, so games and sites read as one family; games can adopt the same markup later by mapping the classes onto `family.css`.

- **Top bar** (`header({ name, icon, home, help, family, current })`), to Nishant's spec of 2026-12-10: on the left the app's own icon and name, linking to its home. On the right two icons only: the family mark (the Hate the Spurs sites mark, to sites.hatethespurs.com; on games the Game Night mark, `family: 'games'`) and help, which opens the app's FAQ and instructions (How to play on games). Each icon has an accessible name, a 44px target and the 3px focus ring. A row that follows the screen, 48px on a phone to 60px on a laptop, 2px ink rule, sticky; on sites it slides away going down and returns going up. No site links, buttons or dropdowns in the bar: a site's own actions (Add stop, My services) and pages (Brands, People) sit in the page.
- **Footer** (`footer({ credits, note })`): on the left **Credits** (the app's anchor on sites.hatethespurs.com/credits/, built from `docs/credits.json`); on the right **Made by hatethespurs**, linking to sites.hatethespurs.com, set in Instrument Serif 400 (SIL OFL, bundled in the design system's `fonts/`; the only use of a second face). One row at every width (Credits left, the sign-off right), about 47px with its rule, spanning the container like the top bar. A long attribution or disclaimer note moves to the app's Credits page; a short one may stay as one 15px line under the row.
- **Use it.** Server and build code import the two functions. Static pages hold `<!-- nk-header {json} --><!-- /nk-header -->` and `<!-- nk-footer {json} --><!-- /nk-footer -->`; `npm run sync-ds` fills them and copies `chrome.css` (and the rest of the system) into each site's `public/ds/`. `scripts/site-chrome.test.mjs` fails when a copy or a block drifts, and the `site-chrome` rule in `scripts/design-standard-check.mjs` fails a site page without them or with its own `<header>` or `<footer>`.
- **A site with its own look (`scripts/site-identity.json`, owner direction 2026-12-21).** Sites do not have to share one design language; sameness is a rule inside Game Night only. A site listed there may name its own typefaces (`fonts`, self-hosted with their licence texts and credited in its `app.json`) and may move the light or dark choice to a settings page (`themeOn`). For such a site `header({ theme: false })` leaves the sun/moon button out of the top bar, the settings page holds three radios (`name="theme"`, values `auto`, `light`, `dark`) that write the same cookie, and `scripts/theme-toggle.test.mjs` checks that page instead of the button. Type sizes, spacing tokens, 52px controls, contrast and the shared top bar and footer still apply. Power is the first site listed; its palette and type are in `sites/power/public/site.css`, with the matching entries in `scripts/design-standard-exceptions.json`.

- **A site's own chrome (2026-12-22).** A site listed with `"chrome": "own"` in `scripts/site-identity.json` draws its own top bar and footer, so sites need not look alike. It keeps the two elements and their classes (`header.nk-top`, `footer.nk-foot`), the theme button (or, with `"themeOn"`, a link to that settings page), the help link, the Credits link and the "Made by hatethespurs" link. `scripts/foundation-check.mjs` checks those. Add a site only on an owner ask.

## A design page per site

Every site has a short `sites/<name>/DESIGN.md` with the same five parts: the idea, colours, fonts, art and what to avoid. It records that site's own colours and faces, which replace any shared palette or ground described on this page. Update it in the same pull request as a change to the look.

## Solid headers and footers (sites)

Every site's header is one solid bar in the site's own colour with its name in its own lettering and one menu button, and its footer is a plain solid one that matches. No glass: from 2026-12-25 to 26 each site had a glass header and footer, and Nishant said "I like the solid headers better than glass" and "No glass". Never add it to a site or a game. The glass is in the history (pull requests 610 to 670). `scripts/solid-chrome.test.mjs` checks this.

## Light and dark

Every game and site follows the system setting (`prefers-color-scheme`) until the visitor picks Light or Dark under Settings. Source: `packages/foundation/theme.mjs`.

- **Where the choice is (owner, 2026-12-26).** No switch on the page and none in the top bar. Every menu has a "Settings" row. On most apps it opens its own screen with a Back button, holding light or dark and the text size (52px rows, a tick on the chosen one). Nothing unfolds inside the menu (owner, 2026-12-28). A site with a Settings page of its own (City Hall Explained, Manuals, Reelmap) links to it instead. Do not add a second control.
- **Automatic.** The default. It forgets any saved choice, so the app follows the device again. Light and Dark are kept even when they match the device today.
- **Browser bar.** `<meta name="theme-color">` takes the top bar's own background, on load, on a pick and on a live device change.
- **Choice.** Light or Dark is kept in one cookie for every app on `*.hatethespurs.com` (`theme=light|dark`, `Domain=.hatethespurs.com; Path=/; Max-Age=31536000; SameSite=Lax`, nothing personal), with `localStorage` as the fallback. Browsers shorten script-set cookies (Brave to about six months, Safari sooner); the page asks for a year. Navigation, service-worker updates and deploys never reset it: nothing server-side or cached holds it.
- **No flash.** A tiny inline script (`<!-- gk-theme {} -->` on games, `<!-- nk-theme {} -->` on sites, filled by `npm run sync-kit` and `npm run sync-ds`, or `THEME_HEAD` in a page built in code) sits first in `<head>`, reads the choice and sets `<html data-theme="light|dark">` before the body exists. It also updates the dark favicon and logo variants.
- **CSS.** Dark tokens live under both `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { ... } }` and `:root[data-theme="dark"] { ... }`. An app that is dark by design (Mafia Night) sets `data-theme-auto="dark"` on `<html>` and has a light override under `:root[data-theme="light"]`.
- **Colour identity.** The choice swaps ground, ink and surface tokens only. Accent colours stay the app's own in both themes (an app may tune an accent's lightness for the dark ground, never its hue). `scripts/theme-toggle.test.mjs` checks this in Chromium and WebKit on every app.
- **Content-Security-Policy.** A Worker that allows only hashed inline scripts lists the hash from `packages/foundation/theme-hash.mjs`; the same test fails when one drifts.

## Text size

Owner ask, 2026-12-26. Under Settings, beside light and dark: Standard, Large (112.5%) and Largest (125%), on top of the device's own size. Source: `packages/foundation/theme.mjs`.

- The choice is one `text` cookie shared by every app, with `localStorage` as the fallback, applied before first paint as `<html data-text="large|largest">`. Manuals' Worker writes it on the server.
- Sites with their own Settings page (City Hall Explained, Manuals, Reelmap) offer it there.
- Size type in rem or a token, never px, or it will not grow. `scripts/theme-toggle.test.mjs` checks the sites' stylesheets.
- At Largest nothing may scroll sideways on a 360px phone. Buttons may wrap to two lines.

## Logo

Every app's logo is its `favicon.svg`. It shows in three places only: the browser tab, the phone's home screen, and the homepage list. **It is not in the top bar** (Nishant, 2026-12-25: "Yes, take them out"): the bar is the app's name in its own lettering, a 44px home link on the page's left edge, and the menu button.

A site's logo is a **mark**: a shape drawn from the site's own art with nothing behind it (Nishant, 2026-12-25: "I dont like the square logos"). It is not a badge, not a generic line icon, and not a recolour of another app's mark. The sites' marks are a cut-stone shield (Battles), two lines meeting at an interchange (NYC Trains), a lightning bolt in iron filings (Power), a marquee (Reelmap), two interlocked rings (Manuals), a river through two gates (City Hall Explained), a rib cage (US Health Care), a ball over a chalk line (Over the Line), a phone with a tick (Phone Help) and a row of arches in the sites' colours (the homepage). Every game has a mark of its own too (below).

- The mark carries its own edge: a near-black ink outline (`#16130F`) around the silhouette, so it reads on a light tab, and a bright body, so it reads on a dark one. Colours come from the site's own art. An SVG never draws its own outer border.
- Dark variant: a favicon that needs one holds it in its own `<style>` block under `@media (prefers-color-scheme: dark)`. Safari ignores that block in `<img>` and tab icons, so `npm run sync-logos` writes a static `favicon-dark.svg` beside each favicon, every page head adds `<link rel="icon" href="...favicon-dark.svg" media="(prefers-color-scheme: dark)">` after the plain icon link, and a game's service worker precaches both files.
- Contrast (`scripts/logo-tiles.test.mjs`): in light some colour of the mark keeps 3:1 against the paper ground; in dark some colour keeps 3:1 against the dark ground. A shape that sits on another shape takes `class="x"` and is not measured.
- Phone icons need a full background because phones crop to a square: `node scripts/make-app-icons.mjs sites/<name>` draws the mark at 74% on the colour in `scripts/logo-phone-bg.json` (a game's maskable icon at 50%). A page needs no link; iOS fetches `/apple-touch-icon.png` on its own.
- No two apps share a glyph (`scripts/logo-distinct.test.mjs`). Judge each mark by eye at 16px and 32px, in light and in dark.

Every game's logo is a mark too, drawn from the game's own subject (a ladder with a token, a stopwatch, a fedora under a crescent moon, a cribbage board with two pegs, and so on), with the same near-black ink edge. Its phone icons (apple-touch, 192, 512, maskable) sit on the game's own colour from `scripts/logo-phone-bg.json`, with the mark at 74% (50% in the maskable icon). A tile logo is still allowed by the test for an app that has not been redrawn, but no app uses one now. `scripts/logo-illustrated.json` is empty and stays so: a mark needs no waiver.

## Game colours (transit palette, 2026-12-15)

Each game has one signature colour, picked like a transit map's line colours: bold, flat, saturated, and easy to tell from its neighbours on the hub at one, two and three columns (no two games within four places of each other in hub order share a hue family). The set is our own, not any agency's. One colour sets the hub card (`color` in `app.json`), the logo tile (`favicon.svg`, its `favicon-dark.svg` and PNGs) and `--f-accent` in the game's `styles.css`; change them together, then run `npm run build-registry`, `node scripts/prerender-games.mjs` (in `games/hub`), `npm run sync-logos` and `scripts/make-app-icons.mjs`. The text colour on it (`ink` in `app.json`, `--f-on-accent`) is white or near-black, whichever passes WCAG AA (4.5:1). The colour stays the same in dark mode; every colour stands off the dark ground #1B1A17 by 1.4:1 or more, and on the paper ground the 3px ink outline carries the edge.

| Game | Colour | Text on it | Notes |
|---|---|---|---|
| Mafia Night | `#A3101D` crimson | white | unchanged; dark-by-design page keeps its gold accent |
| Quest Night | `#17317E` navy | white | unchanged; in-game gold accent kept |
| The Gilded Chamber | `#F07A22` orange | `#2A0606` | unchanged; in-game amber `#E39A01` kept |
| The Odd Card | `#0E7C7B` teal | `#FFF7E6` | accent only; table felt keeps its green |
| Top Rung | `#4F6D8F` steel blue | white |  |
| Running Order | `#FFC20E` yellow | `#1B1A17` | walnut logo tile; only the ring takes the colour |
| Bluff Dice | `#9A5A2B` brown | white | |
| Last Letter | `#3CC8E6` aqua | `#1B1A17` | |
| Two Truths | `#8A9A2A` olive | `#1B1A17` |  |
| Table Questions | `#A77BF0` lavender | `#1B1A17` | dark logo tile; the card on it takes the colour |
| Imposter Night | `#D81E78` magenta | white | |
| Property Deal | `#FF6B4A` coral | `#1B1A17` | |
| Eights Wild | `#3F36A8` indigo | white |  |
| False Alibi (whodunit-grid) | `#8CC63F` lime | `#1B1A17` | |
| Word Ladder | `#1FA2E1` sky | `#1B1A17` | |
| Threestep (number-path) | `#BFA600` deep lemon | `#1B1A17` | |
| Rare answer | `#F37BB0` pink | `#1B1A17` | |
| Four groups | `#7A2A6B` plum | white | cream glyph on the tile |
| Hearts | `#FFBE98` peach | `#1B1A17` |  |
| Spades | `#8B9CF5` periwinkle | `#1B1A17` | dark spade on the tile |
| Gin Rummy | `#2DC08D` mint | `#1B1A17` | |
| Cribbage | `#D8C48A` sand | `#1B1A17` |  |
| Black Aces (hidden) | `#00A79D` teal | `#1B1A17` | hub card only |

A new game takes an unused colour from the same flat, saturated family, or a clearly different shade of a used hue placed far from its twin in hub order.

## One left edge, one right edge

The header, the page content and the footer all sit in the one container (`--f-maxw` / `--maxw`, `--f-margin` / `--margin` from each edge): the name, the footer's Credits and the content start on its left edge; the help icon, "Made by hatethespurs" and the content end on its right. An app never sets its own `--f-maxw` or its own content width on a page under the top bar. A reading page (help, credits, 404) is one 40rem column that starts on the same left edge (`.f-textpage`, `.nk-textpage`, `.f-page--left`), never centred under a wider header. The logo tile and its gap to the title (8px) are the same in every app. `scripts/header-align.e2e.mjs` measures it in WebKit at 390, 768, 1280 and 1600 wide and fails past 1px; the logo's 2px ring sits outside its 32px box by design and is not counted.

## Shared foundation

One scale for every game and site (owner decision, 2026-12-10). The source is `packages/foundation/tokens.mjs` (values) and `packages/foundation/components.mjs` (markup helpers and the shared CSS). `npm run sync-foundation` writes them between the `foundation:begin/end` markers of `packages/game-kit/family.css` (`--f-` names) and `packages/nk-design-system/css/tokens.css` and `chrome.css` (`--nk-` names); then `npm run sync-kit` and `npm run sync-ds` copy those into every app. `scripts/foundation.test.mjs` fails when a copy drifts.

- **Type (Rubik, px):** small 15, body 17, lead 20, h3 22, h2 28, h1 40, display 64 (44 on phones, home title only). Nothing under 15. Weights 400 body, 700 headings, buttons and labels, 900 display only. Line height 1.5 body, 1.15 headings.
- **Ground** `#F4EFE6` (ink `#1B1A17`), for every game and every site (owner ask 2026-12-16: all sites move from the cool white of 2026-12-12 to the games' warm paper). Sites derive their neutrals from it: `--bg` is the ground, `--surface` a lighter sheet `#FBF8F1`, `--bg-alt` (washes, table stripes, code) a darker one `#EAE3D5`, `--fill` `#E2D9C8`, `--rule` `#D8CFBE`; muted text (`--ink-2` `#3B3832`, `--ink-3` `#55514A`) is a warm grey that keeps 4.5:1 on all of them. No cool or blue-grey neutral anywhere: flat, warm, ink outlines, no gradients, no resting shadows. `scripts/foundation.test.mjs` checks the site neutrals are warm. Mafia keeps its dark page and Quest its colour inside `main`, under the same header and footer.
- **Dark ground** `#1B1A17` (ink `#F4EFE6`): `--f-ground` / `--nk-ground` and their `-ink` partners are generated by `packages/foundation/tokens.mjs` with the dark values under `prefers-color-scheme: dark` (unless `data-theme="light"`) and under `data-theme="dark"`, so a page built on them keeps the auto dark mode and the by-hand switch. Fix a dark problem in those shared tokens, not in one app. `scripts/dark-mode.test.mjs` (Chromium and WebKit, CI job `browser-states`) checks that every app's home, help, credits and 404 stand on a near-black ground, have no light panels and keep text at 4.5:1 (3:1 for large text).
- **Controls:** inputs and buttons are 52px tall, 2px border, 4px radius, never a drop shadow. Boxes and cards have no shadow at rest either; they show the 5px offset shadow only on hover and press when they are tappable. Square 44px icon buttons are allowed.
- **Header:** name left (no logo); on the right a labelled home link (outlined house icon and "All sites" on sites, "Game Night" on games; the label hides visually under 360px but stays the link's name) and the help icon. No "All games" button. A game in progress asks before the logo or the home link leaves it (`guardLeave`).
- **Footer:** one row (about 44px on a laptop, at most 110px on a phone): Credits left, "Made by hatethespurs" in Instrument Serif right. Attribution lines go on the Credits page or one 15px line.
- **Search field:** `searchField()` from `components.mjs`: the icon sits inside the field with real left padding, an optional button sits outside at the same 52px.
- **Text pages** (help, credits, about, methodology, 404): `.f-textpage` / `.nk-textpage`. Each heading and its text sit in a `__section` (12px apart), sections are a section gap apart, the h1 is 24px above its first section. Examples go in `.f-callout`, at body size.
- **Page shell:** a page whose `<body>` holds the shared footer is a flex column at least `100dvh` tall (`100vh` first as a fallback), and the footer's auto top margin pins it to the bottom of a short page: no blank strip under it, no extra scroll on a long one. It is generated from `components.mjs` into both families; never give a page or `main` its own `min-height: 100svh` (or a `calc()` of it), which pushes the footer below the fold. `scripts/footer-pin.test.mjs` loads every app's 404 at 1280x800 and 390x844, light and dark, and asserts footer bottom and scrollHeight equal the viewport height. It needs a Chromium-family browser (`PW_CHROMIUM`, or Chrome or Brave in /Applications) and is skipped without one; `FOOTER_PIN_REQUIRED=1` makes that a failure.
- **404:** `notFoundMain()`: "Page not found", one line, a primary button back to the app's home, then the sites list (sites, Manuals included) or a link to Game Night (games).
- **Enforcement:** `scripts/foundation-check.mjs` (run by `npm test`) fails on a font size off the scale, any size under 15px, a control that is not 52px or has a shadow, header or footer markup that is not the shared one byte for byte, and (games) a game that does not use the play helpers. Apps not yet migrated are listed under `pending` in `scripts/games-template.json` and `scripts/sites-template.json`, as `file: rule`. The list only shrinks: a new violation fails, and so does a listed one that is now fixed. Migrating an app means fixing its entries and deleting them.

## Play helpers

`packages/game-kit/play.js` (copied to each template game as `public/js/play.js`; never edit a copy). A game imports what it needs; the template's `app.js` shows all of it wired.

- **Chosen option.** `aria-pressed="true"` (or `aria-checked`, `aria-selected`, `aria-current="page"`) on an `.f-btn` gives it the accent and an ink outline. The main button is solid ink, so the two never look alike; an option is always `f-btn--secondary` and never switches to primary. Dropdowns draw one arrow in the text colour (`.f-std select`), and a fold-out (`.f-more`) lines up with the page edge. `scripts/chosen-option.test.mjs` checks it.
- **Setup step** (owner ask 2026-12-21: setup "super optimised"): `lastSetup(key)` keeps the mode, seats and names the game last started with, so setup opens as last time and a returning player goes Start, Deal: two taps. Seat counts are chips, not a select; optional fields (names, skins) sit under one `<details class="f-more">`; `enterStarts(inputs, start)` makes Enter (a phone's Go key) start; Deal is on screen at 390 by 700 without scrolling.
- **`savedGame({ key, version })`** returns `{ save, load, clear, has }`. Versioned `localStorage` (a save of another version, or older than 12 hours, is dropped), safe when storage is blocked. Call `save(state)` after every move. `resumeAction(saved)` gives the "Resume game" primary action for `homeHtml()` when a save exists; New game calls `clear()` first.
- **`backStack({ onBack })`** returns `{ push, layer, reset, depth }`. `push(screen)` on every in-game screen, so the browser's Back returns to the previous screen (and to home with Resume at the start); `layer(close)` for every sheet, so Back closes the sheet first. A browser that refuses history or never answers cannot hold up the game: nothing here throws, and every wait ends. Show the next screen first, then call `push`, and never await sound, full screen or a screen lock before it (`scripts/home-buttons.e2e.mjs`).
- **The safety net** (`trace.js`, loaded by `play.js`, no wiring): a home button whose next screen is not showing a few seconds after the tap gets one page reload and one more press, then a message with a button. A handler that legitimately takes longer must change something on the home screen at once (a word, `aria-busy`, a sheet). It also notes the last start on the device, and the credits page shows that note and the game's version.
- **`guardLeave({ inProgress, isHost, goHome, endForAll, saves })`**: the header name goes to the game's home screen (the game registers `goHome`; the click is always prevented, so it works when the page is already at `/` and when the route is a hash). While a game or room is in progress it asks first: the Host "End the game for everyone?" (then `endForAll`), a player "Leave this game?", cancel button "Resume". The Game Night link leaves to the hub with the same question. `scripts/logo-home.e2e.mjs` proves it per game in WebKit at 390 and 1280.
- **`confirmSheet()`**: the one confirm step (a kit `<dialog>`).
- **`mountMenu({ mount, config, ctx, on, stack })`**: the Host menu. One Menu button at the end of the play bar on every in-game screen, opening a sheet with the items from `config.items`. Standard items, always in this order: Game home (a bare "Home" is banned by the games' label rule; confirms mid-game), Settings, New round (or `labels.newRound`: "Play again", "New game"), How to play, extras the game adds (`config.extra`, for example Odd Card's seat order), End game (confirms, red). `menuItems(config, ctx)` shows only items that do something now: no dead items (New round only when `ctx.roundOver`; a player on their own phone who is not the Host sees Game home and How to play only).

### Settings in the same room

`makeRoom({ settingsMidGame: true })` (packages/rooms/public/rooms/core.js) lets the Host send `settings` during play. The room, its code and every seat stay; the round in progress is untouched; the new settings apply from the next round and every phone gets them at once (`lobby.settingsFrom` is the round they apply from, `lobby.settingsMidGame` says the game allows it). One-phone games keep their players: the Settings item re-opens the settings sheet, never the setup screen.

### Host menu per game

A game opts in only to the items that make sense. `x` = in the menu; the game's migration PR may adjust a cell with a reason, but not add a dead item.

| Game | Game home | Settings | New round / Play again | How to play | End game | Game-specific |
|---|---|---|---|---|---|---|
| Two Truths and a Lie | x | x | Play again | x | x | |
| Imposter Night | x | x (target score) | Play again | x | x | |
| Top Rung | `#4F6D8F` steel blue | white |  |
| Bluff Dice | x | | Play again | x | x | (no game settings; online adds Room and players) |
| Brass Wallet | x | x | | x | x | (no new round: one long game) |
| Last Letter | x | x | Play again | x | x | |
| Table Questions | x | x | New round | x | x | |
| Running Order | x | | New train | x | | End game |
| Odd Card | x | x (laps) | Play again | x | x | Seat order, One more lap |
| Mafia Night | x | x | Play again | x | x | |
| Quest Night | x | x | Play again | x | x | |
| The Gilded Chamber | x | x | Play again | x | x | |

## Interaction states

One spec for every game and site (owner decision 2026-12-10: "the hover animations are very inconsistent across the pages"). Source: `packages/foundation/tokens.mjs` (the `ix-` tokens) and `packages/foundation/interaction.mjs` (the rules), written by `npm run sync-foundation` into `family.css` (`--f-ix-*`) and `chrome.css` (`--nk-ix-*`). `scripts/interaction-states.test.mjs` drives Chromium and WebKit, light and dark, and fails when any element kind drifts.

Every interactive element is in exactly one tier:

| Tier | Elements | Rest | Hover (`hover:hover` only) | Press | Keyboard focus | Disabled |
|---|---|---|---|---|---|---|
| Raised | primary, secondary, danger buttons; chips and toggle buttons; links styled as buttons; icon buttons; switches; tappable cards, tiles, posters; option pickers; tappable game tokens and cards | 2px ink border, 4px radius, 52px controls; no shadow (cards too) | `translate(-2px,-2px)` and shadow `6px 6px 0` in the element's ink, 160ms | `scale(.97)`, 120ms; a tappable card or tile shows `5px 5px 0`, a control shows none | one ring | 50% opacity, no motion |
| Quiet | list rows, menu items, tabs and pills in a bar, segmented options, stepper halves, header icon links | no change | 8% ink wash | 14% ink wash | one ring (inset where the parent clips) | 50% opacity |
| Field | inputs, selects, textareas, search fields | 2px ink border | none | none | one ring; the border never changes colour and there is no glow | 50% opacity |
| Display | cards, panels, hero, prompt cards, sheets, modals, toasts, code, score, result and QR boxes that are not tappable | 2px ink border, no shadow | none | none | none | none |

- **Ring:** `outline: 3px solid ink; outline-offset: 3px`, one outline, never a second ring or a border-colour change on top. Inside a box that clips it (segmented control), the same ring sits inset.
- **Motion:** only `transform` animates (160ms hover, 120ms press, `var(--ease)`). Colours and shadows change at once. Under `prefers-reduced-motion: reduce` nothing moves or transitions; the shadow and the wash still show the state.
- **Dark:** the shadow, ring and wash are the page ink, which is light on the dark ground, so the hover and press shadow is light on the dark ground. Never a black shadow.
- **Shadows are composed in the rule** from the element's own ink (`box-shadow: var(--f-ix-hover-offset) var(--f-ink)`), never from a token that holds a colour, so pages that recolour ink inside `main` keep one hue.
- **App-specific tappable cards** (a game tile, a poster) write the same three rules with the tokens: `--f-ix-rest` (the card's rest offset), `transition: transform var(--f-ix-hover-ms) var(--f-ix-ease)`, `:hover { transform: var(--f-ix-hover-move); box-shadow: var(--f-ix-hover-offset) <ink> }` inside `@media (hover:hover)`, `:active { transform: scale(var(--f-press-scale)); box-shadow: var(--f-ix-rest) <ink>; transition-duration: var(--f-press) }`. On sites the names are `--nk-ix-*`. Shared classes `.f-tap` and `.nk-tap` do this for any tappable card.
- **No resting shadow (owner decision 2026-12-10, replaces "cards keep a 5px offset shadow").** Boxes, cards, heroes, sheets, modals, toasts, popovers, menus, code, score, result and QR boxes and tables have the 2px ink border and NO box-shadow at rest, in every app, page and state. A tappable card or tile shows `6px 6px 0` on hover (`hover:hover` only) and `5px 5px 0` on press; a display-only box never has a shadow and never animates. Sheets and modals have none. Reduced motion: no movement, the shadow still appears. The only resting shadows allowed are focus rings and the nav-current inset underline (and spread-only rings that mark a selected state). Enforced by `scripts/no-resting-shadow.test.mjs` (source scan of every app, in `npm test`) and `scripts/no-resting-shadow.e2e.mjs` (every route of every app, computed style, Chromium and WebKit; CI job `no-resting-shadow` when shared files change, otherwise `browser-states` for the changed apps).
- Press is scale .97 (not a shift) because the games' motion budget already enforces it and a scale is defined for elements with and without a shadow.

## Host, join and lobby (Nishant, 2026-12-10)

One standard for every room game, drawn by `packages/rooms/public/rooms/views.js` (copied into each game as `public/rooms/views.js`). The views take plain data and callbacks, so a game with its own room rules draws the same screens as one on `packages/rooms`. Mafia Night's, Brass Wallet's, Odd Card's and the others' hosting must look and read like Top Rung's.

- **Home entry actions**, in this order: `Host a game` (primary), `Join a game`, `Play on one phone` (only where the game has it). A game with no rooms says `Start game`. Never "Play on everyone's phones", "Pass the phone" or "Play online".
- **Host step** (`hostStep`): one card titled `Host a game`, the field `Your name` (Enter submits, in Safari too), the game's settings step on the same card if it has one, and the primary `Host a game`.
- **Join step** (`joinStep`): `Room code` (letters only, upper-cased as you type, 6 letters, 4 for Brass Wallet) and `Your name`. A code from a link or QR hides the code field.
- **Lobby** (`lobbyView`): the accent code card (big code, QR, link, `Copy link`, `Share link`); then `Players (n of max)`, one row style (a dot, the name, a bold `Host`, a `This phone` note, `Remove` for the Host; a hairline under each row, never a box); the game's settings (Host only); one status line; `Start game` (Host only, disabled with `Waiting for N more players. This game needs a to b.` until there are enough); the game's extras (phone settings, How to play); `Leave game` (confirms in a kit sheet).
- **Messages** (`MSG` in views.js): `There is no room CODE. Check the code with the Host.`, `That game has already started. Ask the Host to start a new one.`, `This room is full.`, `Connection lost. Trying to reconnect.`, `The room code is 6 letters.`, `Type your name to join.`. Games with their own room rules use these strings.
- **Layout:** the host and join pages are one 34rem column, centred; the lobby is the code card on the left and everything you act on on the right from 60rem, one column on a phone. On an upright phone the QR stands beside the code and the link, so the first players are on the first screen of a small iPhone. Nothing under 15px; the primary action sits directly under the content.
- **Tests:** each room game has `test/e2e/lobby.e2e.mjs` calling `lobbyFlow` (scripts/e2e-lobby.mjs): Host creates a room, a second browser context joins by code, both lobbies list both people, the Host starts, the guest is in the game, a reload brings the Host and the guest back to the same room, and non-default settings reach the guest. Run it in WebKit and Brave at 390x844 and 1280x800 (`BROWSER=webkit W=1280 H=800`).

## Components

- **Card (box).** `class="f-box f-card"`: paper surface, 2px outline, no shadow at rest. `.f-hero` is the page's one accent surface. `.f-box--flat` for nested content with no shadow.
- **Buttons.** Three looks only: `f-btn f-btn--primary` (filled with the accent), `f-btn f-btn--secondary` (outlined), `f-btn f-btn--danger` (red-outlined). Group them with `f-btn-row`. Disabled buttons use a dashed outline. One primary button per page.
- **Form controls.** `f-field` with `f-label`, `f-input`, `f-select`, `f-textarea`, `f-toggle`. One 52px height, one outline, one focus ring.
- **Numeric settings.** Always a number field: `f-stepper` (minus, value, plus). Never a button group (`f-seg`) for a number.
- **Help.** `f-help` is the "?" toggle with help text under it. Help text is short and sits next to the control it explains.
- **Sheets.** `<dialog class="f-sheet">` with `f-sheet__head`, `f-sheet__title`, `f-sheet__close`. A bottom sheet on phones, a centred panel from 48rem.
- **Rows.** `a.f-row` or `button.f-row` with `f-row__main` and `f-row__meta`.
- **Notices.** `f-notice` and `f-notice--error`.
- **Lists and tables.** `f-list`, `f-table-wrap` with `f-table`, `f-empty` for an empty state.
- **404 and error.** Copy `packages/game-kit/template/public/404.html`: the shell with a `<!-- gk-notfound {"name":"…"} -->` block, which `sync-kit` fills with the shared 404 (`notFound()` in `chrome.mjs`): "Page not found", one line, a primary button back to the game, and a link to Game Night. Sites use `notFoundMain()` from `packages/foundation/components.mjs`, which adds the list of every site.
- **Rules and FAQ.** `f-rules` (one short rule per line) and `f-faq` (one `<details>` per question).
- **Help page.** The template's `help.html` uses the same shell and the FAQ template. How to play, the rules and the FAQ go here, never on the home screen.
- **Credits page.** Written by `sync-kit` for each template game from `docs/credits.json` (the lists only, not the maintainer's note).

## Accessibility floor

- Text contrast at least 4.5:1 in light and dark.
- Touch targets at least 48px (playing cards in a hand may be narrower).
- Visible focus on every control; keyboard works for everything; a skip link.
- Everything respects `prefers-reduced-motion`.
- Works at 360px, a phone on its side, 768px and 1280px.

## Apps may set only

`--f-accent`, `--f-on-accent`, `--f-bg`, `--f-ink`, `--f-display-font`. No other `:root` variable, no `@font-face`, no named font family (use `--f-display-font` or the kit UI font), no own header, no own button classes. The checker is `scripts/design-standard-check.mjs`; its rules are listed in `RULES` there.

## Exceptions

`scripts/design-standard-exceptions.json` lists an app and a rule that the app keeps on purpose, with a reason. The user chose full adoption for Mafia Night, Quest Night and The Gilded Chamber. Adding an exception needs the user's approval. Current exceptions:

- **Four groups, `small-text`:** the user approved its phone tiles shrinking the word text to 12px minimum, so sixteen words fit a 390px screen. The standing minimum of 15px applies everywhere else, including the rest of Four groups.

## Template rules

`scripts/design-standard-check.mjs` has five more rules for the games listed in `scripts/games-template.json`: `template-shell` (each page has the kit top bar and footer blocks), `all-games-link` (no "All games" anywhere), `home-template` (home is built with `homeHtml()`), `template-restyle` and `raw-spacing`. A game joins the list when it adopts the template, with zero findings; the list only grows.

## Adopting the standard in an app

1. Run `node scripts/design-standard-check.mjs games/<app>` (or without arguments for the whole list) and fix the violations for that app.
2. Remove the app's entries from `scripts/design-standard-known.json`, then run `npm test`.
3. If the app has zero Impeccable findings, add it to `scripts/ci-strict.json`.
4. Adopt the template: put the marker blocks on `index.html`, `help.html` and `404.html`, build home with `homeHtml()`, move How to play and the FAQ to `/help`, remove every "All games" link, add the game to `scripts/games-template.json`, and add `/credits`, `/js/home.js` and the serif font to the service worker's list.
5. Run `npm run sync-kit` if the kit changed, restamp the app's service worker if it still commits its stamp (`docs/deploying.md`, "Service-worker stamps"), and commit.

Do not add new entries to the known list; `node scripts/design-standard-check.mjs --write-known` exists for a deliberate change only.

## Hash-routed games (Mafia Night, Quest Night, The Gilded Chamber)

- The home is a headline card and a few actions. No rules block and no settings form (`homeContent` in `scripts/foundation-check.mjs` fails one); the rules are one tap away under How to play.
- Enter in the host name or the room code does the same as its button: the focused field is blurred first, so the screen changes with the URL.
- The Host has the kit's menu (Game home, Settings, Play again, How to play, End game) in the play bar.
- A game that offers light and dark by hand does it through the menu's Settings row (every game has it; see Light and dark); the default follows the system and a pick is remembered on the device.
- `scripts/hash-games.e2e.mjs` proves these in WebKit at 390 and 1280.
