# Arcade design

Family kit (`packages/game-kit`), paper ground `#F4EFE6`, ink `#1B1A17`, dark inverted. Playfields are ink with flat pastel shapes. Phone first: 390px portrait, controls at the bottom, safe-area insets, `100dvh`, landscape handled with a side column.

## Exceptions

Kit borders are the kit's own; arcade surfaces use 2px. The games use no libraries, no images and no external requests.

## The pieces at the top of home

The picture is a still (`public/art/table.webp`) that turns into the same pieces in 3D once the page has loaded: a wall of bricks, a pile with one piece still falling, a line that follows its head, a ball and a paddle. Drag one to throw it, tap the ball to send it at the wall, tap anything else to make it jump. The falling piece lands once on arrival; after that nothing moves until it is touched, and drawing stops when all is still. Everything goes back to its place the next time home is shown, and it is taken away while a game is played. The still stays for reduced motion, a data saver, a small picture, no WebGL and software-drawn graphics. The source is `tools/play` (`table.js` has the weights and places, `scene.js` the drawing, `score.js` the hidden score, `play.js` the hands); `node tools/play/build.mjs` writes `public/js/pieces.js` with three.js and cannon-es inside, and `node tools/art.mjs` takes the still from the same drawing. The file is kept out of the offline list.
