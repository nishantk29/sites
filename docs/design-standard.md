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

Every page has `<body class="f-std">`, a skip link, then:

```html
<header class="f-header f-header--std">
  <a class="f-header-home" href="https://gamenight.hatethespurs.com/">All games</a>
  <span class="f-header-title">Title</span>
  <a class="f-header-help" href="/help">Help</a>
</header>
<main id="main">…</main>
<footer class="f-footer"><div class="f-footer__in">…</div></footer>
```

The top bar is 56px with the 3px rule underneath. Its "All games" and "Help" links are the standard ones; nothing else goes in it except `.f-header-actions` on a play screen. Pages use `.f-wrap` (or `.f-page` / `.f-page--narrow`), and play screens `.f-wrap--play` with `.f-pane--lead` and `.f-pane--side`.

## Sites: the shared top bar and footer

Every page of every site (`sites/*`) uses the same top bar and footer from `packages/nk-design-system/chrome/chrome.mjs`, styled by `css/chrome.css` (tokens only). They follow the Game Night top bar above, so games and sites read as one family; games can adopt the same markup later by mapping the classes onto `family.css`.

- **Top bar** (`header({ name, icon, home, help, family, current })`), to Nishant's spec of 2026-12-10: on the left the app's own icon and name, linking to its home. On the right two icons only: the family mark (the Hate the Spurs sites mark, to sites.hatethespurs.com; on games the Game Night mark, `family: 'games'`) and help, which opens the app's FAQ and instructions (How to play on games). Each icon has an accessible name, a 44px target and the 3px focus ring. 56px row, 3px ink rule, sticky. No site links, buttons or dropdowns in the bar: a site's own actions (Add stop, My services) and pages (Brands, People) sit in the page.
- **Footer** (`footer({ credits, note })`): on the left **Credits** (the app's anchor on sites.hatethespurs.com/credits/, built from `docs/credits.json`) and the app's own data-source and disclaimer line (36rem measure, about 75 characters a line); on the right **Made by hatethespurs**, linking to sites.hatethespurs.com, set in Instrument Serif 400 (SIL OFL, bundled in the design system's `fonts/`; the only use of a second face). Stacked on phones, side by side from 48rem, spanning the container like the top bar.
- **Use it.** Server and build code import the two functions. Static pages hold `<!-- nk-header {json} --><!-- /nk-header -->` and `<!-- nk-footer {json} --><!-- /nk-footer -->`; `npm run sync-ds` fills them and copies `chrome.css` (and the rest of the system) into each site's `public/ds/`. `scripts/site-chrome.test.mjs` fails when a copy or a block drifts, and the `site-chrome` rule in `scripts/design-standard-check.mjs` fails a site page without them or with its own `<header>` or `<footer>`.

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
- **Help page.** The template's `help.html` uses the same shell and the FAQ template.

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

## Adopting the standard in an app

1. Run `node scripts/design-standard-check.mjs games/<app>` (or without arguments for the whole list) and fix the violations for that app.
2. Remove the app's entries from `scripts/design-standard-known.json`, then run `npm test`.
3. If the app has zero Impeccable findings, add it to `scripts/ci-strict.json`.
4. Run `npm run sync-kit` if the kit changed, restamp the app's service worker, and commit.

Do not add new entries to the known list; `node scripts/design-standard-check.mjs --write-known` exists for a deliberate change only.
