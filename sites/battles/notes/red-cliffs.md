# Red Cliffs: seen from on deck (third version, 25 December 2026)

A river at night in the colours of Han lacquer: black ground, vermilion, and a gold line round everything. The reader stands among the men, on
the decks, the banks and a small boat. The battle is fourteen pictures, each a small world of its own in metres at true size. The old view from
above the water is gone; a small chart in the title band keeps the way.

- `battle.js` is the history: steps, fleets, losses, the river's line, the two "what if" versions, the close-up's times. Everything else reads it.
- `stages.js`: the fourteen pictures. Each says where it is, who is in it, and the reader's path (`eye`). A break between pictures is a clean cut:
  Next sets the reader down instead of flying across the river. `fireship`, `blaze`, `camp` and `marsh` are the parts used more than once.
- `scene.js`: the kit the pictures are arranged with (`ship`, `man`, `put`, `lamps`, `sparks`) and the order of painting.
- Things (the marsh, a loaded fire ship) are made ahead, in the order the reader meets them: `engine/ahead.js` looks through the pictures and `studio.js`
  makes what it finds in idle moments. A new big thing needs nothing more than to stand in `stages.js`; `test/ahead.test.mjs` checks it is found in time.
- `boats.js`: the four ships (tower, covered, open, skiff) and their size. `props.js`: everything else that is carved. `crew.js`: people, their
  clothes and what they hold. `drill.js`: what they do, as poses on the clock.
- `lacquer.js`: the paint, the painted flames and smoke. `scrolls.js`: the curling clouds. `stuff.js`: cloth, planks, scales. `night.js`: the sky,
  moon and light of each part of the night.
- `chart.js`: the line that says where the reader stands, and the chart. `main.js`: the player, the close-up and the "what if" buttons.
- The close-up (`qiangjin.js`, `engrave.js`, 60 to 74) is lacquer cut and filled with gold, from the first version. It is not shown in a "what if".

Choices made on purpose:
- -z is Cao Cao's bank (Wulin), +z the Red Cliffs, +x downstream. The south-east wind blows towards -z. With the wind turned it blows back.
- Cao Cao's side is indigo, the allies orange and brown, as in the page's key. Vermilion is the cloths, the red sails and the fire.
- From the histories: the sick men, the reeds and oil hidden under cloths, the ten ships, the letter, the soldiers who point and say Huang Gai is
  coming over, the drums, the grass laid in the mud. Ours: where each man stands, the hooks in the first clash, Cao Cao looking back, moon and dawn.
- The novel's scenes are named on the page as fiction and left out. No rope or chain joins one moored ship to the next (tested).
- Nobody recorded how many ships there were; the page says so. The ten fire ships are always ten (tested).
- The ships are built from the words tower ship, covered ship and open ship, later descriptions, and clay boats from Han tombs.
- Liu Bei's place before the fire is a guess (the page says so): the south shore, downstream of Zhou Yu.
- Headings are ZCOOL XiaoWei. The brush hand, Ma Shan Zheng, is only for the title's Chinese characters; its file holds just the few used.
- "Ten ships": the Jiangbiao zhuan was read directly, Sima Guang's Zizhi Tongjian is from memory.

Things to know before changing it:
- Next lands one second before each step (0, 13, 29, 45, 59, 73, 86, 100). Judge those pictures first, then the seconds between.
- Judge a picture at the page's own shape: nearly square on a laptop, 390 by 343 on a phone.
- In a pose, +x is the figure's left hand and +z the way it faces. A flame belongs at the torch's tip, worked out in `scene.js`.
- Flames are painted cards that face the reader, with tongues; several small ones look better than one large one. Smoke starts above them.
- Fire on a ship needs room between the reader and it: with the reader too near, the flames hide the fleet.
- The heaviest picture is the crossing (77 s): about 830,000 corners on a laptop and 500,000 on a phone.
- `test/red-cliffs-stages.test.mjs` runs every picture without drawing it: finite places, eye height, nobody in the reader's face, men on their
  decks, no jumps, the ten ships, when things burn, and the names.
- Chinese may use only characters the shipped font holds (`test/i18n.test.mjs` says which are missing).
