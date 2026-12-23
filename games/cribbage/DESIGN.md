# Cribbage design notes

Choices made on purpose (read before changing the UI):

- The board is our own track, not a copy of any cribbage board: three legs of 40 holes in fives, one lane per player and a
  finish hole. The large peg is the score and the small peg is where it was. The score cards beside it carry the numbers.
- On a phone the board comes first, then the table. From 64rem the board is a left column and the table fills the rest.
- The show counts one hand at a time. The cards sit in a row with the starter dashed, and every score is a 52px row; tapping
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

