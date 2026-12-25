# Cribbage design notes

Choices made on purpose (read before changing the UI):

- The board is our own track, not a copy of any cribbage board: three legs of 40 holes in fives, one lane per player and a
  finish hole. The large peg is the score and the small peg is where it was. The score cards beside it carry the numbers.
- On a phone the board comes first, then the table. From 64rem the board is a left column and the table fills the rest.
- The show counts one hand at a time. The cards sit in a row with the starter named, and every score is a 52px row; tapping
  a row lights the cards that make it. The score is already pegged when the screen appears.
- In the play the cards laid since the count last restarted sit in one row; the second player's cards are lowered so you can
  see who played which.
- Tap a card, then press Play (a mis-tap never plays a card). Cards that would take the count over 31 are dimmed. A go is
  said for you.
- Pass the phone: a curtain appears before every human turn in the discard and the play, and shows no cards.
- Every pane and button sits inside the screen's 16px side inset on phones.
- Controls 52px, taps 44px, type 15/17/20/22/28/40/64, no resting shadow, one primary button per screen.
- Muggins is deliberately left out.

## The table look

Cribbage wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a deep harbour teal: a deep top and foot, a clear pale table by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Nothing is boxed: buttons are filled or plain, and the only white things are the cards.

## Cards and cloth (Dec 25)

- `js/card-table/faces.js` draws every face: pips as printed decks lay them out, and our own king, queen and jack in this game's colours. In a hand only a card that nothing covers shows its picture; the rest show the corner index.
- The hand curves like a held hand on phones upright, tablets and laptops. On a short phone (under 640px of page) the rows stay level and the second lies over the foot of the first, so the button stays on screen.
- The table is one full cloth in this game's colour (`--ft-cloth`) with its mark woven in (`--ft-mark`). Setup wears the game's picture, and a result opens on the cloth with the winner's name.
- A picked card rises 160ms, has a 3px outline in the band colour and a tint, and is still under reduced motion.

## Title face (2026-12-25)

Titles use IM Fell English, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
