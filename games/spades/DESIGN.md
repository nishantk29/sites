# Spades design notes

Choices made on purpose (read before changing the UI):

- One screen for bid and play: four seat plates in a row (name, role, bid, tricks won), the trick in the middle with each card
  where its player sits, your hand underneath, and a score panel beside it from 64rem up.
- The hand fans from the card-table kit (`fanLayout`), so every card keeps a 44px exposed strip; 13 cards wrap to two rows on a phone.
- A finished trick stays on the table, the winner outlined, until the next card is led. After the 13th trick, the table stays until
  "See the hand score" is pressed.
- Bids are chosen, then confirmed with one button, so a mis-tap never costs a bid. Nil is the first button.
- Pass the phone: with two or four people, a curtain appears before every human turn and shows no cards.
- Every pane and button sits inside the screen's 16px side inset on phones.
- Controls 52px, taps 44px, type 15/17/20/22/28/40/64, no resting shadow, one primary button per screen.
- Blind nil is deliberately left out.

## The table look

Spades wears the games' table look (`public/table.css`, the kit's copy) in its own colour, a midnight blue: a deep top and foot, a clear pale table by day and a dark one by night. The front picture (`public/art/table.webp`) is drawn by `games/hub/tools/art/table.mjs`. Nothing is boxed: buttons are filled or plain, and the only white things are the cards.

