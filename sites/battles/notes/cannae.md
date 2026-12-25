# Cannae: the usual picture

(The close-up of the floor laying itself again, 40 to 82 s, is in `notes/moments.md`; its files are `pocket.js` and `lay.js`.)

## The idea
A Roman floor mosaic that has come to life. The floor lies flat in a room of a villa, with its border, river and lettering,
and out of it stand men and horses made of the same small stones. The reader stands near the ground among them.

- Stones are never in the mesh. Every corner of a mesh carries its place in the maker's courses (`stones.js`): round an arm,
  up a spear, in rings on a shield. The drawing program cuts the surface into stones along them: each with its own shade and
  tilt, grout between, a glint when the sun finds it. Glass and gold (helmets, bosses, standards, the river) glint more.
- The floor is painted once on a hidden canvas (`ground.js`: plain, scrub, river, hill, border, lettering) and cut into stones
  the same way, one colour to a stone. The courses bend to follow the river. Past the border the plain floor of the room runs
  to walls of Pompeian red.
- Figures. `folk.js` builds each man and horse once with every limb marked; `limbs.js` bends them in the vertex shader:
  standing, marching, charging, cutting, pushing behind the shield, throwing, running away, riding, lying dead. Two drawings
  of each: a fine one near, a plain one far off and for every shadow.
- `host.js` places the armies. What a man does comes from his unit's speed, `wild`, `alive` and `falls`, and from two volley
  windows (`VOLLEYS`): the skirmish of 14 to 25 s, and the legions' javelins as the lines close. Steps are the ground a unit
  has covered (`stepTable`), so a unit that stands does not walk. Horsemen and light troops face the way they go.
- The fallen lie down where they fell, lose their colour and stay. Where units have fought or gone, the floor is trodden
  bare (`worn`): stones go pale and some come out, most where the legions die.
- `scenes.js` is everything in nobody's count: the two camps, olives and pines, the town on its hill, Hannibal on a white
  horse with two standards behind the centre (Polybius 3.114 puts him there), the dog in the border, birds, loose stones
  kicked up where men tread, javelins and sling stones in the air.
- `views.js` is the camera path: low and close on one or two companies, high for the bow of the centre at the start and
  over the legions at 39.3 and 82.4 s, where the close-up takes over and hands back.

## Clothing
Polybius 3.114: Spaniards in linen tunics bordered with purple, Gauls bare to the waist, the companies alternating; Africans
in Roman arms taken in earlier battles. Romans carry the tall curved shield, a crested bronze helmet, mail or a bronze
chest plate; one man in seventeen carries a standard. Numidians ride without bridle or saddle cloth. The colours of the
page's key hold: red for Rome, purple for the centre, teal for the Africans and the horsemen.

## Left out on purpose
- The wind. Livy has a south-east wind blow dust in the Romans' faces; Polybius does not, and the page says the picture
  leaves it out. The stones in the air are only those kicked up under moving or fighting men, and they fall straight back.
- Horsemen getting down to fight on foot (Polybius 3.115). The page does not say it, so they stay mounted.

## Cost
Corners a frame in the instanced draws, with shadows: 120 to 790 thousand on a laptop, 120 to 705 thousand on a phone (the most at 33 s, the clash), 777 thousand zoomed right out. Script a frame with the processor four times slower: middle 4.5 ms and 95th 9.1 ms from 28 to 38 s, 5.2 and 8.7 ms from 84 to 94 s. Things that cannot reach the picture are not sent; the fallen and far figures use the plain drawing; a fallen man's place is worked out once.

## Checks
`test/cannae-moves.test.mjs`: steps, the count of figures, the dead, what men do and when, the worn floor, and that the
camera is low, joins the close-up, and keeps what each step speaks of in the picture on a phone, a small one and a laptop.
