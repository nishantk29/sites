# Battles design

The owner's words: bring history to life, make it fun to learn from, make it beautiful, and let the art be the focus of the design. Each battle is drawn in the art of its own place and time. Sophisticated, not whimsical. These are the choices made on purpose; read them before changing the look.

## Redesign (2026-12-22, being tried on Red Cliffs first)

The rules below this section describe the older pages, which the other nine battles still use. The new direction:

- No paper look. A battle fills the screen at its own hour and light; the words lie on the picture, with no plates or panels.
- Armies and fleets move as living formations: they follow one another, turn, scatter, burn and sink. The camera moves with the action. All of it stops under reduced motion.
- Teach the strategy over the scene in short lines: what each side wanted, why it worked, and one sentence to take away. Any "what if" is marked as a teaching aid, not history.
- One filled button. The other ways to move are underlined words.

## The picture leads

- The picture fills the first screen, edge to edge. From 900px wide the title and the telling sit over its left side on two plates, and the picture slides right from under them (`--picture-shift` on the stage, read by the player). On a phone the title sits above the picture and the buttons, slider and telling below it, all on the first screen. On a phone held sideways the picture takes the left of the screen at full height and stays put, and the title, buttons and telling sit in a column beside it.
- Everything around the picture is quiet: paper ground, ink text, hairline rules, no cards, no gradients, no shadows on the page. The page's own colours are the shared tokens (`var(--ink)`, `var(--bg)`, `var(--accent)`); only the picture and its plates carry the battle's palette.
- One standout moment per page: the battle itself. The home page's is the same mosaic, live, swaying slowly and leaning a little towards the pointer. It is scenery, not feedback, and it is a still picture under reduced motion.
- One primary button per page: "Play the battle" on a battle, "Watch Cannae, 216 BC" on the home page.

## Each battle has its own art, drawn by code

- The art belongs to the battle's place and period, and the page says so plainly when the style is later than the battle (Cannae's "About the art").
- Nothing is a photograph or a borrowed image. The art file lays every stone, stroke or figure itself, so the picture can be played, turned and zoomed.
- Cannae is a floor mosaic. The field is laid from bevelled stone tiles with grout between them, lit by a low sun that casts shadows and warms towards dusk as the battle ends. Figures are a handful of stones each. Finer work, as on a real floor, is laid in half-size stones: the Latin names (ROMA, HANNIBAL, AVFIDVS, CANNAE) and the olive trees. The border is a Greek key in black, white and red. Rome is brick red, Carthage deep teal.
- The fallen stay on the field as scattered stones. No blood and no gore.

## Type

- One reading face for every page: Literata (400, 400 italic, 600). Body is 17px at 1.55, lines under 68 characters.
- One headline face per battle, chosen to match its art, set through `--battle-font` in that battle's stylesheet. Cannae uses Cinzel, drawn from Roman inscriptions; it is also the lettering laid into the mosaic. The home page's headline is Literata.
- Buttons, the top bar and the footer keep the design system's face.
- Sizes come from the shared scale (15, 17, 20, 22, 28, 40, 64). Sentence case everywhere; Cinzel's capitals are the face's own small capitals, not typed capitals.
- Font files ship with the site, with their licences, and are credited in `app.json`.

## Controls

- Buttons and the slider are 52px tall. Play is the only filled button. "Names" and "Follow the action" show their state by turning ink; that is the pressed look, not a second primary.
- The picture answers to drag (turn and tip), pinch or Ctrl and wheel (zoom), arrow keys, plus and minus, and space. It never traps the page: a plain wheel scrolls, and on a phone a swipe up or down the picture scrolls the page while a swipe across turns it.
- Name tags are small paper labels with a side-coloured edge. Each chapter shows only the units it is about, and tags slide out from under the plates.

## Home page

- The ten battles are shown twice: as dots on a world map and as a list in order of date. The filters (by age, by place) narrow both, and the map glides to the chosen place.
- The map is drawn with the Americas on the right, cut in the Atlantic at 30 degrees west, so the Pacific is one piece and Midway sits in the middle of its ocean.
- A battle that is not ready is listed with its date and place and the word "Planned". It has no link, so nothing leads to an empty page.

## Light, dark and motion

- Light and dark follow the device, with the shared switch in the top bar. The picture keeps its own colours in both; the plates over it are the same in both.
- Text contrast is 4.5:1 or better. Tags and plates use fixed paper and ink colours so they stay readable over any part of the picture.
- Under reduced motion the camera does not drift, the home picture is a still, and the map jumps instead of gliding. The battle still plays when the visitor presses Play, because that is the content they asked for.
- If the browser cannot draw the picture, the page says so and the chapters still read as text.

## Words

`docs/voice.md` applies: plain words, short sentences, sentence case, no em dashes, numbers with their source. Where the ancient sources disagree the page gives both and says who says what.
