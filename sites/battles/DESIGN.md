# Battles design

Read this before changing how the site looks. If a change alters anything here, update this page in the same pull request.

## The idea

Bring history to life. Each battle is drawn in the art of its own place and time, and the art is the focus. Sophisticated, not whimsical.

## Colours

| Use | Light | Dark |
|---|---|---|
| Header and footer | `#07050a` with `#f6ead6` text | same |
| Reading pages | `#fff4f1`, ink `#1c0d0a` | `#07050a`, ink `#f4e7d2` |
| Filled button | `#c22f16` with `#fff6ea` text | same |
| Highlight | `#a3200d` | `#ffd27c` |

Each battle's picture and panel carry that battle's own colours, in light and dark alike.

## Fonts

- Alegreya for reading on every page.
- Grenze for the site's own titles.
- One headline face per battle, set through `--battle-font`: Cannae Cinzel, Red Cliffs ZCOOL XiaoWei, Agincourt Grenze Gotisch, Malta Della Respira, Panipat Aref Ruqaa, Austerlitz Prata, Ayacucho Ibarra Real Nova, Gettysburg Besley, Adwa Abyssinica SIL, Midway Zen Antique.
- Ma Shan Zheng for the Chinese characters on Red Cliffs.

## Art

- Drawn by code, never a photograph or a borrowed image, so it can be played, turned and zoomed.
- The reader stands among the people who fought, and the picture fills the screen at its own hour and light.
- It belongs to the battle's place and period (Cannae is a floor mosaic come to life). The page says so plainly when the style is later than the battle.
- The front page opens on a strip from each of the ten.

## What to avoid

- The paper look, cards, gradients and shadows round the picture.
- Words over the moving picture, or a see-through plate to make them readable.
- One style reused for two battles.
- Blood and gore.
- A second filled button on a page.

## Other choices made on purpose

### A battle told as a story

- The picture above, one line of the story in a solid band below, on one screen (beside each other on a phone on its side). The band does not change height from line to line unless a line needs it, so Next stays under the thumb. Next is the one filled button until the last line, where Dig deeper takes its place.
- A choice is a row with a small plan laid in the battle's own material and its words. All of them look alike: none is the filled button, because none is the right answer.
- Two kinds of picture alternate: among the men for what it was like, from above for the shape of the battle. The rules in NOTES.md, "A battle told as a story", say how it is written. The sections below on teaching, the panel and the controls are for the battles not yet told this way.

### Movement and teaching

- Armies and fleets move as living formations: they follow one another, turn, scatter, burn and sink. The camera moves with the action. All of it stops under reduced motion.
- Teach the strategy over the scene in short lines: what each side wanted, why it worked, and one sentence to take away. Any "what if" is marked as a teaching aid, not history.

### The picture and the words

- The picture and the words each have their own space. A phone (under 900px wide, or a tall screen): the title band, then the picture, then the panel (the telling, then the slider and the small row of pace and zoom). The picture is pinned to the top of the screen and Back, Play and Next are a bar pinned to the foot of it, so the words scroll between the two and, on a 844px-tall phone, the picture, the whole of a step's words and Play are in view at once, with the slider and the pace row one short scroll away. A laptop (900px wide and 560px tall) or a phone on its side (600px wide, under 560px tall): the picture fills the left, pinned and as tall as the screen, and the title, the telling and the buttons stack in one column on the right (`--panel`, 22 to 30em); on a short screen the page scrolls under the pinned picture, so nothing is clipped in a little box of its own. The clock (Austerlitz, Gettysburg, Midway) and the date (Malta) sit in the title band, never on the picture: at the right end of the name's line, or, when the two do not fit side by side, on a line of its own lined up with the name on the left. Nothing is a see-through plate and nothing darkens the picture to make words readable.
- Everything around the picture is quiet: ink text, hairline rules, no cards, no gradients, no shadows on the page. The page's own colours are the shared tokens (`var(--ink)`, `var(--bg)`, `var(--accent)`); only the picture and the panel carry the battle's palette.
- One standout moment per page: the battle itself.
- One primary button per page: "Play the battle" on a battle, "Watch Red Cliffs" (the battle it features) on the home page.

### Controls

- Pace: the page starts on "Read along". When the battle moves on by itself to the next step, the picture holds still for as long as the words take to read (4 to 12 seconds), a thin gold line runs down the time left, and the play button says "Keep going". Pressing it, or Next, Back, the slider or another pace, ends the hold. "Normal", "Half" and "Twice" never hold.
- Buttons and the slider are 52px tall. Play is the only filled button. "Names" and "Follow the action" show their state by turning ink; that is the pressed look, not a second primary.
- The picture answers to drag (turn and tip), pinch or Ctrl and wheel (zoom), arrow keys, plus and minus, and space. It never traps the page: a plain wheel scrolls, and on a phone a swipe up or down the picture scrolls the page while a swipe across turns it.
- Name tags are small paper labels with a side-coloured edge. Each chapter shows only the units it is about. A phone starts with the names off (they would lie over the action); the Names box turns them on.

### Home page

- Each battle's screen leads with a picture made in one craft of its own place, or of the people who fought there, and no two share a material. It shows the battle's one deciding move, plays once, then rests. The words sit under it on a laptop (name on the left, the move on the right) and on a phone; beside it on a phone held sideways. The craft is named in one short line.
- The ten battles are shown again below, twice: as dots on a world map and as a list in order of date. The filters (by strategy, age and place, each row named) narrow both; the chosen word takes the highlight colour and a thick underline, and the map glides to the chosen place.
- The map is drawn with the Americas on the right, cut in the Atlantic at 30 degrees west, so the Pacific is one piece and Midway sits in the middle of its ocean.
- A battle that is not ready is listed with its date and place and the word "Planned". It has no link, so nothing leads to an empty page.

### Light, dark and motion

- Light and dark follow the device. The picture keeps its own colours in both; the panel beside it is the same in both.
- Text contrast is 4.5:1 or better. Tags use fixed paper and ink colours so they stay readable over any part of the picture; the panel's words are light on the battle's deep colour.
- A battle opens on its own first frame as a still, and the moving picture fades in over the same view. The names come with it. The stage is never an empty box.
- Under reduced motion the camera does not drift, the home pictures are stills, and the map jumps instead of gliding. The battle still plays when the visitor presses Play, because that is the content they asked for.
- If the browser cannot draw the picture, the page says so and the chapters still read as text.

### Words

`docs/voice.md` applies: plain words, short sentences, sentence case, no em dashes, numbers with their source. Where the ancient sources disagree the page gives both and says who says what.
- The reading section (owner, 2026-12-23): short labelled parts (`.points`, the label on its own line) instead of long blocks; where historians' figures differ, a `.compare--cards` table (a name, the two sides' figures side by side, then how the figure is reached) and a picker whose cards keep the historian, the side and the number apart; a table that holds sentences stacks one block per row on a phone (`.compare--stack`, cells carry `data-label`, ARIA roles keep the table semantics); the table of the dead gives each cell the same kind of figure; sources are a name and, under it, what it is, in groups; labels are "More about this step" (under the picture) and "After the battle". Layout only: no figure, claim or source changes with it. `test/layout.test.mjs` checks all ten pages.
