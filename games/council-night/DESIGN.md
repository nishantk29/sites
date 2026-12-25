# The Gilded Chamber design

The Gilded Chamber is on the Game Night design standard (`docs/design-standard.md`, adopted 2026-12-10, with no exceptions). The kit (`packages/game-kit/family.css`) draws the page shell, the header with "All games" and "Help", the buttons, fields, cards, sheets, type, and the 404, error, rules, FAQ, help and print pages. The game keeps only its own colours, its low-opacity sun behind the page, and its role and card art. Do not edit `public/family.css` or the Rubik copy here; change the kit and run `npm run sync-kit` from the repo root. `scripts/design-standard-check.mjs` (run by the root `npm test`), `test/design.test.js` and `test/restyle.test.js` enforce what follows.

## Tokens

The game sets the kit's five variables on `:root` in the theme block at the end of `public/styles.css`, and nothing else on `:root`. Dark follows the system scheme by default. The shared sun/moon icon in the kit top bar (`packages/foundation/theme.mjs`; Gilded moves an old "low light" choice into it once, in `js/app.js`) sets light or dark by hand (`html[data-theme="light" | "dark"]`), remembered on the device. An old stored low-light setting becomes dark. Those blocks override only `--f-bg` and `--f-ink`.

| Variable | Light | Dark |
| --- | --- | --- |
| `--f-accent` | `#E39A01` | same |
| `--f-on-accent` | `#1B1A17` | same |
| `--f-display-font` | `"Rubik"` | same |
| `--f-bg` | `#F4EFE6` | `#171613` |
| `--f-ink` | `#1B1A17` | `#F1EBDF` |

Everything else is the kit's: `--f-muted`, `--f-surface`, `--f-wash`, `--f-danger-ink`, spacing, type sizes, shadows and motion. The two team colours belong to the card art: `--reform-fill` (`#2F5A8A`) and `--cabal-fill` (`#8A1913`) with `--on-fill` text are set on the game's own containers, not `:root`, and the team text colours `--town` and `--mafia` are those fills mixed with the ink. `scripts/contrast.mjs` (also run by `test/design.test.js`) computes the same mixes and checks every text pair at 4.5:1 or better in all three modes.

## Look

- Every page is the kit's shell: the standard header, the field and the choices (below), and the kit footer with Credits and the maker. The header and footer are static markup in `public/index.html` (kit marker blocks, filled by `npm run sync-kit`), outside `#app`.
- Buttons are `f-btn` with one of the three looks: primary (one per screen), secondary, danger. Old hook classes (`gs-pri`, `roles-chip`, `err-link`) stay only as hooks for behaviour and tests; they never restyle the button.
- Fields are `f-field`, `f-label`, `f-input`; steppers are `f-stepper`; sheets are `f-sheet`; the FAQ is `f-faq`; the rules are `f-rules`; tables are `f-table`.
- In a game, the play bar (`.f-playbar.play-bar`, at the top of the page) holds the room code, the timer, the Roles chip and the phase. It wraps on a phone.
- The card art (role cards, ballots, policy tiles, card backs) is drawn in `card_art.js` and keeps its own colours and sunburst so the phone cards match the printed deck.
- The sun behind the page (`.bg-scene` in `redesign.css`) is the ambient background: low opacity, transform only, off under reduced motion and on the table screen.

## The field and the chamber

One deep green field (`--field`, `#103F27`) runs edge to edge under the header and leads every screen with a drawn picture. What you press sits under it on phones, with the main button pinned to the bottom, and beside it on laptops (7 parts field, 5 parts choices). There are no boxes on the field. It stays the same colour in dark mode.

- **The chamber** (`chamberDesk`, `deskSeat` and `cameo` in `public/js/art.js`, `roundTable` in `public/js/app.js`) is a horseshoe desk with one ivory portrait in a gold oval per player. Everyone sits in the same place on every phone. The words for the moment sit in the middle of the floor. A portrait turns amber when that player is nominated or picked; the gavel and the seal sit on the outer side of the Speaker and the Steward.
- **The board** is two bands of colour across the top of the field, blue for Reforms and red for Decrees, always in view. What each space does is written beside or under the field (`boardNotes`).
- **Secret moments** (your role, your two policies, the docket) are all field, with the cards whole on the screen and nothing else on it.
- **A two-way answer** (Reform or Decree, the Boss question, a veto) takes the place of the main button until it is picked, then the main button records it, with Change beside it.
- **The end** takes the winner's colour, blue for the Loyalists and deep red for the Syndicate, and hangs everyone's portrait in a gallery with their role. The Boss wears a mask. There is no pop-up over it.
- **Setup** uses the same two halves: a picture for the step (the code, the roles as medals, how everyone plays, the seated chamber) and the choices.
- **A phone on its side** puts the field on the left and the choice on the right, always in view. Eight or more players on a short phone get a wider, flatter desk and smaller portraits.

Colours used only on the field: gold `#E2B04A`, ivory `#F6EBD3`, desk `#1C6243`, deep `#0A2618`. All of this is in `public/chamber.css`, loaded last.

## Game layout

The game's own parts (boards, round table, steps, tabs, chat, tools) keep their layout in `transit.css`: a lead pane (boards and table) and a side pane (the current step and its main button), side by side from 60rem, three columns (log, table, chat and tools) from 1100px. The host's setup steps use the same split.

## Motion

- Steps rise and fade on the kit's `--f-ease` in `--f-dur-fast`. Presses use the kit's `--f-press` and `--f-press-scale`. Only transform and opacity move; nothing in the UI runs over 400ms.
- Arriving from the hub is a single 300ms fade of the page.
- Under `prefers-reduced-motion`, or with Animations off in Table Tools (`html.fx-off`), nothing moves.

## Offline

`public/sw.js` precaches every served file. Its `VERSION` is a content hash: run `node scripts/stamp-sw.mjs` from this folder after any change under `public/`. After changing `src/error-page.js` or the error screen, run `node scripts/build-404.mjs` first to rebuild `public/404.html`.

## Title face (2026-12-25)

Titles use Uncial Antiqua, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
