# Table Tools design

The Game Night table look (`packages/game-kit/table.css`, `docs/redesign-direction.md`). Its own colour is coral `#F0654A` on a pale or deep ground.

- Each seat has one flat colour, used by all three tools.
- Scores are full-width bands of those colours with totals at 64px. The timer's whole panel is the button, in the colour of whoever's turn it is.
- The timer digits are SVG text so they grow with the panel and read from across a table.
- The home picture is drawn by `tools/art.mjs`; logo and picture are ours.
