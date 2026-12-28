# Phone Help design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

For someone worried, with an unfamiliar phone. One thing per screen, one big button, no account, no jargon, never talking down.

## Colours

| Use | Light | Dark |
|---|---|---|
| Page | `#94d5fb`, ink `#10161c` | `#10161c`, ink `#eef6fc` |
| Header and footer | `#10161c` with white text | same |
| Pen and buttons | `#10161c` | `#8fd2fb` |
| Red | `#d8261c` | `#ff5a48` |

Yellow (`#ffd21f`) fills the second object in a pair, which is the trouble itself. Red means three things only: touch here, a cross, and a scam.

## Fonts

- Atkinson Hyperlegible Next for Latin letters. Noto Sans for other scripts, and for Vietnamese, Hausa and Azerbaijani.
- Chinese, Japanese and Korean use the phone's own letters, because their fonts weigh megabytes.
- Scripts other than Latin get taller lines. Arabic turns the page around. Urdu uses the upright Arabic letters, since the slanted style is several times heavier.

## Art

- Near-black pen drawings filled white, straight on the blue. In dark, the pen is the blue.
- One brush, wider on the way down than across, never quite steady. The small signs on the drawn phone's screen are plain, as a phone's are.
- One big object per problem, found without reading. In a grid each starts at the edge of its name, stands on one line and is as tall as the next. An arrow at the end of the row says that it can be tapped. Hands have different skin tones across the fixes.

Shortcuts are the same phone and the same hands, each drawn whole so it is clear where on the phone to press. A side button turns red with an arrow beside it; dots count the presses and a line shows how long to hold. In the list they play one after another while they are on the screen, never all at once. Reading from the right, the phone stands on the right and a left hand reaches in.

## What to avoid

- Tiles, cards or circles behind the drawings.
- Praise, slogans, or calling anything easy.
- Manuals' yellow and line drawings; this site stays blue.
- More than one thing to do on a screen.

## Other choices made on purpose

- Words: say the thing. Comfort only where someone is being threatened. "If it still talks, tap once", not "Still talking? Tap once". Never call it easy.
- Language and country (`place()` in app.js): one globe in the site's own pen line, the country's name under it, then only the languages spoken there, with every other one behind "All languages". The globe is an extra: the button under it opens all countries A to Z with a search, and that is the way for keyboards and screen readers. The country is guessed from the clock setting (`countries.js`), so nothing is asked, sent or kept; a choice made by hand wins.
- Emergency numbers are shown only when independent lists agree. Where they do not, the page says so.
- Where the help stops: the front page and the scam, email and country pages say that bank and government help covers India and the UAE only. Answers for one country carry its name.
- What else a country page says (scam reports, phone companies, AI apps) comes from `local.js`. A gap is said out loud, never filled by a guess.
- In the dark, a lesson's picture stands on its own blue (`#0f3a5c`), so a hand comes in from an edge that can be seen.
- Letter sizes are in rem, so they grow with the size chosen in the browser; px only caps a heading.
- The front page asks one question, shows the most asked problems, then the subjects as a plain list, so the two parts don't look alike. On a phone the picture at the top is short, with the whole hand in view, so that the questions come soon.
- The picture leads. The sentence under it says the same thing, and can be read aloud.
- The moving picture plays twice, then rests on the frame that shows the tap. Reduced motion shows that frame only. Pause and replay sit on the picture.
- The film button, the read-aloud button and the Back and Next buttons keep their places on every step.
- On Arabic pages the drawn phone turns too, but only when we have the maker's Arabic words for that fix.
- The page draws first and fetches the search after. While someone types, the question moves to the top, so that the first answer shows above the phone's keyboard.
- Buttons and the search box have the family's one corner (`--r-button`).
