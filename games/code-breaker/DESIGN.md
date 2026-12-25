# Running Order design

The games' table look (`public/table.css`, the kit's copy) in this game's graphite blue: a deep top and foot, a pale page by day and a dark one by night. The five per-game variables are in `public/styles.css`. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`.

## The screen

- The yard is one scene the width of the screen, running straight on from the top bar: hills, sheds with their lamps lit, signals and a moon, all flat shapes (`yardSvg` in `public/js/cars.js`; its colours are `--ro-*` on `.ro-scene`). It is night in light and dark mode alike. A train in the right order turns it to morning. Phones leave out the moon and the signals, which would sit on the words.
- The train is the whole puzzle: the cars stand on the rail in one row, engine first (the engine is hidden on narrow phones to give the cars room). What the yard says is on the ballast under it. Trains left are lamps, with the number beside them.
- Sent trains are drawn in the same order, newest first, so two can be compared by eye. Three large counts sit under each, with a tick, an arrow toward the engine and an arrow toward the tail.
- One filled button: Send the train. The level picker shows only before the first train and after a game.
- On a laptop, or a phone on its side, the buttons are on the left and the sent trains beside them, two across where they fit.

## Cars

Each car differs in name, letter, shape and colour, so colour is never the only clue (`public/js/cars.js`).

## Motion

A picked car lifts. Swapped cars glide past each other (`public/js/motion.js`, the kit's copy of `packages/card-table/motion.js`). A sent train runs out of the yard and comes back in from the far side: 800ms, the one longer move, and nothing waits for it. All off under reduced motion.

Nothing slow may run when a train is sent: what each train leaves open is kept (`stillOpen`), and numbers are not formatted with `toLocaleString`, which stalls an old phone the first time.

## Left as it was

The home icons and share picture still show the old four pegs. Logos are being redone for every game separately.

## Build

After any change in `public/`: `node scripts/stamp-sw.mjs`.

## Title face (2026-12-25)

Titles use Stardos Stencil, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
