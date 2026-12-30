# Table Questions design

Wears the Game Night hub look: warm paper, ink outlines, hard offset shadows, Rubik 900 headings. Uses the family kit (`packages/game-kit`). Do not edit `public/family.css` or the Rubik copy here; run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Light | Dark |
| --- | --- | --- |
| `--f-accent` | `#A77BF0` (lavender, the game's identity) | same |
| `--f-on-accent` | `#1B1A17` (5.6:1 on the lavender) | same |
| `--f-display-font` | `"Rubik"` | same |
| `--f-bg` | `#F4EFE6` | `#171613` |
| `--f-ink` | `#1B1A17` | `#F1EBDF` |

Hub extras, also set on `:root`: `--f-line` (the ink), `--muted` (`#4D4A42` / `#B9B2A4`), `--paper-2` (`#EAE4D7` / `#24221D`), `--wash`, and `--f-danger` (`#B3261E` light, `#F26B66` dark, both above 4.5:1). Dark follows the system; there is no toggle.

## Rules

- The accent fills exactly two things per screen: the one primary button and one hero surface (the header card on the start screen, the question card on the play screen), each with a 3px ink outline.
- Buttons are the kit's three looks: filled primary, outlined secondary, red-outlined danger (Remove in Saved questions). 3px ink border, 4px corners, weight 700, no pills.
- Cards (hero, question, saved items) are 3px ink border, 4px corners and a `5px 5px 0` ink shadow. No blur, no gradients.
- Labels are sentence case; no emoji. UI text is ASCII (a `/` separates crowd and level), so every glyph exists in Rubik.
- Taps are at least 44px (52px for primary and text fields). Focus ring is 3px ink offset 3px.
- Text contrast is at least 4.5:1 in light and dark; `test/design.test.js` computes it.

## The standout moment

The question card: lavender, ink outline, hard shadow, and the question in Rubik 900. The size comes from the card's own width (container query units), not the window: short questions (70 characters or fewer) up to 5rem, long ones up to 3.5rem, and on a short screen the height caps it too. The cap keeps the longest word in the bank on one line, so words wrap whole. When the card changes the question slides in 24px and fades over 160ms on `--f-ease`. Under `prefers-reduced-motion` it changes instantly. Nothing loops.

## Every screen

Each screen is a lead pane and a side pane, the same structure as Last Letter:

- Start: the lavender title card leads; the crowd, level, people and names form sits beside it.
- Play: the question card leads; Keep and Pick someone, then Pass and Next question at the bottom, then a quieter row with Change level, Saved (n) and New game.
- Change level, Saved questions and How to play: the heading and its note lead; the options, list or steps sit beside them.

On phones the panes stack. From 60rem wide, and on a phone held sideways, they sit side by side inside a 76rem frame, the header bar lines up with that frame, and the title card fills the height of the screen. The layout comes from the kit (`f-wrap`, `f-pane--lead`, `f-pane--side`, `f-wrap--play`), as in `docs/design-standard.md`.

## Page shell

- Every screen, the room pages included, starts with the standard top bar from `public/js/header.js`: All games, the name, Help. Help opens How to play in place, so a game in progress is not lost, and comes back to the screen it was opened from.
- `public/help.html` is the same How to play as a page, for anyone who opens /help directly. `public/404.html` is the kit template. Both take their tokens from `styles.css`.
- The play screen has a hidden heading for screen readers; Saved (n) sits in the quiet row beside Change level.

## Exceptions

- A chosen option (crowd, level, current level) takes the accent with an ink outline, the look every game shares. Solid ink is only for the main button.
- The lavender cards keep ink text in dark mode (the on-accent colour does not change), with the outline in the paper ink.

## Rooms

Play on everyone’s phones uses the shared room screens from `packages/rooms` (make or join a room, the lobby with its code card, the room bar, Take over as Host, phone settings). Do not edit `public/rooms` or `src/rooms` here; edit the package and run `npm run sync-kit`.

- The join page and the lobby keep this game's two panes: the lavender title card or the code card leads, the form or the players and settings sit beside it.
- The card page is the play screen again: the same lavender question card leads, Keep and Pick someone, then Pass and the one primary, Next question. The quiet row holds Change level (Host only), Saved (n) and Room; How to play is Help in the top bar. Room opens the players, Leave the room, End this game (Host) and this phone's settings in the side pane, with Back to questions as its one primary.
- A new card slides in the same way as on one phone; focus stays on the button just tapped, and the question's live region reads the new card.
- Phone settings here are animations, vibration and keep the screen on. There is no timer, so no sound.

## The table look

Table Questions wears the games' table look (`public/table.css`, the kit's copy) in its own colour, an iris violet: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.


## A colour and a picture for each level

The question card is the scene. Each level has one solid colour and one picture drawn in `public/js/art.js`: a mug on amber (Warm-up), a book on teal (Stories), a lamp on blue (Deeper), a duck in glasses on pink (Silly), the front page's cubes on violet (Mix). The question is in the same dark ink on all five, at 4.5:1 or better. On an upright phone the card runs edge to edge; the picture gives way to the question, and is left out on a phone held sideways. Rooms use the same card.

## Title face (2026-12-25)

Titles use Patrick Hand, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
