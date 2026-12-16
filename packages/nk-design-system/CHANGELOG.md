# Changelog

## Unreleased

### Changed
- Thinner borders and a paper theme (owner ask 2026-12-16): outlines (`--line`, `--nk-border-w`) are 2px, the top bar is 58px (56px row and a 2px rule); the focus ring stays 3px. Every site moves from the cool white ground to the games' warm paper: `--bg` #F4EFE6, `--surface` #FBF8F1, `--bg-alt` #EAE3D5, `--fill` #E2D9C8, `--rule` #D8CFBE. The palettes' site sets are checked against the paper.
- Logo tile: the top bar's app icon is one tile for every site: 32px, 7px corners, a 2px ring in the page ink (ink on paper, cream in dark). Replaces the dark-only 1.5px outline. Each site's `favicon.svg` is a full-bleed tile in the app's own colour and carries its dark colours in an `@media (prefers-color-scheme: dark)` block. `scripts/logo-tiles.test.mjs` checks 3:1 glyph-on-tile contrast in light and dark.

## 4.0.0 (2026-12-10)

The shared foundation (Nishant, 2026-12-10): one token set and one set of shared components for every game and site. The values come from `packages/foundation` (`npm run sync-foundation` writes them here and into the game kit).

### Changed
- Type scale: 15, 17, 20, 22, 28, 40, and display 44 on phones / 64 from 48rem (home title only). The old names (`--fs-sub` to `--fs-display`) point at these steps; nothing is under 15px (`--fs-foot` was 13, `--fs-callout` 16). Weights 400, 700 and 900 only (`--w-medium` is 700). Line height 1.5 body, 1.15 headings.
- Ground is the games' warm paper, `#F4EFE6` (was `#f8f6f3`), with ink `#1B1A17`; `--bg-alt` `#eae4d7`, `--surface` `#faf7f1`.
- Card shadow 5px (was 4px), every radius 4px (`--r-panel` was 6px), `--s8` 64px as in the games.
- Controls: `.nk-btn`, `.nk-input`, `.nk-select`, `.nk-field` inputs, `.nk-search` and `.nk-seg` are 52px (`--control-h`), with no shadow.
- Top bar: the family link is an outlined house and a visible label ("All sites", "Game Night"), the same as the games; header text 17/700; `family: 'none'` for the hub. Footer: one compact row (Credits left, Made by right at 22px) with an optional one-line note.

### Added
- `search()`, `notFound()` and the `<!-- nk-notfound -->` block in `chrome/chrome.mjs`; the shared search field (`.nk-search__*`), text-page layout (`.nk-textpage`), 404 (`.nk-notfound`) and callout (`.nk-callout`) in `css/chrome.css`.

## 3.1.0 (2026-12-10)

