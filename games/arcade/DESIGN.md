# Arcade design

Family kit (`packages/game-kit`), paper ground `#F4EFE6`, ink `#1B1A17`, dark inverted. Each game has its own ground colour (`meta.field`), and the whole play page takes a darker tone of it. Phone first: 390px portrait, controls at the bottom, safe-area insets, `100dvh`, landscape handled with a side column.

## The boards

Everything on a board is made of the same solid toy blocks as the picture on the front page: `public/js/look.js` draws a block (a darker lip, a light edge, no gradients), a ball, the coloured ground, and the short effects (chips, rings, a jolt). Still things are drawn once and stamped. `public/js/well.js` draws the well for Dropline and Stackfall. Effects never touch a game's rules or its seeded random, and none run under reduced motion.

Movement is even: the loop counts a 60 Hz frame as exactly one step, and fast things (balls, shots, the coil, Burr) are drawn part-way between steps, so a 120 Hz screen gets in-between frames.

A card (before a game, paused, after) is a picture of this level's real board with the words and buttons under it, or beside it on a laptop and on a phone held sideways. `meta.peek` says which part of the board to show and how to play it forward to something worth seeing. The home tiles use the same pictures: run `tools/posters.mjs` after changing how a game looks.

Keep: one ground colour a game, solid colours, light text. Avoid: bare rectangles on black, glows, gradients, text over moving pieces.

## Exceptions

Kit borders are the kit's own; arcade surfaces use 2px. The games use no libraries and no external requests; the only images are the home pictures.

## The pieces at the top of home

The picture is a still (`public/art/table.webp`) that turns into the same pieces in 3D once the page has loaded: a wall of bricks, a pile with one piece still falling, a line that follows its head, a ball and a paddle. Drag one to throw it, tap the ball to send it at the wall, tap anything else to make it jump. The falling piece lands once on arrival; after that nothing moves until it is touched, and drawing stops when all is still. Everything goes back to its place the next time home is shown, and it is taken away while a game is played. The still stays for reduced motion, a data saver, a small picture, no WebGL and software-drawn graphics. The source is `tools/play` (`table.js` has the weights and places, `scene.js` the drawing, `score.js` the hidden score, `play.js` the hands); `node tools/play/build.mjs` writes `public/js/pieces.js` with three.js and cannon-es inside, and `node tools/art.mjs` takes the still from the same drawing. The file is kept out of the offline list.

## Title face (2026-12-25)

Titles use Pixelify Sans, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
