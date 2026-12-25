# Design

The whole page is the pitch, and the goal line decides. The line starts at the far post in the opening picture, comes towards the reader until it is as wide as a strip of paint, and carries on down the page at that width (`.paint`, placed by `--at` and `--paint`). It ends at the corner, where it meets the touchline. Day theme is mown grass, night theme is the same grass under floodlights.

- **Claims cross the line**: each claim on the front page is a stripe of grass with its own ball. Press it and the ball rolls: short of the line is no, on it is it depends, over it is yes. The short answer appears under the claim, with a link to the numbers (`public/js/rows.js`).
- **Words stay on the near side of the line.** Only balls cross it.
- **The grass and the paint** are repeating pictures (`public/turf/`), drawn by `scripts/turf.mjs`. The opening picture is drawn live by `public/js/scene.js` and fades into them.
- **Charts** are chalk drawn straight on the grass, with no boxes. The help, method and missing pages sit off the pitch, on a pale green ground by day and a near black one at night.
- **One standout moment**: the goal-line camera. Ball short of the line is no, on it is it depends, over it is yes. The ball's place comes from the answer, and always agrees with the word.
- **Glass**: the name and the menu are two small goals with a net set in the glass, over the pitch at the top and in the stand's shade below it. The page ends in the back of a net of glass cord, and scrolling puts the ball in it (`public/js/glass.js`). The rules are in `docs/design-standard.md`, "Glass".
- **Colour**: green, white, and one orange winter ball. Orange marks the thing the claim is about and nothing else.
- **Type**: Anybody at 80% width, heavy, like shirt lettering, for headings and verdicts. Hanken Grotesk for reading.
- **Readers choose**: how well they know football and how much they want. New to it adds how to read each chart and drawn football words.
- **Time in a match** is always six quarter hours, never minute by minute.
- **Avoid**: cards, stat tiles, pills, gauges, club crests, verdicts in red and green.
- **Hidden**: ask about the Invincibles, or type COYG.