### Added
- `chrome/chrome.mjs` and `css/chrome.css`: the one top bar (app icon and name; family mark and help icons) and footer (credits and the app's note; "Made by hatethespurs") for every site, reusable by games with `family: 'games'` (see `docs/design-standard.md`, "Sites"). `npm run sync-ds` copies the CSS and fonts into each site and fills static pages; `scripts/site-chrome.test.mjs` checks for drift.
- `fonts/instrument-serif-400.woff2` (SIL OFL 1.1), for the footer sign-off only.

### Changed
- Light ground is warm white paper (`--bg` #f8f6f3, `--bg-alt` #efedea, `--surface` #fdfcfa) with warm ink (#1c1a17). The warmth moved from a cream ground into the ink and accents, which Impeccable's colour guidance recommends and its detector no longer flags as the generic cream palette. Muted text stays above 6.7:1.

## Unreleased (2026-12-09)

### Added
- `css/palettes.css`: one colour set per game and site, so each app is its own colour. Three tokens each: `--pal-<app>` (fill, ink text on it), `--pal-<app>-deep` (accent text and links) and `--pal-<app>-tint` (a pale wash), with dark-mode values. `data-palette="<app>"` maps them to `--pal`, `--pal-deep` and `--pal-tint`.
- `scripts/palettes.mjs` builds the file from one hue per app; `test/palettes.test.mjs` checks contrast in both modes and that every pair of fills is clearly apart.
## Unreleased

### Added
- `css/standard.css`: the standard components for sites (card, input, select, textarea, stepper, toggle, segmented control, help, sheet, table, empty and error states, error page and FAQ templates), the same look as the Game Night kit. Additive: nothing existing changes, so copies in sites stay valid until a site links it. See `docs/design-standard.md`.


## 3.0.1 — 2026-12-03

### Fixed
- `--st-done-text` on light paper is now #18692f (5.3:1 on the alt background; it was 4.2:1).

## 3.0.0 — 2026-12-03

Visual move to the Game Night hub's look: warm paper, ink outlines, flat shapes. Sites must re-vendor. Each site keeps its own accent colour (set it in its site.css).

### Changed
- Palette: warm paper `--bg`, ink `--ink` (#1B1A17), and a warm dark mode for both `prefers-color-scheme` and `[data-theme="dark"]`.
- `--hairline` is now ink, for box outlines. `--rule` is the soft divider for list rows.
- Corners are 4px (`--r-control`, `--r-media`, `--r-button`). Pills are gone.
- Boxes, buttons, fields and tiles get a 3px ink outline (`--line`) and a hard shadow (`--shadow`). Buttons lift on hover and sink on press.
- Headings use `--w-heavy` (700). Labels and body stay at 500 and 400.
- The nav is solid paper with a heavy rule. Glass is gone.

### Added
- `.nk-btn--danger` (red-outlined), the third button look.

## 2.0.0 — 2026-11-22

Full visual reset, from the v2 specimen. Sites must re-vendor and check pages that used the old type, space, or ink-2 roles.

### Added
- One shared container: `--maxw: 1200px`, `--margin` 20/40, `--cols` 4/12, `--gutter` 16/24, plus `.grid`.
- Lead type style (`--fs-lead` 19–21, `.lead`).
- Space steps `--s8: 64px`, `--s9: 96px`, `--s10: 128px`.
- `--r-panel` (28px) for featured cards and carousel slides.
- `--accent-tint` for diagrams only.
- `--ink-3` is now muted meta text (`#6e6e73` light, `#a1a1a6` dark).
- Components: `.nk-ring`, `.nk-official`, `.nk-pager`, `.nk-filters`, `.nk-field-row`, `.nk-cz-*` carousel controls (no autoplay; 44px targets).

### Changed
- Type scale: display 44–84, title 1 34–56, title 2 26–36, title 3 21–24, score 64–96. Body stays 17.
- Only two weights: 400 and 500 (`--w-strong` is now 500). Numbers are tabular 500.
- `--ink-2` is lead/secondary text (`#424245` light, `#d2d2d7` dark). Muted copy moves to `--ink-3`.
- Status fills: Done `#1d7a3a`, Working on it `#2f6fcf`, Stuck `#b25e00`, Broken `#7a0f1f`, Not started `#aeaeb2` (fill only). Label tokens (`--st-*-text`) stay at least 4.5:1 on `--bg` and `--bg-alt`.
- `.wrap` is `min(--maxw, 100% - 2 * --margin)` with no side padding, so every section shares one left edge.
- `.section` spacing is 96px (64px below 740px). Footer padding is 64px.
- Nav: 10px accent dot on the brand, body-size wordmark, 15px links.
- Buttons are 48px capsules at weight 500. Search fields are 56px at body size.
- Radii: control 12px, media 20px.

### Removed
- Space steps 72 and 120 (old `--s8` / `--s9`).
- The fluid `--gutter: clamp(20px, 4vw, 48px)` and `--maxw: 1120px` container.

## 1.0.1 — 2026-11-22

`[hidden] { display: none !important; }` in `base.css`, so components that set `display` still honour the hidden attribute.

## 1.0.0 — 2026-11-22

Initial tokens, base, components, and Inter.
