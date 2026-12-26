# Bluff Dice design

The lead pane is the table: one field of leather brown from edge to edge, with everyone's cup, the bid and the dice drawn on it. The buttons sit beside it (laptop) or below it (phone) on the page. Uses the family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik font here; run `npm run sync-kit` from the repo root.

## What this game sets

Five variables on `:root` in `public/styles.css`, plus the hub's extras:

| Variable | Light | Dark (system) |
| --- | --- | --- |
| `--f-accent` | `#9A5A2B` (brown, with white text: the primary button fill and the one hero surface) | same |
| `--f-on-accent` | `#FFFFFF` (about 5.4:1 on the brown) | same |
| `--f-display-font` | `"Rubik"` | same |
| `--f-bg` | `#F4EFE6` | `#171613` |
| `--f-ink` | `#1B1A17` | `#F1EBDF` |
| `--f-line` | ink (the family outlined button uses it) | ink |
| `--muted` | `#4D4A42` | `#B9B2A4` |
| `--paper-2`, `--wash` | `#EAE4D7`, 8% ink | `#24221D`, 10% ink |
| `--f-danger` | `#B3261E` (darkened for contrast) | `#F26B66` (kit value) |

The page follows the system colour scheme. There is no toggle.

## Look

- Rubik only. Headings 900, tight tracking. Every control inherits the font.
- Buttons: the three family looks. Filled brown primary (52px), outlined secondary, red-outlined danger; 3px ink border, 4px corner, weight 700, sentence case. Small controls (Remove, Up, Down, Fewer, More, Menu, the six faces) are secondary buttons at 44px. A chosen face takes the primary fill, as the hub's pressed filters do. The six faces are drawn dice to tap; the chosen one lifts, with an accent bar under it, and each keeps its word for screen readers.
- The raise button names the bid it places ("Bid 4 fives"). When the pick is not a legal raise it stays in place, marked `aria-disabled`, and a polite live line under it says "Go higher than the current bid."
- "I'm playing too" is a toggle button with `aria-pressed` and a fixed label; an ink-filled box beside the label shows it is on.
- One accent surface per screen: the kit's `.f-hero` card (brown, 3px ink outline, `5px 5px 0` ink shadow, white text). Home, winner, cup and 404 pages use it for the title; the play screen uses it for the line of play (an `h1`) and the current bid.
- No kicker labels above headings, and no footer. Home and game over each have one "All games" link to the Game Night hub.
- Other surfaces (`.sheet`, `.qr`, dice) use the same outline and a hard shadow. No blur, no gradients anywhere.
- Focus ring: 3px ink, offset 3px. Taps 44px minimum.
- Focus after each render: back on the control with the same `data-act` (and `data-face`, `data-index`, `data-delta` or `data-id`) while the same screen, step and beat are showing; otherwise on the screen's `h1` (`tabindex="-1"`, no ring). Add and Enter in the name field return focus to the name field. A moved seat keeps focus as it moves.
- Motion (`arrive` in `js/dice.js`): when a screen arrives, dice drop in one after another, the big cup shakes once, and the counts land last. Transform and opacity only, 400ms at most each, off under `prefers-reduced-motion` and when Animations is off in a room. Nothing loops.

## Every screen

Each page follows the shared design standard (`docs/design-standard.md`): a lead pane (`.f-pane--lead`) and a side pane (`.f-pane--side`) inside `.f-wrap`, with `.f-wrap--play` on the play screen.

- Phones (from 360px): the panes stack, lead first, in a 40rem column. The actions sit in a `.dock` that sticks to the bottom of the screen.
- From 60rem wide, and on a phone held sideways (landscape, at least 40rem wide, at most 36rem tall): the panes sit side by side in a 76rem frame, 5fr lead to 6fr side; the play screen is 6fr to 5fr and stretches to the full height. The lead pane is sticky (static on the play screen). The dock is static and a spacer pushes the actions to the bottom of the side pane.
- From 60rem, the home, game over and cup heroes fill the screen height with the title at the bottom, and the wordmark is `clamp(4rem,1rem + 4.5vw,6rem)`, never above 6rem.
- Every screen but a player's own cup has the standard top bar (`.f-header--std`): All games, the title and Help, with a 3px ink rule under it. Help opens How to play in the page; `/help` is the same page without JavaScript, and the 404 page uses the kit's error card. On the play screen the round number and the Menu button sit in a row above the hero.

| Screen | Lead | Side |
| --- | --- | --- |
| Home | Hero: wordmark and lede | Rules, New game, All games |
| Setup steps | Progress line, heading, lede | The step's fields or list, the live problem line, Back and Next |
| Play | The table (`.felt`): a cup for each player with the number of dice under it, the line of play (`h1`), the bid as a number and a die, then your own dice, or the big cup while the phone is passed. After a call: the bid beside the count, and every cup lifted with the counted dice bright | Bid controls (minus, number and die, plus; six dice), what you hold, actions. Someone else’s turn in a room has nothing to press, so the table fills the screen |
| Game over | The cups (tipped over for players who are out), the winner and their last dice | Play again, Change players |
| Cup page (`?cup=`) | Name and the player's dice on the table | Hide my dice |

## Exceptions

- The table, cups and dice keep the same colours in light and dark (`--felt`, `--cup`, `--die` and their shades); only the page around them changes.
- The QR code stays black on white so scanners can read it; it carries the ink outline and shadow.
- In dark mode the cream outline against the brown fill is about 2:1; the brown fill against the dark paper is above it, so the shape still reads.

## Offline

`public/sw.js` caches every served file except licence text, so the game plays with no signal. `VERSION` is a content hash stamped at deploy time by `scripts/stamp-assets.mjs` (the committed file keeps `'dev'`). `public/manifest.webmanifest` makes it installable.

## Tests

`test/design.test.js` computes contrast from the hex values in `styles.css` (4.5:1 text and primary button, 3:1 outlines, light and dark), checks Rubik glyph coverage, no other fonts, 4px radii, hard shadows, no gradients, button looks, focus, reduced motion, and the offline files.

## Rooms

- Play on everyone's phones is a secondary button on the home screen, under New game. It keeps the one primary button on that screen.
- Room screens use the shared look in `public/rooms/rooms.css` (from `packages/rooms`) inside this game's two panes: the code card with the QR on the lead pane, players and actions on the side pane. The make-or-join forms stack in one column in the side pane.
- The table on a phone in a room is the pass-the-phone play screen with this phone's own dice shown under "Your dice". Raise and Call liar appear only on the phone whose turn it is. After a call every phone shows every cup, and any seated player can press Next round.
- The phone settings in a room are animations, vibration and keep the screen on. There is no timer, so there is no sound setting.

## The table look

Bluff Dice wears the games' table look (`public/table.css`, the kit's copy) in its own colour, an oxblood red: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

## Title face (2026-12-25)

Titles use Rye, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
