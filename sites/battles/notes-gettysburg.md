# Gettysburg: working notes

State: finished scene, in review.

## Chosen
- Art: a hand-coloured lithograph, made in the same year as the battle. Models: Currier & Ives, 1863, and John Bachelder's
  bird's-eye "Gettysburg battle-field", c1863 (Union in blue, Confederates in red). Philippoteaux's cyclorama is from 1883-84, so not used.
- Headline font: Besley (OFL), a revival of Clarendon, 1845. Files and licence are in `public/fonts/`.
- One figure is 100 men, one cannon about 6 guns. Heights are drawn 7 times too tall; say so on the page.
- The Confederate flag is drawn as plain red cloth. A fallen figure means killed, wounded, captured or missing.

## Files
- `public/js/gettysburg/`: `relief.js` (surveyed heights), `ways.js` (roads, streams), `land.js` (woods, fields, buildings, names),
  `battle.js` (units, chapters, hours, smoke), `paint.js` (ground and little drawings), `lithograph.js` (renderer), `main.js`.
- `public/css/gettysburg.css`. `tools/gettysburg-*.py` rebuild relief.js and ways.js: run elevation, ways, bake (they use /tmp/w).
- Woods, orchards and farm lots are from memory and simplified. Hill, road and landmark positions were checked against elevation data.

## Checking it
- `npm test` runs `test/gettysburg.test.mjs`: positions, key turns, order of the hills, share of each army lost.
- `PW_DIR=<folder with playwright> node test/e2e/gettysburg.mjs [folder] [light|dark] [laptop|phone]` plays the battle with every control,
  then checks reduced motion and a browser without WebGL. Without a graphics card the full play takes many minutes; `QUICK=1` skips it.
- The design detector reports two things on this page, as on Cannae's: the note for browsers without WebGL (hidden otherwise, light text when
  shown) and the canvas filling its frame. Neither is visible as a problem.

## Sources (checked 2026-12-21)
- Strength and losses by division: https://gettysburg.stonesentinels.com/battle-of-gettysburg-facts/strength-casualties-usa and
  .../strength-casualties-csa (91,699 and 68,612; losses 22,822 and 22,709). Its Anderson's Division row is a copying slip; add up the brigades.
- NPS gives 83,289 and 75,054 engaged, about 51,000 lost: https://www.nps.gov/civilwar/search-battles-detail.htm?battleCode=pa002
- 46,000 to 51,000 lost, Union 23,055, Confederate 23,231 (Busey and Martin) to 28,000: https://www.gettysburgpa.gov/185/Battle-History
- Overview: https://www.nps.gov/gett/learn/historyculture/gettysburg-overview.htm
- Pickett's Charge, what is disputed (guns 135 to 172, length, 10,500 to 15,000 men): https://encyclopediavirginia.org/entries/numbers-at-picketts-charge
- Little Round Top, importance disputed: https://en.wikipedia.org/wiki/Little_Round_Top and https://journals.psu.edu/phj/article/viewFile/23310/23079
- Greene's 1,400 men, and Sickles's move still argued over: https://history.army.mil/portals/143/Images/Publications/catalog/75-10.pdf
- Slavery: https://www.nps.gov/articles/ms-secession.htm (Mississippi: "thoroughly identified with the institution of slavery").
- Free Black people seized: https://emergingcivilwar.com/2020/05/06/the-confederate-slave-hunt-and-the-gettysburg-campaign (at least several hundred,
  by one estimate) and https://www.nps.gov/articles/000/african-americans-gettysburg.htm
- Abraham Brian, a free Black farmer whose land was on Cemetery Ridge: https://www.nps.gov/places/abraham-brian-farm.htm
- 6,000 to 10,000 enslaved people with Lee's army: https://www.battlefields.org/learn/civil-war/battles/gettysburg
- Ground: https://irma.nps.gov/DataStore/FileSource/Get/661529?filename=gett-eise_gri_rpt_body_print.pdf
- Art: https://www.metmuseum.org/art/collection/search/420770 , https://www.loc.gov/item/2007630422 , https://www.nps.gov/gett/learn/historyculture/cyclorama.htm
- Type: https://rrk.finearts.utexas.edu/woodtype/antique
- Eleven states seceded: https://www.nps.gov/gett/learn/historyculture/gettysburg-overview.htm . Lee left on the night of 4 July:
  https://www.britannica.com/event/Battle-of-Gettysburg . Hours: https://gettysburg.stonesentinels.com/timeline-battle-july-3 and the borough's page.
- NPS pages disagree on whether Brian sold his farm in 1868 or 1869, so the page says "several more years".

Not shown: the cavalry fight about three miles east, and Stuart's men.
