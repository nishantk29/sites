# Word Ladder design

- Kit home template (`public/js/home.js`), one action panel, Today's ladder first, practice second.
- Phone first, scales up at 60rem. A step is two taps (the letter, then its new letter) on the game's own A to Z pad, so the phone keyboard never covers the ladder. The pad is seven across to keep 44px keys at 360px.
- The play screen is a ladder on the deep blue, running straight on from the top bar. The word to reach is on the top rung under a flag, the current word is the one big thing and starts near the foot, and the words climbed are on the rungs below it (newest first). Empty rungs between show the steps par still allows. It fills the screen: letters at the foot on a phone or tablet, on the right half on a laptop.
- A step glides (`public/js/motion.js`, the kit's copy): the word you stood on goes down to its rung and the new letter turns over. At the top, each word lights in turn. All of it is off under reduced motion and Effects off.
- On a short phone the keys are 44px instead of 52px so Undo and Hint stay on the screen.
- Type scale 15 / 17 / 20 / 22 / 28 / 40 / 64. No resting shadows. Light and dark follow the system colour scheme.
- Accent `#1FA2E1`. Letters already in place, and the changed letter in each rung, is picked out in the accent colour.
- Offline: `public/sw.js` caches the app shell and the engine and word list.

## The table look

Word Ladder wears the games' table look (`public/table.css`, the kit's copy) in its own colour, an ocean blue: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

## Title face (2026-12-25)

Titles use Young Serif, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
