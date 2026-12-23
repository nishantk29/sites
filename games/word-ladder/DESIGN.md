# Word ladder design

- Kit home template (`public/js/home.js`), one action panel, Today's ladder first, practice second.
- Phone first, scales up at 60rem. A step is two taps (the letter, then its new letter) on the game's own A to Z pad, so the phone keyboard never covers the ladder. The pad is seven across to keep 44px keys at 360px.
- The current word is the one big thing. The word to reach sits above it, the rungs climbed below (newest first), shown only once there are some.
- Type scale 15 / 17 / 20 / 22 / 28 / 40 / 64. No resting shadows. Light and dark follow the system colour scheme.
- Accent `#1FA2E1`. Letters already in place, and the changed letter in each rung, is picked out in the accent colour.
- Offline: `public/sw.js` caches the app shell and the engine and word list.

## The table look

Word ladder wears the games' table look (`public/table.css`, the kit's copy) in its own colour, an ocean blue: a deep top and foot, a clear pale page by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Panels have no outlines and buttons are filled.

