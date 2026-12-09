# The Gilded Chamber design

The Gilded Chamber wears the Game Night family look, as Last Letter does: warm paper, ink text and outlines, hard offset shadows, Geist in 900 weight for headings. It keeps one colour of its own, a gold accent (the gilded-chamber palette colour), and two team colours for the game itself (Loyalist blue, Syndicate red). It uses the family kit (`packages/game-kit`): do not edit `public/family.css` or the Geist copy here; run `npm run sync-kit` from the repo root. `test/design.test.js` and `test/restyle.test.js` enforce what follows.

## Tokens

The family's five variables sit on `:root` in the theme block at the end of `public/styles.css`. Dark follows the system scheme (`prefers-color-scheme`); low-light mode (`html[data-dim="1"]`, the switch in the footer and the game bar) is a darker, softer paper for dim rooms, whatever the system says.

| Variable | Light | Dark | Low light | Notes |
| --- | --- | --- | --- | --- |
| `--f-accent` | `#E39A01` | same | same | The game's colour. Fill of the one primary button and the one hero card, always with a 3px ink outline. |
| `--f-on-accent` | `#1B1A17` | same | same | Text on the accent, 7.4:1. |
| `--f-display-font` | `"Geist"` | same | same | Geist for display and UI. No other face on the web pages. |
| `--f-bg` | `#F4EFE6` | `#171613` | `#0E0D0B` | Paper. |
| `--f-ink` | `#1B1A17` | `#F1EBDF` | `#D9D2C4` | Text, outlines, shadows, focus ring. |
| `--paper-2` | `#EAE4D7` | `#24221D` | `#1A1915` | Cards and panels. |
| `--muted` | `#4D4A42` | `#B9B2A4` | `#A39C8E` | Secondary text. |
| `--f-danger` | `#B42318` | `#F26B66` | `#F26B66` | Darkened in light: the kit red is too light on paper. |
| `--reform-fill`, `--cabal-fill` | `#2F5A8A`, `#8A1913` | same | same | The boards, policy tiles, Aye and Nay, and the winner card, with `--on-fill` (`#FFF8EC`) text. |
| `--town`, `--mafia` | `#2F5A8A`, `#8A1913` | `#A9C8F0`, `#FF9C8C` | as dark | Team names and marks in text. |

The older names (`--room`, `--candle`, `--smoke`, `--brass` and so on) are aliases of these, so the shared components read the same tokens. `scripts/contrast.mjs` (also run by `test/design.test.js`) computes every text pair in all three modes: each is at least 4.5:1. The ink outline on the paper is far above 3:1 in every mode.

## Look

- Surfaces (the steps of the game, the rules, panels, the boards) have a 3px ink border, 4px corners (`--f-r-inset`) and a hard `5px 5px 0` ink shadow (`--lift-2`). No blur, no gradients, no glows, no side stripes.
- The hero is the one gold card on a page: the home title, How to play, Questions and answers, the join form and the error pages. The boards and the winner card are filled in their team colour instead.
- Headings are Geist 900 with tight tracking. Labels are sentence case, with no exclamation marks. Named house rules (Phase Timer, Table Tools and so on) keep their capitals because the FAQ and the setup refer to them by name.
- Buttons are the family's three looks only: filled primary (one per screen), outlined secondary, red-outlined danger. 3px outline, 4px corners, weight 700, never a pill. Disabled is a dashed outline.
- Fields have a 3px ink border, 4px corners and a 52px height. Taps are at least 44px. The focus ring is 3px ink.
- The tab bar and the game bar are paper with a 3px ink rule; the current tab is filled with ink.
- The card art (role cards, ballots, policy tiles, card backs) is the game's printed deck, drawn in `card_art.js`, and keeps its own sunburst design so the phone cards match the printed ones.
- The game's mark is the Boss mask: big in the home hero, small and still in the game bar.

## Every screen

Each page is a lead pane and a side pane (`.duo`, `.pane.lead`, `.pane.side`, in `transit.css`).

- Phones: one column, in reading order. The main button sits in a paper dock with a hard top edge, fixed above the tab bar.
- From 60rem wide, and on a phone held sideways (`(orientation:landscape) and (min-width:40rem) and (max-height:36rem)`), the panes sit side by side in a 76rem frame. On the home, join and error pages the hero fills the left height; the controls are on the right with the main button at the bottom.
- In a game below 1100px the lead pane is the boards and the round table, and the side pane is the current step with its main button. At 1100px and up the page already has three columns (log, table, chat and tools), so the table column stacks the step above the boards and the main button stays in view.
- The host's setup steps split the same way: the step's heading on the left, its controls and the dock on the right.
- On a phone held sideways the docks stop pinning (there is too little height) and sit at the end of the side pane.
- The TV table screen is the three-column layout without a dock or tab bar. Print pages keep their own sheet (`print.css`): a paper bar with the family buttons, and the card faces in their print fonts.

## Header

The top bar with the "All games" link back to the Game Night hub is one block: `topBar()` in `public/js/app.js` and the "Header block" in `public/transit.css`, both marked. It is a single quiet 44px link, so the shared family header can replace it later without touching the rest of the page. Inside a game the game bar replaces it.

## Motion

- The one standout moment on the home page is the Boss mask: a tap tilts it and it blinks once now and then. Each plays once and stops; nothing loops.
- Steps rise 12px and fade in on the kit's ease, at most 280ms. Button presses scale to .97. Only transform and opacity move.
- Arriving from the hub is a single 300ms fade of the page.
- Under `prefers-reduced-motion`, or with Animations off in Table Tools (`html.fx-off`), nothing moves.

## Offline

`public/sw.js` precaches every served file. Its `VERSION` is a content hash: run `node scripts/stamp-sw.mjs` from this folder after any change under `public/`. After changing `src/error-page.js` or the error screen, run `node scripts/build-404.mjs` to rebuild `public/404.html`.

## Exceptions

- The accent stays gold in dark and low light, as Last Letter's teal does.
- The printed cards (`print.css`, `card_art.js`) keep their poster faces and sunburst art; they are print artwork, not page UI.
