# Over the Line design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

The whole page is the pitch, and the goal line decides. A ball short of the line is no, on it is it depends, over it is yes, and it always agrees with the word.

## Colours

| Use | Light (mown grass) | Dark (floodlights) |
|---|---|---|
| Grass | `#186a3b` | `#0d3f24` |
| Header and footer | `#0d4427` | `#06240f` |
| Ball and button | `#ff9a3c` | `#ff9233` |
| Help and method pages | `#eef5ef`, ink `#0c2c1a` | `#04180d`, ink `#eef6f0` |

Green, white and one orange winter ball. Orange marks the thing the claim is about and nothing else.

## Fonts

Russo One, heavy and broad like a shirt number, for headings and verdicts. Sofia Sans for reading and the header name.

## Art

- The opening goal line is drawn live (`public/js/scene.js`) and fades into the paint that runs down the page to the corner.
- Grass and paint are repeating pictures (`scripts/turf.mjs`, `public/turf/`).
- Charts are chalk drawn straight on the grass.

## What to avoid

- Cards, stat tiles, pills and gauges.
- Club crests.
- Verdicts in red and green.
- Words crossing the goal line; only balls cross it.

## Other choices made on purpose

- **Claims cross the line**: each claim on the front page is a stripe of grass with its own ball. Press it and the ball rolls: short of the line is no, on it is it depends, over it is yes. The short answer appears under the claim, with a link to the numbers (`public/js/rows.js`).
- **One standout moment**: the goal-line camera. Ball short of the line is no, on it is it depends, over it is yes. The ball's place comes from the answer, and always agrees with the word.
- **Readers choose**: how well they know football and how much they want. New to it adds how to read each chart and drawn football words.
- **Time in a match** is always six quarter hours, never minute by minute.
- **Hidden**: ask about the Invincibles, or type COYG.
- **The page explains itself in order**: how to read the ball (three balls where a yes, an it depends and a no lie, each with a real example), what the answers are based on, then the claims. A solid dark board across the pitch opens each part and says in one sentence what is in it.
- **No answer, so the examples come first** (2026-12-30): when a claim can’t be checked, "Try one of these" and its tip come straight under the words. On a phone the camera is put away, so the examples are on the first screen.
- **One lawn**: the grass is laid once under all of a page's sections, never per section, so no patch starts again part way down. The camera's painted line narrows at the same angle as the strip below it and has the same short dark blades showing through.
- **One idea in each chart**, with the finding as its title and the labels on the drawing. Normal shows two charts, Everything shows them all.
- **The matches page**: one mown stripe for each match, the score between the two names. Predictions are a bar in three parts, home, draw, away, with the likeliest in orange. A chance that moved is an empty ring where it was and an orange ball where it is now.
- **The simulations page**: one stripe of grass for each club; each season a club wins rolls its ball further, leaving a chalk line. It starts slowly enough to follow, then speeds up. Under reduced motion it goes straight to the result.
- **Nothing jumps**: on the matches and simulations pages the parts under the title wait for the numbers, and a shared answer opens on the answer, never on the front page first.
