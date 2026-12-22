# The Gilded Chamber design

The Gilded Chamber is on the Game Night design standard (`docs/design-standard.md`, adopted 2026-12-10, with no exceptions). The kit (`packages/game-kit/family.css`) draws the page shell, the header with "All games" and "Help", the buttons, fields, cards, sheets, type, and the 404, error, rules, FAQ, help and print pages. The game keeps only its own colours, its low-opacity sun behind the page, and its role and card art. Do not edit `public/family.css` or the Geist copy here; change the kit and run `npm run sync-kit` from the repo root. `scripts/design-standard-check.mjs` (run by the root `npm test`), `test/design.test.js` and `test/restyle.test.js` enforce what follows.

## Tokens

The game sets the kit's five variables on `:root` in the theme block at the end of `public/styles.css`, and nothing else on `:root`. Dark follows the system scheme by default. The shared sun/moon icon in the kit top bar (`packages/foundation/theme.mjs`; Gilded moves an old "low light" choice into it once, in `js/app.js`) sets light or dark by hand (`html[data-theme="light" | "dark"]`), remembered on the device. An old stored low-light setting becomes dark. Those blocks override only `--f-bg` and `--f-ink`.

| Variable | Light | Dark |
| --- | --- | --- |
| `--f-accent` | `#D68B5E` (the light colour of the game's hub tile, written by `npm run sync-logos`; fills only) | same |
| `--f-on-accent` | `#1B1A17` (6.4:1 on the accent) | same |
| `--f-display-font` | `"Geist"` | same |
| `--f-bg` | `#F4EFE6` | `#171613` |
| `--f-ink` | `#1B1A17` | `#F1EBDF` |

Everything else is the kit's: `--f-muted`, `--f-surface`, `--f-wash`, `--f-danger-ink`, spacing, type sizes, shadows and motion. The two team colours belong to the card art: `--reform-fill` (`#2F5A8A`) and `--cabal-fill` (`#8A1913`) with `--on-fill` text are set on the game's own containers, not `:root`, and the team text colours `--town` and `--mafia` are those fills mixed with the ink. `scripts/contrast.mjs` (also run by `test/design.test.js`) computes the same mixes and checks every text pair at 4.5:1 or better in all three modes.

## Look

- Every page is the kit's: the standard header, `f-wrap` with a lead pane (the accent `f-hero`) and a side pane of `f-box f-card` sections, and the kit footer with Credits and the maker. The header and footer are static markup in `public/index.html` (kit marker blocks, filled by `npm run sync-kit`), outside `#app`.
- Buttons are `f-btn` with one of the three looks: primary (one per screen), secondary, danger. Old hook classes (`gs-pri`, `roles-chip`, `err-link`) stay only as hooks for behaviour and tests; they never restyle the button.
- Fields are `f-field`, `f-label`, `f-input`; steppers are `f-stepper`; sheets are `f-sheet`; the FAQ is `f-faq`; the rules are `f-rules`; tables are `f-table`.
- In a game, the play bar (`.f-playbar.play-bar`, at the top of the page) holds the room code, the timer, the Roles chip and the phase. It wraps on a phone.
- The card art (role cards, ballots, policy tiles, card backs) is drawn in `card_art.js` and keeps its own colours and sunburst so the phone cards match the printed deck.
- The sun behind the page (`.bg-scene` in `redesign.css`) is the ambient background: low opacity, transform only, off under reduced motion and on the table screen.

## Game layout

The game's own parts (boards, round table, steps, tabs, chat, tools) keep their layout in `transit.css`: a lead pane (boards and table) and a side pane (the current step and its main button), side by side from 60rem, three columns (log, table, chat and tools) from 1100px. The host's setup steps use the same split.

## Motion

- Steps rise and fade on the kit's `--f-ease` in `--f-dur-fast`. Presses use the kit's `--f-press` and `--f-press-scale`. Only transform and opacity move; nothing in the UI runs over 400ms.
- Arriving from the hub is a single 300ms fade of the page.
- Under `prefers-reduced-motion`, or with Animations off in Table Tools (`html.fx-off`), nothing moves.

## Offline

`public/sw.js` precaches every served file. Its `VERSION` is a content hash: run `node scripts/stamp-sw.mjs` from this folder after any change under `public/`. After changing `src/error-page.js` or the error screen, run `node scripts/build-404.mjs` first to rebuild `public/404.html`.
