# Ayacucho: working notes

## State (2026-12-22)
Built and linked from the home page (`ready: true`). Files: `public/js/ayacucho/` (`ground.js` the land, `battle.js` the
history, `huamanga.js` the carved-stone renderer, `main.js` the camera shots), `pages/ayacucho.mjs`, `public/css/ayacucho.css`,
`test/ayacucho.test.mjs`, `test/e2e/ayacucho.mjs` (the play-through; run it like `play.mjs`).

How the art works: the field is one height function drawn as a carved block of Huamanga stone on a wooden board. Its own
WebGL2 renderer has a shadow map, wrap lighting for the stone, gold place names from a 2D canvas in the headline face,
figure meshes built from turned and cut forms and drawn many at a time, one cloth flag per battalion and soft smoke puffs.
A fallen figure tips over and loses its paint. The light is a lamp from the north-west, not the real sun, so the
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
