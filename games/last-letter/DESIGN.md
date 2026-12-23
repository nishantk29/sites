# Last Letter design

Last Letter wears the Game Night hub look: warm paper, ink outlines, hard offset shadows, Geist in 900 weight for headings. It keeps one colour of its own, a teal accent. Uses the family kit (`packages/game-kit`): do not edit `public/family.css` or the Geist copy here; run `npm run sync-kit` from the repo root. `test/design.test.js` enforces everything below.

## Tokens

Five variables on `:root` in `public/styles.css`, plus the hub's extras. Dark follows the system scheme (`prefers-color-scheme`), no toggle.

| Variable | Light | Dark | Notes |
| --- | --- | --- | --- |
| `--f-accent` | `#3CC8E6` | same | The game's colour. Fill of the one primary button and the one hero surface, always with a 3px ink outline. |
| `--f-on-accent` | `#1B1A17` | same | Text on the accent. About 9.6:1 on the teal; the accent itself never changes. |
| `--f-display-font` | `"Geist"` | same | Geist for display and UI. No other face. |
| `--f-bg` | `#F4EFE6` | `#171613` | Paper. |
| `--f-ink` | `#1B1A17` | `#F1EBDF` | Text, outlines, shadows, focus ring. |
| `--f-line` | ink | ink | The kit's outline colour, set to ink. |
| `--f-danger` | `#B42318` | `#F26B66` | Darkened in light: the kit red is 2.6:1 on paper. |
| `--paper-2` | `#EAE4D7` | `#24221D` | Lives panel. |
| `--muted` | `#4D4A42` | `#B9B2A4` | Secondary text. |
| `--wash` | ink at 8% | ink at 10% | Hover and the current player's row. |

`test/design.test.js` computes the ratios: every text pair is at least 4.5:1 and every outline at least 3:1, in both modes.

## Look

- The letter band and the lives panel are full areas of colour with no outline (redesign 2026-12-23; the warm paper look is gone). No blur anywhere. No gradients, no glows.
- Headings are Geist 900 with tight tracking. The home and game-over screens put the headline on one teal hero card.
- Buttons are the family's three looks only: filled primary (one per screen, at the bottom, 52px), outlined secondary, red-outlined danger. 3px outline, 4px corners, weight 700, never a pill. Letter keys on the pad are secondary at 44px.
- Fields (names, selects) have a 3px ink border, 4px corners and a 52px height. Controls inherit the page font.
- The only round shapes are the lives pips, which are true dots.
- Labels are sentence case, no exclamation marks. No emoji and no symbol glyphs as UI; every printed character exists in Geist (tested).
- Focus ring: 3px ink, offset 3px. Taps are at least 44px.
- Phone first at 390px: the pad is seven columns, the lives list is two, nothing scrolls sideways.
- Every screen: each page is a lead pane (the hero, or the turn and the letter) and a side pane (everything you act on). On phones they stack. From 60rem wide, and on a phone held sideways, they sit side by side inside a 76rem frame: the hero fills the left height on the home and game-over screens, and the letter card fills it on the play screen, with the controls on the right and the main button at the bottom. This is the pattern the other games follow.
- The frame, panes, boxes and header now live in the kit (`packages/game-kit/family.css`), taken from this game's values: `.f-wrap`, `.f-wrap--play`, `.f-pane--lead`, `.f-pane--side`, `.f-box`, `.f-hero` and `.f-header` with `.f-header-actions`, sized by `--f-border`, `--f-shadow`, `--f-frame`, `--f-col` and the pane tokens. Last Letter is the reference look for every game; `public/styles.css` keeps only what is its own (the letter card's fill, the timer, the lives rows and pips, the pad). The play header has the kit's 3px ink rule underneath.

## The one standout moment: the letter change

The current letter is huge (Geist 900) on the teal card. When it changes, the new letter rises 12px and fades in over 280ms on the kit's ease, once per change. Under `prefers-reduced-motion` it is instant, as are button presses. Nothing else animates apart from the timer bar, a plain width change written every 100ms (a value readout, not decoration). Nothing loops and there is no ambient background.

## The referee's turn

One tap rules a turn: the word's last letter (good word), Not a word, or Already said, with Undo for a slip. The band holds whose turn, the letter, the category and the clock, and the pad sits directly under it, so nothing needs scrolling at 360 by 640.

## Accessibility

- The timer is a progressbar with the seconds as its value; the visible numbers are hidden from screen readers so they are not read every second.
- The status line is a polite live region. Focus moves to the turn heading after each turn.
- Read aloud is a feature: the toggle is hidden where speech synthesis is missing.

## Rooms

The room screens (make, join, lobby, room bar, phone settings) come from `packages/rooms` and use its `rooms.css`. The turn page keeps this game's own look: the same two panes, the big letter and its change, the timer bar and the lives. On your turn the side pane ends with the word box, a secondary Pass and lose a life, and the primary Play word. A danger-look Challenge button shows on the other phones while the last word can be challenged. Room (in the header) swaps the side pane for the room sheet. A refusal shows as an error under the box only on the phone that sent it. Focus goes to the word box when your turn starts and to the turn heading otherwise.

## Offline

`public/sw.js` precaches every served file. `VERSION` is a content hash stamped at deploy time by `scripts/stamp-assets.mjs` (the committed file keeps `'dev'`). The test fails when it is stale or a served file is missing from `FILES`. The 404 page uses the same stylesheet and hero.

## Exceptions

- The accent stays teal in dark mode (the hub itself switches its ink accent to cream) because teal is this game's identity.
- Light-mode `--f-danger` is darker than the kit default.

## The table look

Last Letter wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a deep cyan: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

