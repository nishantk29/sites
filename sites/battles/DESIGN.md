# Battles design

The owner's words: bring history to life, make it fun to learn from, make it beautiful, and let the art be the focus of the design. Each battle is drawn in the art of its own place and time. Sophisticated, not whimsical. These are the choices made on purpose; read them before changing the look.

## Redesign (2026-12-22, being tried on Red Cliffs first)

The rules below this section describe the older pages, which the other nine battles still use. The new direction:

- No paper look. A battle fills the screen at its own hour and light. The words never lie on the moving picture: they sit on a solid panel of their own (Nishant, 2026-12-23), under the picture on a phone like a caption bar, beside it on a laptop.
- Armies and fleets move as living formations: they follow one another, turn, scatter, burn and sink. The camera moves with the action. All of it stops under reduced motion.
- Teach the strategy over the scene in short lines: what each side wanted, why it worked, and one sentence to take away. Any "what if" is marked as a teaching aid, not history.
- One filled button. The other ways to move are underlined words.

## The picture leads

- The picture and the words each have their own space. A phone (under 900px wide, or a tall screen): the title band, then the picture, then the panel (the telling, then the slider and the small row of pace and zoom). The picture is pinned to the top of the screen and Back, Play and Next are a bar pinned to the foot of it, so the words scroll between the two and, on a 844px-tall phone, the picture, the whole of a step's words and Play are in view at once, with the slider and the pace row one short scroll away. A laptop (900px wide and 560px tall) or a phone on its side (600px wide, under 560px tall): the picture fills the left, pinned and as tall as the screen, and the title, the telling and the buttons stack in one column on the right (`--panel`, 22 to 30em); on a short screen the page scrolls under the pinned picture, so nothing is clipped in a little box of its own. The clock (Austerlitz, Gettysburg, Midway) and the date (Malta) sit in the title band, never on the picture: at the right end of the name's line, or, when the two do not fit side by side, on a line of its own lined up with the name on the left. Nothing is a see-through plate and nothing darkens the picture to make words readable.
- Everything around the picture is quiet: paper ground, ink text, hairline rules, no cards, no gradients, no shadows on the page. The page's own colours are the shared tokens (`var(--ink)`, `var(--bg)`, `var(--accent)`); only the picture and the panel carry the battle's palette.
- One standout moment per page: the battle itself. The home page's is the same mosaic, live, swaying slowly and leaning a little towards the pointer. It is scenery, not feedback, and it is a still picture under reduced motion.
- One primary button per page: "Play the battle" on a battle, "Watch Cannae, 216 BC" on the home page.

## Each battle has its own art, drawn by code

- The art belongs to the battle's place and period, and the page says so plainly when the style is later than the battle (Cannae's "About the art").
- Nothing is a photograph or a borrowed image. The art file lays every stone, stroke or figure itself, so the picture can be played, turned and zoomed.
- Cannae is a floor mosaic. The field is laid from bevelled stone tiles with grout between them, lit by a low sun that casts shadows and warms towards dusk as the battle ends. Figures are a handful of stones each. Finer work, as on a real floor, is laid in half-size stones: the Latin names (ROMA, HANNIBAL, AVFIDVS, CANNAE) and the olive trees. The border is a Greek key in black, white and red. Rome is brick red, Carthage deep teal.
- The fallen stay on the field as scattered stones. No blood and no gore.

## Type

- One reading face for every page: Alegreya (400, 400 italic, 600). Body is 17px at 1.55, lines under 68 characters.
- One headline face per battle, chosen to match its art, set through `--battle-font` in that battle's stylesheet. Cannae uses Cinzel, drawn from Roman inscriptions; it is also the lettering laid into the mosaic. The site's own title face is Grenze, on the home, help and missing-page screens.
- Buttons and the footer's small print use the reading face; the name in the top bar uses the page's headline face.
- Sizes come from the shared scale (15, 17, 20, 22, 28, 40, 64). Sentence case everywhere; Cinzel's capitals are the face's own small capitals, not typed capitals.
- Font files ship with the site, with their licences, and are credited in `app.json`.

## Controls

- Pace: the page starts on "Read along". When the battle moves on by itself to the next step, the picture holds still for as long as the words take to read (4 to 12 seconds), a thin gold line runs down the time left, and the play button says "Keep going". Pressing it, or Next, Back, the slider or another pace, ends the hold. "Normal", "Half" and "Twice" never hold.
- Buttons and the slider are 52px tall. Play is the only filled button. "Names" and "Follow the action" show their state by turning ink; that is the pressed look, not a second primary.
- The picture answers to drag (turn and tip), pinch or Ctrl and wheel (zoom), arrow keys, plus and minus, and space. It never traps the page: a plain wheel scrolls, and on a phone a swipe up or down the picture scrolls the page while a swipe across turns it.
- Name tags are small paper labels with a side-coloured edge. Each chapter shows only the units it is about. A phone starts with the names off (they would lie over the action); the Names box turns them on.

## Home page

- Each battle's screen leads with a picture made in one craft of its own place, or of the people who fought there, and no two share a material. It shows the battle's one deciding move, plays once, then rests. The words sit under it on a laptop (name on the left, the move on the right) and on a phone; beside it on a phone held sideways. The craft is named in one short line.
- The ten battles are shown again below, twice: as dots on a world map and as a list in order of date. The filters (by age, by place) narrow both, and the map glides to the chosen place.
- The map is drawn with the Americas on the right, cut in the Atlantic at 30 degrees west, so the Pacific is one piece and Midway sits in the middle of its ocean.
- A battle that is not ready is listed with its date and place and the word "Planned". It has no link, so nothing leads to an empty page.

## Light, dark and motion

- Light and dark follow the device, with the shared switch in the top bar. The picture keeps its own colours in both; the panel beside it is the same in both.
- Text contrast is 4.5:1 or better. Tags use fixed paper and ink colours so they stay readable over any part of the picture; the panel's words are light on the battle's deep colour.
- Under reduced motion the camera does not drift, the home pictures are stills, and the map jumps instead of gliding. The battle still plays when the visitor presses Play, because that is the content they asked for.
- If the browser cannot draw the picture, the page says so and the chapters still read as text.

## Words

`docs/voice.md` applies: plain words, short sentences, sentence case, no em dashes, numbers with their source. Where the ancient sources disagree the page gives both and says who says what.
- The reading section (Nishant, 2026-12-23, Agincourt first, then all ten pages): short labelled parts (`.points`, the label on its own line) instead of long blocks; where historians' figures differ, a `.compare--cards` table (a name, the two sides' figures side by side, then how the figure is reached) and a picker whose cards keep the historian, the side and the number apart; a table that holds sentences stacks one block per row on a phone (`.compare--stack`, cells carry `data-label`, ARIA roles keep the table semantics); the table of the dead gives each cell the same kind of figure; sources are a name and, under it, what it is, in groups; labels are "More about this step" (under the picture) and "After the battle". Layout only: no figure, claim or source changes with it. `test/layout.test.mjs` checks all ten pages.
