# Cannae: told as a story (fourth version, 31 December 2026)

Sixteen lines and a choice, over the pictures of the third version and the floor from above. The words are in `pages/cannae.mjs`, what the picture does
while each is read in `story.js`. What every told battle keeps to is in NOTES.md.

Choices made on purpose:
- The opening sentences and the question are the owner's own words.
- The reader is Hannibal until the choice; the replies tell them so ("So did Hannibal").
- Nothing is made up: the ancient writers give only the plan he chose, and Dig deeper says so for the other two. The grain and the thought of
  running for Gaul are Livy 22.40 and 22.43, the store at Cannae Polybius 3.107, Scipio as a young officer Livy 22.53, the horsemen at Zama
  Polybius 15.14. The riders under Scipio's line are the few who got away with Varro; nobody says how Scipio left the field.
- The floor from above shows Rome red, the Spaniards and Gauls purple and the Africans teal, plainer than their clothes, so the shape is read at once.
  The light troops are left out of it, and the ends of the lines are drawn a little apart (`tidy`), because both hid the trap from first-time readers.
  The horsemen are left out until they come back at 55: before that no line speaks of them there, and readers took them for a puzzle.
- The river is two lines, the charge and the riding off. The charge ends before anyone gets down: men on foot under a line about horsemen
  confused readers. The fight on foot is told in Dig deeper. Hannibal's riders wear teal tunics in the story, so the sides are plain.
- The joke is seen from in front, facing south, with both faces. The sky's sheet joins itself there, so its noise is eased across the join (`joined`).

## The pictures (third version, 26 December 2026)

A Roman mosaic of glass and stone that has come to life. The reader stands among the men, at true size: beside Hannibal on his rise, in front of
the legions, by the river, inside the crush, on the field that evening. The battle is fourteen pictures, each a small world of its own in metres.
The old view from a few metres up, with one figure for 200 men, is gone; the floor from above (`pocket.js`) shows the whole field.

- `battle.js` is the history: steps, armies, losses, the close-up's times. Everything else reads it.
- `stages.js`: the fourteen pictures. Each says where it is, who is in it, and the reader's path (`eye`). Next sets the reader down in a new
  picture instead of flying there.
- `scene.js`: the kit the pictures are arranged with (`man`, `ranks`, `put`, `dust`, `volley`, `strew`, `tread`, `water`, `hill`) and the order of
  painting. `props.js`: everything carved that does not breathe, and the ranks far off, a row at a time.
- Things (a rank far off) are made ahead, in the order the reader meets them: `engine/ahead.js` looks through the pictures and `studio.js`
  makes what it finds in idle moments. A new big thing needs nothing more than to stand in `stages.js`; `test/ahead.test.mjs` checks it is found in time.
- `crew.js`: people and horses, their clothes and what they hold. `drill.js`: what they do, as poses on the clock.
  To change what a man does part way, give him `next` ([[second, job], ...]), not a job that depends on the clock: `moveMan` then
  takes him through one pose that suits both. Things that appear part way fall into place (`lost`) and dust begins little by little (`grow`).
- `tesserae.js`: the mosaic. `daylight.js`: morning, noon, dust, evening. `stuff.js`: the numbers of the materials.
- `main.js`: the player, the floor from above and the story.
- The floor from above (`pocket.js`, `lay.js`) is up for the lines marked `above`. It lays itself again as the ring closes, from 55 to 71.

How the mosaic works:
- Stones are cut in the drawing programs, not in the meshes. `cutAt` finds the stone a dot belongs to; `MID` takes every colour, light and
  pattern at that stone's middle, so a stone has one colour. Light comes in five steps (`laid`).
- On a man the courses follow the body; on faces, eyes and lips are cut to shape (`faceAt`). Sky and ground are laid in level rows.
- The last pass (`INK_F`) lays two rows of ground along each outline (in sixteen directions, so a row stays straight until the outline turns),
  draws the dark contour, and the mortar. Between pictures the stones are lifted to bare mortar and set again (`uWipe`).
- Dust is loose stones, thinner near the reader, and nothing is outlined against it (0.25 in the form texture).
- Red is Rome, purple Hannibal's centre, teal the Africans and his horsemen, as in the page's key.

From the ancient writers (Polybius 3.107 to 117 first; Livy 22.44 to 52 and Plutarch, Fabius 15 to 16 where they add something):
- Gisco and the joke (Plutarch 15). Maniples deeper than wide (3.113). Alternate companies of Spaniards in purple-bordered linen and Gauls bare to
  the waist; Africans in Roman arms (3.114). Horsemen who get down and fight on foot (3.115); riders dragged off their horses (Livy 22.47).
  Africans who turn in from both sides (3.115). Numidians who neither did nor took much harm (3.116). The outer ranks falling and the rest pressed
  together (3.116). Lentulus and the wounded Paullus on a stone (Livy 22.49, Plutarch 16); the page says Polybius has only his death.
- The wolf on the standards: Pliny, Natural History 10.16, five beasts before Marius. Wolf skins on the light troops: Polybius 6.22.
- Ours, and the page says so: where each man stands, faces, light, the look of Hannibal's standards.
- Left out: the wind in the Romans' faces (Livy has it, Polybius does not; a test holds the dust), Livy's story of the Numidians who
  pretended to give themselves up, the elephants (none were left by then).

Things to know before changing it:
- The picture rests where each line's stretch ends (`to` in `story.js`), so judge those pictures first, then the seconds between.
- Judge a picture at the page's own shape: nearly square on a laptop, 390 by 343 on a phone.
- In a pose, +x is the figure's left hand and +z the way it faces. North is -z: Hannibal's men face -z, Rome +z.
- All its words are on the page: `scripts/i18n-strings.mjs cannae` lists them. Chinese may use only characters
  the shipped font holds, so its page says "an animal" where the others say wolf. Put the wolf back when that font is cut again.
