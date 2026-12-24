# Running Order design

The games' table look (`public/table.css`, the kit's copy) in this game's graphite blue: a deep top and foot, a pale page by day and a dark one by night. The five per-game variables are in `public/styles.css`. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`.

## The screen

- The train is the whole puzzle: the cars sit in one row on a rail, engine first (the engine is hidden on narrow phones to give the cars room).
- Sent trains are drawn in the same columns, newest first, so two can be compared by eye. Three large counts sit under each.
- One filled button: Send the train. The level picker shows only before the first train and after a game.
- On a laptop, or a phone on its side, the yard is on the left and the sent trains on the right.

## Cars

Each car differs in name, letter, shape and colour, so colour is never the only clue (`public/js/cars.js`).

## Motion

A picked car lifts; a finished train rolls in. 400ms or less, one ease, off under reduced motion.

## Left as it was

The home icons and share picture still show the old four pegs. Logos are being redone for every game separately.

## Build

After any change in `public/`: `node scripts/stamp-sw.mjs`.
