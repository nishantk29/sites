# Design standard

One design for every Game Night game and every site. The source of truth is this file and the kit in `packages/game-kit/family.css`. The gallery at `packages/game-kit/standard-gallery.html` shows every component in light and dark, at phone and laptop width (serve `packages/game-kit`, for example `npx serve packages/game-kit`).

`npm test` runs `scripts/design-standard.test.mjs`, which fails when an app adds a violation of this standard. The current violations are listed in `scripts/design-standard-known.json`. Remove an entry once its app is fixed; the test fails until you do.

## Tokens

- **Colour roles.** Apps set only `--f-accent` (the one primary action and hero fill), `--f-on-accent` (text on the accent), `--f-bg` (the paper ground), `--f-ink` (text and outlines) and `--f-display-font`. Every other colour is derived in the kit (`--f-muted`, `--f-wash`, `--f-surface`, `--f-danger-ink`). Dark mode is handled by the kit.
- **Spacing.** 4px base: `--f-s1` 4, `--f-s2` 8, `--f-s3` 12, `--f-s4` 16, `--f-s5` 24, `--f-s6` 32, `--f-s7` 48, `--f-s8` 72.
- **Borders.** `--f-border` 3px ink outline on boxes, buttons, fields and the header rule.
- **Shadow.** `--f-shadow` 5px hard offset, ink, no blur. `--f-shadow-sm` 3px for small controls.
- **Radius.** `--f-r-inset` (`--f-r-std`) 4px. Sheets and pills keep their own kit tokens.
- **Type.** Geist (`--f-ui-font`) for text and controls; `--f-display-font` for titles. Scale: `--f-fs-sm`, `--f-fs-md`, `--f-fs-lg`, plus the `.f-h1` to `.f-h3` and `.f-lede` classes. Sentence case everywhere, never all caps.
- **Layout.** `--f-frame` 76rem is the widest content frame, `--f-col` 40rem the phone column, `--f-frame-pad` the side padding that lines content up with the frame. Breakpoints: 48rem (two columns), 60rem (two panes), and a phone held sideways.
- **Motion.** One ease, 150 to 250ms. Motion turns off under `prefers-reduced-motion`. Ambient backgrounds may loop (see `CLAUDE.md`).

## Page shell

Every page has `<body class="f-std">`, a skip link, then the kit's top bar, the page and the kit's footer. Games that use the template (listed in `scripts/games-template.json`) never write the top bar or footer by hand: each static page holds a marker block that `npm run sync-kit` fills from `packages/game-kit/chrome.mjs`, and `npm run check-kit` fails when a block drifts.

```html
<a class="f-skip" href="#main">Skip to content</a>
<!-- gk-header {"name":"Bluff Dice"} --><!-- /gk-header -->
<main id="main">…</main>
<!-- gk-footer {} --><!-- /gk-footer -->
```

