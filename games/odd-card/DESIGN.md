# The Odd Card: design notes

Read this before changing how the game looks. The rules are in `RULES.md`; the rules every game shares are in `docs/design-standard.md`.

## The idea

Everyone at the table is a small walking card. "Odd", the card with a question mark, was here first (`oddMascot`), and every player is drawn the same way with the first letter of their name (`folk` in `public/js/art.js`). They line up as names go in, step forward when it is their turn, stand in rows to be pointed at, and smile when they win. Odd blinks every few seconds and wiggles when tapped; both play once.

## One colour for each step

The page between the top bar and the foot is one flat colour, set by `fieldOf(phase)` and the `data-field` on `<main class="play">`:

| Step | Field |
| --- | --- |
| Deal, secret cards, the guess, scores | deep teal, the same as the top bar |
| Clues | teal |
| Votes and ties | gold |
| An Odd Card is caught, the word, deal only | green |
| A Word Holder is accused | red |
| The end | darkest teal when an Odd Card wins, gold when a Word Holder does |

The fields are the same in light and dark. Setup, the lobby and the home page follow the device. Text on every field is 4.5:1 or better; change a field and its ink together.

## Layout

- Phone: picture, then words, then one filled button that stays at the foot.
- Laptop, and a phone on its side: picture on the left, words and the button on the right.
- Nothing sits in a box. The only solid shapes are cards: the secret card, the word, the players, the six words, and the speech bubble that says what kind of clue the lap wants.

## The secret card

`holdcard.js` draws one card with one back for everyone. Its markup, size, timing and buzz are the same for the Odd Card and a Word Holder, and nothing secret is in the page until it is held. It cross-fades; it does not flip. In a room it shrinks to a strip above the clue and the vote, so the step stays on the screen.

## Motion

Steps fade up 8px in 180ms. Scores fill in 400ms. Confetti falls once. All of it is off under reduced motion and when Animations is off.

## Title face (2026-12-25)

Titles use Ribeye, shipped in `public/fonts/`; everything else is the kit's Rubik. This replaces any earlier line here that says the game uses one face.
