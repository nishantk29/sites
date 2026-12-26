# Ayacucho: working notes

## State (2026-12-22)
Built and linked from the home page (`ready: true`). Files: `public/js/ayacucho/` (`ground.js` the land, `battle.js` the
history, `huamanga.js` the carved-stone renderer, `main.js` the camera shots), `pages/ayacucho.mjs`, `public/css/ayacucho.css`,
`test/ayacucho.test.mjs`, `test/e2e/ayacucho.mjs` (the play-through; run it like `play.mjs`).

How the art works: the field is one height function drawn as a carved block of Huamanga stone on a wooden board. Its own
WebGL2 renderer has a shadow map, wrap lighting for the stone, gold place names from a 2D canvas in the headline face,
figure meshes built from turned and cut forms and drawn many at a time, one cloth flag per battalion and soft smoke puffs.
A fallen figure tips over and loses its paint (see the movement pass at the end for how figures now move). The light is a lamp from the north-west, not the real sun, so the
mountain's face is lit. Coat colours (blue and red) are for telling the sides apart; the page says so.

Ideas not done: a second light scheme for the stage in light mode, a still picture for the home page, sound.

## History, with sources (checked 2026-12-21)
- Ground: plain about 1.2 to 1.7 km east to west and 600 m wide; Condorcunca closes the east end; a ravine on the north,
  a deeper one on the south (Jatunhuayco); a steep gully (lloclla) crosses about three quarters of the width from the north.
  Felipe de la Barra, La campaña de Junín y Ayacucho; Bencomo Barrios, Campaña Libertadora del Perú (bibliotecadigital.bnv.gob.ve);
  Peru's Ministry of Culture file (patrimoniomundial.cultura.pe, "Campo de Batalla de Ayacucho"); UNESCO tentative list 6413.
- Patriots 5,780 (Sucre): right Córdova 2,300 (Bogotá, Voltígeros, Pichincha, Caracas); centre Miller's cavalry; left La Mar
  (Peruvian battalions 1, 2, 3 and the Legión Peruana, 1,280 to 1,580); reserve Lara 1,700 (Rifles, Vencedores, Vargas); one gun.
- Royalists: 9,310 by Sucre, 6,906 by their own return (5,876 foot, 1,030 horse; in the Academia Nacional de la Historia's
  1924 study, revistahistorica.academiahistoria.org.pe). The picture follows the return. Right Valdés, centre Monet, left
  Villalobos, reserve under Canterac; 14 guns, most never set up. More than 90% of the royalist rank and file were from
  Peru and Upper Peru (Nelson Pereyra, quoted in El Comercio, Dec 2024); García Camba says about 500 were Europeans.
- Order of events: Valdés attacks La Mar first (about 10 am); Rubín de Celis charges early and is destroyed; Córdova and the
  Colombian cavalry break Villalobos; Monet is caught crossing the gully; the reserve dissolves; the viceroy is wounded
  (six wounds) and captured about 1 pm; Vencedores, Vargas and the Húsares de Junín throw Valdés back; Canterac capitulates.
  Sherwell's life of Sucre, ch. 10 (penelope.uchicago.edu/Thayer); argentina.gob.ar and Instituto Sanmartiniano bicentenary pieces.
- Losses: Sucre reports 370 dead and 609 wounded (some printings give 310 or 500 dead); royalists 1,800 dead and 700
  wounded (other counts say 1,400 dead).
- Disputed: royalist numbers; Juan Carlos Losada's claim that the result was agreed beforehand (he calls it speculation,
  and most historians reject it); which battalions were where in Villalobos's division; exact positions and times.
- The embrace of relatives before the battle is in Britannica and Peru's Archivo General de la Nación review (2017).

## Art, with sources
- Huamanga stone carving is from this city (the battle was fought about 12 km away, and Huamanga was renamed Ayacucho in 1825).
  In the first half of the 1800s its carvers made soldiers, allegories of the Patria and the vicuña standing over the Spanish
  lion; colonial pieces were painted and gilded, later ones left more of the stone bare. So this style is of the place and time.
  Ministerio de Cultura del Perú, 2019 declaration on the tallado en piedra de Huamanga (gob.pe noticia 27802);
  "Alabastro andino" catalogue, Universidad Católica de Chile, 2025; Quipu Virtual no. 217.
