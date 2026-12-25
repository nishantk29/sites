# Two Truths design

Same look as the Game Night hub: warm paper, ink type, 3px ink outlines, 4px corners, hard offset shadows, Rubik for everything. The game keeps its own green as its identity. Uses the family kit (`packages/game-kit`); do not edit `public/family.css` or `public/fonts/rubik-var.woff2` here, run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#8A9A2A` (the game's green: the one primary button, the hero/prompt surface, a picked name; never text) |
| `--f-on-accent` | light `#1B1A17`; dark `#171613` (text on the green) |
| `--f-display-font` | `"Rubik"` |
| `--f-bg` / `--f-ink` | light `#F4EFE6` / `#1B1A17`; dark `#171613` / `#F1EBDF`; follows the system colour scheme, no toggle |
| `--f-line` | the ink (the family outlined button uses it) |
| `--muted`, `--paper-2`, `--wash` | secondary text, a selected-row ground, a hover wash; both schemes in `public/styles.css` |
| `--f-danger` | light `#A8221A`; dark `#F26B66` |

`test/design.test.js` computes the contrast from the CSS: text at least 4.5:1 and outlines at least 3:1 in light and dark.

## Buttons and controls

- Three looks only: filled primary (accent, ink outline), outlined secondary, red-outlined danger (Remove, End game). 3px border, 4px corners, weight 700, sentence case, no pills.
- One primary per screen, in the bottom bar within thumb reach on a phone (at the end of the side pane on a laptop); 52px high. Everything else is at least 44px.
- Choices (radio options and name chips) are labels with a hidden native input. A picked name takes the primary look (accent fill with a tick), like the hub's pressed filter, not a fourth button style.
- Focus is a 3px ink outline offset 3px.
- No exclamation marks. No emoji; the home mark is a flat inline SVG (two solid bars, one outlined bar for the lie).

## Page shell

- Every page and screen wears the standard top bar (`public/js/header.js`, `help.html`, `404.html`): All games on the left, the name in the middle, Help on the right. In the game, Help opens How to play in place and its Back returns to the same screen, so a game in progress isn't lost; `/help` is the same text as its own page.
- Every screen is the kit's two panes (`.f-wrap`, `.f-pane--lead`, `.f-pane--side`): the title, hero or prompt leads; the form, list and buttons follow. They stack on a phone and sit side by side from 60rem wide and on a phone held sideways, as on Last Letter. There the bottom bar is no longer sticky, so it never covers the choices above it.
- In a game the play bar under the top bar holds the round and End game (one phone) or the room Menu (everyone's phones). It spans both panes.
- The 404 is the kit's template.

## Surfaces and type

- Surfaces: 3px ink border, 4px radius, hard `5px 5px 0` ink shadow, no blur, no gradients.
- Rubik only: 900 tight headings, 700 labels. Every control inherits the font.
- Spacing, type scale and motion tokens come from `family.css`.

## The one standout moment

The prompt card is the hero surface on the play screens and the only animated thing. It slides up and in once per round (280ms, the kit ease, transform and opacity only). Skipping a prompt swaps the text with no animation. Under `prefers-reduced-motion` it appears instantly and buttons do not ease. The timer fill shrinks in place with no animation of its own. No ambient background.

## Exceptions

None.

## Rooms

Play on everyone’s phones uses the shared room screens from `packages/rooms` (make or join a room, the lobby with its code card, the room bar, Take over as Host, phone settings). Do not edit `public/rooms` or `src/rooms` here; edit the package and run `npm run sync-kit`.

- The make, join and lobby screens use the same two panes: the hero or the room code leads, the forms or the players follow.
- Each game screen has the same shape as on one phone: the play bar, the title, the prompt card or the statements, then the room bar, choices and bottom bar with at most one primary. The play bar's Menu opens the steps, the players, Leave game, End this game (Host) and this phone's settings, with Back to the game as its one primary.
- The storyteller's screen holds three optional statement fields and the lie picker; Start the timer stays disabled until a lie is marked. The vote uses the same radio choices as the setup screen.
- Phone settings are animations, vibration, sound and keep the screen on. The storyteller's phone buzzes when their turn starts, and every phone buzzes and beeps once when the time is up.

## The table look

Two Truths wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a pine green: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.


## One card through the round

The olive card holds the prompt, then the clock with the prompt above it, then the prompt again while people vote (left out on a short phone), so what the round is about never leaves the screen. The front page's three cubes stand in its corner (`public/js/art.js`). On an upright phone it runs edge to edge. The final standings open on the winners' blocks, with the full list beside or below.

## Title face (2026-12-25)

Titles use Gochi Hand, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
