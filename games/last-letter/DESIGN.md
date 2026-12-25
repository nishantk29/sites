# Last Letter design

Last Letter wears the Game Night hub look: warm paper, ink outlines, hard offset shadows, Rubik in 900 weight for headings. It keeps one colour of its own, a teal accent. Uses the family kit (`packages/game-kit`): do not edit `public/family.css` or the Rubik copy here; run `npm run sync-kit` from the repo root. `test/design.test.js` enforces everything below.

## Tokens

Five variables on `:root` in `public/styles.css`, plus the hub's extras. Dark follows the system scheme (`prefers-color-scheme`), no toggle.

| Variable | Light | Dark | Notes |
| --- | --- | --- | --- |
| `--f-accent` | `#3CC8E6` | same | The game's colour. Fill of the one primary button and the one hero surface, always with a 3px ink outline. |
| `--f-on-accent` | `#1B1A17` | same | Text on the accent. About 9.6:1 on the teal; the accent itself never changes. |
| `--f-display-font` | `"Rubik"` | same | Rubik for display and UI. No other face. |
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
- Headings are Rubik 900 with tight tracking. The home and game-over screens put the headline on one teal hero card.
- Buttons are the family's three looks only: filled primary (one per screen, at the bottom, 52px), outlined secondary, red-outlined danger. 3px outline, 4px corners, weight 700, never a pill. Letter keys on the pad are secondary at 44px.
- Fields (names, selects) have a 3px ink border, 4px corners and a 52px height. Controls inherit the page font.
- The only round shapes are the lives pips, which are true dots.
- Labels are sentence case, no exclamation marks. No emoji and no symbol glyphs as UI; every printed character exists in Rubik (tested).
- Focus ring: 3px ink, offset 3px. Taps are at least 44px.
- Phone first at 390px: the pad is seven columns, the lives list is two, nothing scrolls sideways.
- Every screen: each page is a lead pane (the hero, or the turn and the letter) and a side pane (everything you act on). On phones they stack. From 60rem wide, and on a phone held sideways, they sit side by side inside a 76rem frame: the hero fills the left height on the home and game-over screens, and the letter card fills it on the play screen, with the controls on the right and the main button at the bottom. This is the pattern the other games follow.
- The frame, panes, boxes and header now live in the kit (`packages/game-kit/family.css`), taken from this game's values: `.f-wrap`, `.f-wrap--play`, `.f-pane--lead`, `.f-pane--side`, `.f-box`, `.f-hero` and `.f-header` with `.f-header-actions`, sized by `--f-border`, `--f-shadow`, `--f-frame`, `--f-col` and the pane tokens. Last Letter is the reference look for every game; `public/styles.css` keeps only what is its own (the letter card's fill, the timer, the lives rows and pips, the pad). The play header has the kit's 3px ink rule underneath.

## The road (every in-game screen)

`public/js/scene.js` draws one scene for setup, each turn, the end and the room: a road in the deep cyan running straight on from the top bar, with hills behind, a road sign and a car.

- The letter is on the sign, as large as the space allows. When it changes it rises 12px and fades in, once per change, over 280ms on the kit's ease.
- The car is the clock: it drives the length of the road as the turn's time runs out, with the seconds beside it.
- Everyone's lives sit above the sign, four to a row, with the player whose turn it is filled in.
- At the end the winner's name is on the sign. Setup shows the same road with an A.
- On a phone or tablet the scene takes the height the letters leave. On a laptop or a phone on its side it is the left side and stays in view. On a small phone, and on your own phone when it is your turn, the sign stands beside the names so the letter stays large and the word box clears the keyboard.
- Nothing loops and there is no ambient background. Under reduced motion and Effects off the letter changes at once and the car moves in steps.

## The referee's turn

One tap rules a turn: the word's last letter (good word), Not a word, or Already said, with Undo beside them for a slip. A lost life is said in red where the referee is looking. Nothing needs scrolling at 375 by 548.

## Accessibility

- The timer is a progressbar with the seconds as its value; the visible numbers are hidden from screen readers so they are not read every second.
- The status line is a polite live region. Focus moves to the turn heading after each turn.
- Read aloud is a feature: the toggle is hidden where speech synthesis is missing.

## Rooms

The room screens (make, join, lobby, room bar, phone settings) come from `packages/rooms` and use its `rooms.css`. The turn page is the same road as on one phone. On your turn the side starts with the word box, a secondary Pass and lose a life, and the primary Play word. A danger-look Challenge button shows on the other phones while the last word can be challenged. Room (in the header) swaps the side pane for the room sheet. A refusal shows as an error under the box only on the phone that sent it. Focus goes to the word box when your turn starts and to the turn heading otherwise.

## Offline

`public/sw.js` precaches every served file. `VERSION` is a content hash stamped at deploy time by `scripts/stamp-assets.mjs` (the committed file keeps `'dev'`). The test fails when it is stale or a served file is missing from `FILES`. The 404 page uses the same stylesheet and hero.

## Exceptions

- The accent stays teal in dark mode (the hub itself switches its ink accent to cream) because teal is this game's identity.
- Light-mode `--f-danger` is darker than the kit default.

## The table look

Last Letter wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a deep cyan: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

## Title face (2026-12-25)

Titles use Abril Fatface, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
