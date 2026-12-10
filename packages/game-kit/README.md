# game-kit

The one source for what every Game Night game shares, so the games feel like one family without looking alike.

- `family.css`: tokens and the three button looks, the header and footer, and the shared frame and boxes. Each game sets only five variables on `:root`: `--f-accent`, `--f-on-accent`, `--f-display-font`, `--f-bg`, `--f-ink`.
- `fonts/`: Geist (variable, weights 100 to 900) and its licence. `family.css` sets Geist as the UI font.
- `fonts/src/`: source fonts that more than one game subsets for itself (Alegreya and Alegreya Sans, SIL OFL 1.1, used by the printable guides of Council Night and Mafia Night). They are inputs to each game's `scripts/fonts/subset.py`, not deployed and not copied by `sync-kit`.
- `seating.js` (+ `seating.test.js`): the Host's seat order as pure functions (`moveSeat`, `seatOf`, `isValidOrder`, `joinOrder`). Opt-in: a game that has `public/js/seat-order.js` (its copy of this file) gets it kept in step by `sync-kit`. The Odd Card is the first game to use it; its seat list and help styles live in that game's own `styles.css` for now.
- `template/`: the starter a new game is made from.

## Commands (run from the repo root)

- `npm run sync-kit`: copy `family.css` and the Geist font into every game that links `/family.css`, and restamp each game's service worker.
- `npm run check-kit`: fail if any copy has drifted from this folder. `npm test` runs it.
- `npm run new-game -- <folder> "<Title>" <subdomain> "<accent hex>" "<tagline>"`: scaffold `games/<folder>` from the template, then sync the kit into it.

Edit the kit here, run `sync-kit`, and commit the copies. Never edit a copy inside a game.

## What is shared and what is not

Shared and identical: spacing, type scale, radii, tap size, buttons, header, footer, the page frame and boxes, motion, the Geist font.
Per game: accent, background and ink colours, an optional display font, the art, and the rules.

## Layout and boxes: Last Letter is the reference

Every game should look like Last Letter (`games/last-letter`), with the same box sizes and one header (Nishant, 2026-12-09). Its values are the kit's tokens and classes, and Last Letter uses them, so check a change there first.

Tokens:

- `--f-border` (3px): outline width of boxes, buttons and fields.
- `--f-shadow-x` (5px) and `--f-shadow` (`5px 5px 0` ink): the hard offset shadow.
- `--f-frame` (76rem): the widest content frame. `--f-col` (40rem): the phone column.
- `--f-pane-lead` (5fr), `--f-pane-side` (6fr), `--f-pane-gap` (48px): the two panes on wide screens.
- `--f-box-pad` (24px 16px) and `--f-box-pad-wide` (32px): hero padding on phones and in a laptop's lead pane.
- `--f-frame-pad`: side padding that lines content up with the frame (16px on phones).

Classes:

- `.f-header`, with `.f-header-title` and `.f-header-actions` (right-aligned buttons): one bar, 56px, with a 3px ink rule underneath, its contents lined up with the frame on a laptop and clear of the notch on a phone.
- `.f-wrap`: the page. One 40rem column on phones; from 60rem wide, and on a phone held sideways, two panes in the 76rem frame.
- `.f-wrap--play`: a play screen under the header. The panes swap to 6fr / 5fr and stretch to the height.
- `.f-pane` with `.f-pane--lead` (the hero or the board; sticky on wide screens) or `.f-pane--side` (everything you act on).
- `.f-box`: a paper box with the ink outline, 4px corners and the hard shadow. Its margin keeps the shadow from being clipped.
- `.f-hero`: the page's one accent surface, a box filled with `--f-accent`. In a lead pane on a laptop it fills the height and sets its text at the bottom.

Breakpoints are written out in `family.css` because media queries can't read custom properties: `(min-width:60rem)`, and `(orientation:landscape) and (min-width:40rem) and (max-height:36rem)` for a phone on its side. Game-specific pieces (Last Letter's big letter, timer and pips) stay in each game's own `styles.css`.
## Help text (2026-12-09)

Every setting and control gets a short line of help text that is always visible. Do not rely on hover tooltips: phones have no hover, and screen readers can't always reach them.

- Put a `<p class="f-help" id="…">` directly under the control and link it with `aria-describedby` on the control.
- For a longer explanation, add the kit's "?" toggle after it: `<details class="f-help"><summary aria-label="More about …"><span aria-hidden="true">?</span></summary><p>…</p></details>` (see `docs/design-standard.md`, Help). It opens with a tap, Enter or Space, and needs no script.
- Keep help to one plain sentence. Say what the control changes, not how the game works.
