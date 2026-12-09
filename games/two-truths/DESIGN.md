# Two Truths design

Same look as the Game Night hub: warm paper, ink type, 3px ink outlines, 4px corners, hard offset shadows, Geist for everything. The game keeps its own green as its identity. Uses the family kit (`packages/game-kit`); do not edit `public/family.css` or `public/fonts/geist-var.woff2` here, run `npm run sync-kit` from the repo root.

## What this game sets

| Variable | Value |
| --- | --- |
| `--f-accent` | `#9BD67A` (the game's green: the one primary button, the hero/prompt surface, a picked name; never text) |
| `--f-on-accent` | light `#1B1A17`; dark `#171613` (text on the green) |
| `--f-display-font` | `"Geist"` |
| `--f-bg` / `--f-ink` | light `#F4EFE6` / `#1B1A17`; dark `#171613` / `#F1EBDF`; follows the system colour scheme, no toggle |
| `--f-line` | the ink (the family outlined button uses it) |
| `--muted`, `--paper-2`, `--wash` | secondary text, a selected-row ground, a hover wash; both schemes in `public/styles.css` |
| `--f-danger` | light `#A8221A`; dark `#F26B66` |

`test/design.test.js` computes the contrast from the CSS: text at least 4.5:1 and outlines at least 3:1 in light and dark.

## Buttons and controls

- Three looks only: filled primary (accent, ink outline), outlined secondary, red-outlined danger (Remove, End game). 3px border, 4px corners, weight 700, sentence case, no pills.
- One primary per screen, always in the bottom bar within thumb reach; 52px high. Everything else is at least 44px.
- Choices (radio options and name chips) are labels with a hidden native input. A picked name takes the primary look (accent fill with a tick), like the hub's pressed filter, not a fourth button style.
- Focus is a 3px ink outline offset 3px.
- No exclamation marks. No emoji; the home mark is a flat inline SVG (two solid bars, one outlined bar for the lie).

## Surfaces and type

- Surfaces: 3px ink border, 4px radius, hard `5px 5px 0` ink shadow, no blur, no gradients.
- Geist only: 900 tight headings, 700 labels. Every control inherits the font.
- Spacing, type scale and motion tokens come from `family.css`.

## The one standout moment

The prompt card is the hero surface on the play screens and the only animated thing. It slides up and in once per round (280ms, the kit ease, transform and opacity only). Skipping a prompt swaps the text with no animation. Under `prefers-reduced-motion` it appears instantly and buttons do not ease. The timer fill shrinks in place with no animation of its own. No ambient background.

## Exceptions

None.

## Rooms

Play on everyone’s phones uses the shared room screens from `packages/rooms` (make or join a room, the lobby with its code card, the room bar, Take over as Host, phone settings). Do not edit `public/rooms` or `src/rooms` here; edit the package and run `npm run sync-kit`.

- The make, join and lobby screens use a wider column (`.wrap.room-wide`, 64rem), so the lobby goes to two columns on a laptop. The game screens keep the 40rem column of the single-phone game.
- Each game screen has the same shape as on one phone: the round header, the title, the prompt card or the statements, and the sticky bottom bar with at most one primary. The header's Menu opens the steps, the players, Leave the room, End this game (Host) and this phone's settings, with Back to the game as its one primary.
- The storyteller's screen holds three optional statement fields and the lie picker; Start the timer stays disabled until a lie is marked. The vote uses the same radio choices as the setup screen.
- Phone settings are animations, vibration, sound and keep the screen on. The storyteller's phone buzzes when their turn starts, and every phone buzzes and beeps once when the time is up.