- Considered and set aside: the retablo ayacuchano (its present form dates from the 1940s) and the tablas de Sarhua.


## Art pass, 2026-12-22 (second)

Asked for more depth of colour next to the other nine battles. The ground now carries full painted washes (set per corner in `layGround`, worn unevenly in the ground shader), a carmine and gold border in the shader, less room light and a stronger lamp, and a `night` uniform that gives the dark theme lamplight. The opening shot is closer and figures are a fifth larger.

## Movement and art pass, 2026-12-24 (asked as "animation improvements", then "still looks very crude")

Files: `public/js/ayacucho/figures.js` (every carved mesh; each corner carries a limb code and the point it swings about),
`drill.js` (how figures move, as plain functions of time, tested in `test/ayacucho-motion.test.mjs`), `huamanga.js` (the
renderer: the figure vertex shader moves the limbs, so a soldier is still one mesh drawn many times at once).

- Feet follow the ground: a figure's stride is the distance its unit's middle has travelled (`pathTable`) divided by one
  stride (`CYCLE`), so a column that moves walks and a column that stands does not. Legs have a thigh and a shin
  (the knee flexes as the leg swings); arms swing; the musket and the flash of a shot are their own limbs.
- What a unit is doing comes from its pose: marching in order (musket on the shoulder), charging (over 1.1 field units a
  second: bayonets forward, leaning in), running away (disorder 0.5 or more while moving: musket trailing, arms pumping),
  firing (inside a `VOLLEYS` window and region: raise, hold, fire with a flash and recoil, lower, reload, each man on his
  own offset so the fire ripples), serving a gun (recoil and flash). A man who is hit is thrown, his knees go and he falls
  forwards or backwards (a horse rolls on its side), and he loses his paint as before.
- Nobody jumps from one job to the next. `ready` in `drill.js` works out once, for every tenth of a second, how fast each unit walks
  and which way it faces, and whether it charges, runs or fires, each eased over about half a second; `stance` mixes the poses by those numbers,
  and a man who is hit falls from the stance he was in (`f.was`). Units march through the points of their way (`through` in `battle.js`)
  and halt only where two points stand in one place. Two tests hold limbs, headings and speeds to believable ones near the reader.
- Ragged lines: each man sets off and stops up to a third of a second after his neighbour, stands a little out of true,
  and is a few per cent taller or shorter, in a slightly different shade of coat.
- Officers (bicorne, sabre), drummers and standard-bearers walk with each battalion. They are carvings for the eye and
  are not counted: `UNITS` and the history are unchanged, and a test checks the armies against the sources.
- The camp and the village (mules with packs, muleteers, llamas, camp women, neighbours watching from Quinua, tents with
  cook fires) are scenery on the real clock, outside the armies. Grass, maguey and stones are carved props, kept off the
  lettering, the ravines and the gully, and out of the shadow pass.
- Dust rises behind marching and galloping men (the smoke program with a tan tint).
- Cameras are closer (66 to 74 units in the chapter shots, down from about 90), so the figures read on a phone.

Ideas not done: knees that kneel for a brace, a melee pose where the lines meet, a lower-detail mesh for far figures.

### Draw cost (same day, after the first recording)
Counted in vertices drawn a frame (software GL time is no guide: the ground and the 2048 shadow map dominate it there).
Today's live version draws about 1.3 million (half in the shadow pass). The new figures drew about 2.4 million before this
pass and now draw 0.56 to 0.84 million, depending on the camera.
- Every soldier and horse has a second, cheap mesh (`lowSoldier`, `lowMount`: about a quarter and two fifths of the corners,
  same limbs). It is used for the sun's view of every figure, and for the camera's view of any figure under 76 canvas pixels
  tall (`LOW_PX`), so it takes over as the camera pulls back and on small screens. `near()` in `huamanga.js` pairs the two.
- Figures that cannot reach the picture (nor throw a shadow into it) are not sent at all (`looking`, `REACH`).
- The shadow map is 1024 square when the short side of the window is under 600 px, else 2048.
- Grass thins from full at 70 units away to 35 per cent at 120 and beyond, a few tufts at a time.
Not measured: real phone frame time.