- **Top bar** (56px, 3px ink rule): the game's logo (`/icons/favicon.svg`) and name on the left, linking to the game's home (`/`). On the right, the Game Night icon (to https://gamenight.hatethespurs.com/, accessible name "Game Night") and the help icon (to `/help`, accessible name "How to play and FAQ"). Both icons are 44px targets. A game may open How to play in place by handling the help icon's click, so a game in progress isn't lost. There is no "All games" link, button or menu anywhere.
- **Footer**: "Credits" on the left (the game's own `/credits` page, which `sync-kit` writes from `docs/credits.json`), "Made by hatethespurs" on the right (to https://sites.hatethespurs.com/) in Instrument Serif 400, the one place a second face appears. It sits at the bottom of a short page.
- The same pattern as the sites' chrome (`packages/nk-design-system/chrome/chrome.mjs`): brand left, family link right, credits and the maker in the footer.

Other screens use `.f-wrap` (or `.f-page` / `.f-page--narrow`), and play screens `.f-wrap--play` with `.f-pane--lead` and `.f-pane--side`.

## Page grid (shared with the sites)

The games use the sites' values (`packages/nk-design-system/css/tokens.css`), so a game and a site line up:

- Container: `--f-frame` 75rem (1200px, the sites' `--maxw`), `--f-margin` from each edge: 20px on phones, 40px from 740px.
- Offset under the top bar: `--f-page-top`, 32px on phones and 64px from 740px. `--f-page-end` (48px) before the footer.
- Gaps: `--f-gutter` (48px) between the two columns, `--f-stack` (24px) between groups in a column, 16px between actions, 8px between an action and its note. Card and hero padding: `--f-card-pad` (24px), 32px on a laptop.
- Spacing is always a kit token. In a template game, a raw `margin`, `padding` or `gap` length fails the checker (`raw-spacing`).

## Home screen

One template for every game, built by `homeHtml()` from `packages/game-kit/home.js` (synced to each game's `public/js/home.js`):

```js
homeHtml({ title, tagline, players, mascot, setup, primary, secondary: [] })
```

- **Hero** (the page's one accent surface): mascot (or the game's icon), title, a one-line tagline, the player count, always in that order and place, and as tall as its content (never stretched, title never pinned to the bottom).
- **Action panel**: an optional short setup form (only when setup is a few fields, as on Last Letter), then the primary action, then the other ways to play. Each action may have a one-line note under it.
- **No How to play, rules or FAQ** on the home screen: they live on `/help`, behind the top bar's help icon. A long setup form goes on the next screen, after the primary action.
- **Layout**: one column on phones (hero, then panel). From 60rem, and on a phone held sideways, two equal columns that start on the same top line under the header. Inputs and buttons share one height (52px).
- **Mascot**: a small character per game, in the spirit of Odd Card's Odd: an SVG with `.f-mascot__body` and `.f-mascot__eye`. The kit blinks it every few seconds and wiggles it when tapped. Both are one-shot classes (never loops), transform only, and off under reduced motion and `data-fx="off"`. A game with no character shows its icon.
- Placement can't drift: `family.css` fixes it, `scripts/kit.test.mjs` checks the values, and the checker fails a template game whose own CSS names `.f-home`, `.f-header`, `.f-footer` or `.f-mascot` (`template-restyle`).

## Components

- **Card (box).** `class="f-box f-card"`: paper surface, 3px outline, hard shadow. `.f-hero` is the page's one accent surface. `.f-box--flat` for nested content with no shadow.
- **Buttons.** Three looks only: `f-btn f-btn--primary` (filled with the accent), `f-btn f-btn--secondary` (outlined), `f-btn f-btn--danger` (red-outlined). Group them with `f-btn-row`. Disabled buttons use a dashed outline. One primary button per page.
- **Form controls.** `f-field` with `f-label`, `f-input`, `f-select`, `f-textarea`, `f-toggle`. One 52px height, one outline, one focus ring.
- **Numeric settings.** Always a number field: `f-stepper` (minus, value, plus). Never a button group (`f-seg`) for a number.
- **Help.** `f-help` is the "?" toggle with help text under it. Help text is short and sits next to the control it explains.
- **Sheets.** `<dialog class="f-sheet">` with `f-sheet__head`, `f-sheet__title`, `f-sheet__close`. A bottom sheet on phones, a centred panel from 48rem.
- **Rows.** `a.f-row` or `button.f-row` with `f-row__main` and `f-row__meta`.
- **Notices.** `f-notice` and `f-notice--error`.
- **Lists and tables.** `f-list`, `f-table-wrap` with `f-table`, `f-empty` for an empty state.
- **404 and error.** Copy `packages/game-kit/template/public/404.html`: `f-error-page` with an `f-box f-card` inside the shell.
- **Rules and FAQ.** `f-rules` (one short rule per line) and `f-faq` (one `<details>` per question).
- **Help page.** The template's `help.html` uses the same shell and the FAQ template. How to play, the rules and the FAQ go here, never on the home screen.
- **Credits page.** Written by `sync-kit` for each template game from `docs/credits.json` (the lists only, not the maintainer's note).

## Accessibility floor

- Text contrast at least 4.5:1 in light and dark.
- Touch targets at least 44px.
- Visible focus on every control; keyboard works for everything; a skip link.
- Everything respects `prefers-reduced-motion`.
- Works at 360px, a phone on its side, 768px and 1280px.

## Apps may set only

`--f-accent`, `--f-on-accent`, `--f-bg`, `--f-ink`, `--f-display-font`. No other `:root` variable, no `@font-face`, no named font family (use `--f-display-font` or the kit UI font), no own header, no own button classes. The checker is `scripts/design-standard-check.mjs`; its rules are listed in `RULES` there.

## Exceptions

`scripts/design-standard-exceptions.json` lists an app and a rule that the app keeps on purpose, with a reason. It is empty: the user chose full adoption for Mafia Night, Quest Night and The Gilded Chamber. Adding an exception needs the user's approval.

## Template rules

`scripts/design-standard-check.mjs` has five more rules for the games listed in `scripts/games-template.json`: `template-shell` (each page has the kit top bar and footer blocks), `all-games-link` (no "All games" anywhere), `home-template` (home is built with `homeHtml()`), `template-restyle` and `raw-spacing`. A game joins the list when it adopts the template, with zero findings; the list only grows.

## Adopting the standard in an app

1. Run `node scripts/design-standard-check.mjs games/<app>` (or without arguments for the whole list) and fix the violations for that app.
2. Remove the app's entries from `scripts/design-standard-known.json`, then run `npm test`.
3. If the app has zero Impeccable findings, add it to `scripts/ci-strict.json`.
4. Adopt the template: put the marker blocks on `index.html`, `help.html` and `404.html`, build home with `homeHtml()`, move How to play and the FAQ to `/help`, remove every "All games" link, add the game to `scripts/games-template.json`, and add `/credits`, `/js/home.js` and the serif font to the service worker's list.
5. Run `npm run sync-kit` if the kit changed, restamp the app's service worker, and commit.

Do not add new entries to the known list; `node scripts/design-standard-check.mjs --write-known` exists for a deliberate change only.
