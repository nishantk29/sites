# Code Breaker design

Same look as the Game Night hub: warm paper, ink type, 3px ink outlines, 4px corners, hard offset shadows, Geist for everything with 900-weight tight headings. The game keeps its own gold as its identity. It uses the family kit (`packages/game-kit`); do not edit `public/family.css` or `public/fonts/geist-var.woff2` here, run `npm run sync-kit` from the repo root. The old noir look (Limelight, Rubik, dark only, blood red, theme toggle, ambient vault scene) is gone.

## Tokens (`public/styles.css`, `:root`)

| Variable | Light | Dark |
| --- | --- | --- |
| `--f-accent` | `#FFC20E` yellow | same |
| `--f-on-accent` | `#1B1A17` | same |
| `--f-display-font` | `"Geist"` | same |
| `--f-bg` | `#F4EFE6` paper | `#171613` |
| `--f-ink` | `#1B1A17` | `#F1EBDF` |

Hub extras: `--f-line` (= ink, for outlined buttons), `--f-danger` (`#A3201A` / `#FF8F88`), `--paper-2`, `--muted`, `--wash`. Dark follows the system (`prefers-color-scheme`); there is no toggle and no saved theme. `test/design.test.js` computes every text pair (4.5:1 or better) in both modes.

## Page shell and layout

Code Breaker follows the shared design standard (`docs/design-standard.md`). Every page has the standard top bar: All games, the title (a link home in the game), and Help. In the game, Help opens the How to play sheet; `/help` is the same text as a page, written from `public/js/faq.js` by `node scripts/build-help.mjs` (`test/help.test.js` fails when it is stale). The 404 uses the kit's error card. On a phone the game is one 34rem column. From 60rem wide, and on a phone held sideways, it uses the width: home puts the hero beside the ranks, play puts the case file beside the board, and the result puts the case file beside the verdict.

## Look

- Yellow is the accent: the fill of the one primary button and of one hero surface (home hero, case header on the play screen, result hero), always with the 3px ink outline and the 5px hard shadow. Nothing else is gold. The chosen rank takes the hub's pressed-chip look (ink fill, paper text).
- Surfaces (hero, rank cards, board, case file, dossier, rules sheet): 3px ink border, 4px corners, `5px 5px 0 var(--f-ink)`. Rows inside the board and log are separated by 2px ink rules. No blur, no gradients.
- Buttons: the family's three looks only (filled primary, outlined secondary, red-outlined danger; the game has no danger action), 3px ink outline, weight 700. Labels are sentence case.
- Focus ring: 3px ink, offset 3px. Taps are 44px or more (slots 44, palette pegs 52x48, rank cards 64, primary 52).

## Pegs and feedback

Peg colours are game data, not UI accents, so the eight pegs keep their own colours (each also has a letter and a shape, so colour is never the only clue). Letters are near-black on every peg (4.5:1), pegs have a dark outline on paper and are 3:1 on dark. Feedback pegs are drawn in ink: exact is a solid disc, misplaced a paper ring with a dot, none a small muted dot.

## Dial, the mascot

Dial the safe is the page's one hero drawing. It holds still (Nishant, 2026-12-09: no decorative motion); it only changes pose, squinting on a win and opening its eyes wide on a loss. It is flat art recoloured by ink, paper and the accent, kept from the old look. Nothing loops, and there is no ambient background.

## Motion

Motion is feedback only: a peg pops in when placed, a scored guess row drops in, the code is revealed at the end, and a sheet rises when it opens. The home and result screens do not animate in. Transform and opacity only, 400ms or less, one ease (`--f-ease`). Reduced motion turns it all off, through CSS and through `data-fx="off"` set before first paint. No duration scale knob.

## Exceptions on purpose

- The eight peg colours (above).
- The home icon set (`public/icons/`) keeps its walnut tile with four pegs; it is an app icon, not page UI.
- The PWA manifest colours are the light paper (`#F4EFE6`) because a manifest cannot follow the system theme; the page's `theme-color` meta does.

## Build

After any change in `public/`: `node scripts/stamp-sw.mjs` (or `npm run sw`). The embedded build (`npm run build`, `scripts/build-embedded.mjs`) reads `public/` at build time, so rerun it before an embedded deploy; `dist-embedded/` is not committed.

## The table look

Code Breaker wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a graphite blue: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