## The view from the saddle (second pass)

- One camera path, `public/js/ayacucho/views.js`: rows of seconds, a unit ridden with (or none), where the eye is, the way
  it looks, how high it rides above the ground and how far it tips down. The eye is about 3.3 units up (a figure is 2.4),
  so the reader sees the field as a rider does. `viewAt` turns that into the player's point, distance, turn and tip.
  Where the path breaks off, and after Next, Back or the slider, `engine/glide.js` flies the eye over the heads.
  One wide view from above, two seconds long, shows the lettered border in the first step. `test/ayacucho-views.test.mjs`
  keeps the eye out of the ravines and the gully and keeps each step's subject in the narrowest picture where Next stops.
- Lines, not blocks: a battalion on foot is laid out three ranks deep in the renderer, inside the footprint its keys
  give (`w`, `d`). `UNITS`, the counts and what a figure stands for are untouched; only where each man stands inside his
  unit's rectangle changed, and only in the picture (`huamanga.js`), so the tests on places still read the timeline's own.
- A sky (pale, warming to noon) instead of the dark room behind the slab, because the low camera now looks along the
  ground. The dark theme keeps the dark room.
- The ravines are dark rock with a thread of water where they are deep, and dry folds on the mountain's flank. The
  mountain carries ichu straw and puna green low down and bare rock towards the crest.
- The fallen keep about three fifths of their paint and lie with their legs out, so they read as men, not chips of stone.
- Outside `UNITS`: three staff riders behind Sucre's place; Canterac and three officers who ride down between 84 and 98
  to where Sucre ends, and halt facing him; the last view is from the side, with both parties in it (the page says Canterac
  comes down to ask for terms; no tent, table or signing is drawn). No camp women tend the wounded
  in the picture: the notes hold no source for it.

## Up close (2026-12-25)

- A third carving for the nearest figures: `carving.js` (`closeSoldier`, `closeMount`), rounded limbs, tails, pack, a real
  shako or cocked hat, horses with jointed legs, mane and bridle. `CLOSE` (48 of a kind) go to the nearest figures taller
  than a fifth of the picture; `recut` in `huamanga.js` moves the line between tiers as the eye moves. The middle carving
  in `figures.js` was redrawn to the same outline, so the change of tier does not show.
- Faces, hides, crossed belts and buttons are painted by the figure shader (paints 10 to 14), not cut, so they cost no
  corners and match in every tier. Each man's skin, hair and moustache, and each horse's coat, come from his own number
  (`vLuck`). Both armies were largely Peruvian and Colombian (see the sources above), so skin runs from dark to fair.
- `done()` in `figures.js` turns every triangle to run the way its normal points. The shader flips a normal seen from
  behind, so before this every block was lit from the wrong side. A test holds it.
- Gunfire: within `NEAR_SHOT` each musket gives a flash and its own puff, drawn in the smoke pass at the muzzle
  (`shots`). Further off the small carved flash remains, inside the volley's smoke.
- Mountains: three ranges of ridged noise with a lit and a shaded side to each spur, haze at the foot, snow on the last.
- Load at the busiest view (50 s): 1.17 million corners with the shadow pass (0.75 before this, 1.3 in the first version).
- Between 75 and 84 s the eye stays north and west of Sucre's ride, so he crosses the picture whole. It used to stand on his path, and his
  back filled the picture for two seconds. No step stops there: look at the seconds between the steps as well.

### Country pass, 2026-12-25
- `country.js` holds the farmhouse, the molle trees and the rules about them. The farmhouse is at a soldier's scale now (its door takes a man), with
  round tiles, worn lime wash over adobe and a stone footing. `roundFarm` bends every file round it; before, Valdés's men walked through it.
- Trees that would stand where a battalion marches are left out (`trodden`). Leafy trees are drawn within 38 units of the eye, plain ones beyond and for shadows.
- Gun wheels have spokes. The weave of the flags fades with distance, because it drew a false check over the cloth.
- Corners a frame at phone size: 555,000 at 14 s, 1.00 million at 27 s, 1.18 million at 50 s (before: 503,000, 931,000, 1.13 million).
