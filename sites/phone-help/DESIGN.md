# Phone Help design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

For someone worried, with an unfamiliar phone. One step open at a time, one big button, no account, no jargon, never talking down.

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
- Language and country (`place()` in app.js): one globe in the site's own pen line, the country's name under it, then only the languages spoken there, with every other one behind "All languages". A finger going up, down or on a slant scrolls the page, also when it starts on the globe; nothing on the globe can hold a touch (no `preventDefault`, passive listeners only), so the browser always scrolls. The globe turns when the finger goes clearly sideways. The lists of countries and languages hang from the top of the screen on a phone, because an iPhone's keyboard lies over the page; the main search goes to the top as the keyboard opens. `test/e2e/touch.e2e.mjs` tries all of it. The globe is an extra: the button under it opens all countries A to Z with a search, and that is the way for keyboards and screen readers. The country is guessed from the clock setting (`countries.js`), so nothing is asked, sent or kept; a choice made by hand wins.
- Emergency numbers are shown only when independent lists agree. Where they do not, the page says so.
- Only what fits is shown. An answer, a step or a note that holds in one country is marked with it (`only`, or `{ in, ae, none }` in fixes.js and more.js) and appears nowhere else: not in lists, counts, search or tips. `none` is what every other country reads. Until the country is known, only what holds everywhere is shown. Someone who asks for an answer of another country is told which one it is for and can change the country there. A test opens every answer as India, the UAE, France and nowhere.
- What else a country page says (scam reports, phone companies, AI apps) comes from `local.js`. A gap is said out loud, never filled by a guess.
- In the dark, a lesson's picture stands on its own blue (`#0f3a5c`), so a hand comes in from an edge that can be seen.
- Letter sizes are in rem, so they grow with the size chosen in the browser; px only caps a heading.
- The front page is the question, the search and then the problems, one row each on white: a small drawing, the name, an arrow. Six of the most asked show first. The drawing at the top is for wide screens only. Which company runs the search, and what is kept, is on the privacy page.
- An answer is one page with its steps numbered down a line. The open step has its moving picture under its words; steps done are filled in. A warning carries a "!" in the same line and no number, because it is not a step. With room, the picture stands beside the steps.
- Back is there on every step, the first included, and does what the phone's own Back does.
- The kind of phone is guessed. A small link ("Not an iPhone?") changes it; three big buttons ask only when it can't be guessed.
- Steps read as one piece from first to last: whole sentences in normal weight, with only the thing to tap in bold. Lines fill the width. No balanced lines, and only a number with what it counts, or the last two words, held together.
- Apps on the drawn phone have the colour, shape and name they really have (`apps.js`), drawn by hand and only to point at the app a step names. An outline follows the maker: a rounded square on iPhone, rounder on Samsung, a circle on Pixel. Rows in Settings carry the colours of the iPhone's own Settings (iOS 26), and a switch that is on is green there. The colours of Samsung's and Google's own rows are not confirmed, so those phones share the same set. An app with no true picture yet keeps a plain tile (DigiLocker, Safety, Samsung Browser). The phone's screens look like the maker's: a share sheet is a share sheet.
- The moving picture plays twice, then rests on the frame that shows the tap. Reduced motion shows that frame only. Pause and replay sit on the picture.
- The film button keeps its place on every step. Back and Next stand under the open step, in the page: nothing is held to the bottom of the screen, because such a bar floated over the steps in Safari on an iPhone (Dec 28, 2026). The read-aloud button follows the last word of the open step.
- On Arabic pages the drawn phone turns too, but only when we have the maker's Arabic words for that fix.
- The page draws first and fetches the search after. While someone types, the question moves to the top, so that the first answer shows above the phone's keyboard.
- Buttons and the search box have the family's one corner (`--r-button`).
- The pause button never lies on a picture. It has a strip of its own beside the drawn phone (`LANE` in `js/player.js`), and the phone moves over; in simple mode, where the button has words, the strip is under the picture. A picture whose top corner is taken says `below: true`. `scripts/first-screen.e2e.mjs` opens every step of every answer to hold this.
- Simple mode (owner, 2026-12-30) is off until someone turns it on, and one tap either way: a switch at the top of the front page and a row in Settings. It makes everything bigger, writes words beside the picture buttons, rests the pictures until asked, and holds the subjects behind "Show more". Remembered on the device (`localStorage.simple`).
- The microphone never asks anything. If the phone cannot listen, the backup gets ready by itself with one line, a bar and Stop. Its words lie over the list below, so that nothing on the page moves. Smooth comes before the feature: a phone that cannot run it well is asked to type (owner, 2026-12-30).
