# Gin Rummy design notes

Choices made on purpose (read before changing the UI):

- One table screen: two player plates, the stock and the discard pile with a text button under each, your hand underneath, and a
  score panel beside it from 64rem up.
- The hand is always arranged for the fewest deadwood points, with cards in melds tinted, so you can see what you hold.
- Discard, Knock and Hint are separate buttons. Knock stays disabled until the selected discard leaves 10 or less deadwood.
- After a knock the showdown shows both hands as melds and loose cards. The defender taps a loose card, then the meld to add it to,
  or uses "Lay off all that fit".
- Pass the phone: a curtain appears before every human turn and shows no cards.
- Every pane and button sits inside the screen's 16px side inset on phones.
- Controls 52px, taps 44px, type 15/17/20/22/28/40/64, no resting shadow, one primary button per screen.

## The table look (draft, 2026-12-22)

The first game on the next family look (`packages/game-kit/table.css`, linked after `family.css`): one deep colour fills
the page (pale baize green in light mode, deep felt in dark), the game's own pieces are the picture (`node tools/art.mjs` draws
`public/art/table.webp`), and nothing sits in a box. One solid button; other ways in are words. Cards are paper in both
shades. Owner, 2026-12-22: games stay one family, with a new and less boxy shared look.
