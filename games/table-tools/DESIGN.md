# Table Tools design

The Game Night table look (`packages/game-kit/table.css`, `docs/redesign-direction.md`). Its own colour is coral `#F0654A` on a pale or deep ground.

- Each seat has one flat colour, used by all three tools.
- Scores are full-width bands of those colours with totals at 64px. The timer's whole panel is the button, in the colour of whoever's turn it is.
- The timer digits are SVG text so they grow with the panel and read from across a table.
- The timer's colour drains down the panel with the time left (a transform, set by the clock's own tick), so the far side of the table sees it without reading. A tap washes the next player's colour in over 220ms.
- Who starts shows every player's colour: rings on the finger pad (one per finger expected), dots beside Pick a name.
- On phones the clock and the pad run edge to edge and are sized so the main button under them is on the first screen. On a laptop the seats, clock and pad fill the height.
- A score runs to its new total over 300ms. That, the wash and the finger marks are the only motion, and all are off under reduced motion.
- Sheets have rounded corners and no frame. In long ones the finishing button (Done, Save the round) stays in view.
- The home picture is drawn by `tools/art.mjs`; logo and picture are ours.

## Title face (2026-12-25)

Titles use Sometype Mono, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
