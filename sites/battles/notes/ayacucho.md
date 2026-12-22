# Ayacucho: working notes (paused 2026-12-21 about 11 PM ET, at the coordinator's request)

## Done and pushed
- `public/js/ayacucho/ground.js`: the land as one height function (plain, two ravines, the gully, Condorcunca).
- `public/js/ayacucho/battle.js`: chapters, units with keyframes, smoke zones. 295 patriot and 340 royalist figures at
  20 men each. Checked by script: every figure stays on the field; 85% of patriots and 65% of royalists still stand at the end.
- Headline font files and licence: Ibarra Real Nova 700 and 600 italic (OFL), in `public/fonts/`.

## Next steps, in order
1. `public/js/ayacucho/huamanga.js` exporting `create(canvas, army)`. Not started. Plan:
   - Style: the field as one carved block of Huamanga stone (Ayacucho alabaster) on a dark wooden board. Figures are small
     carved soldiers, bare stone with painted coats, black shakos and gold touches. A fallen figure tips over and loses its paint.
   - Own WebGL2 renderer (engine/gl.js only draws tiles): height-field mesh from `ground.js` with side walls, a shadow
     map, wrap lighting with a warm glow in shadow for the stone, place names in gold from a 2D canvas texture set in the
     headline font, instanced figure meshes (foot, lancer, horse, general, gun) built from turned and boxed forms,
     one flag per battalion (`flag`: colombia, peru, burgundy), soft smoke puffs from `VOLLEYS`.
   - Figures face `a` (east is 90, west is -90), or their direction of travel when moving fast or routed. y comes from `height()`.
   - Colours: patriots blue, royalists carmine. Both sides really wore mostly blue and grey; say so on the page.
2. `main.js` with one camera shot per chapter (7). Look east from behind Sucre's line: yaw about -1.57, pitch about 0.6.
3. `pages/ayacucho.mjs`, `public/css/ayacucho.css` (`--battle-font: 'Ibarra Real Nova'`, `.tag--patriot`, `.tag--royalist`),
   `ready: true` and the art name in `battles.mjs`, font credit in `app.json`, `test/ayacucho.test.mjs`.
4. Play it through in Chromium with every control; screenshots of opening, turning point and end at phone and laptop size.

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
