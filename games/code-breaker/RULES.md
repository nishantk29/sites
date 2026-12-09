# Code Breaker rules

These rules are the single source of truth. `public/js/engine.js` and `test/engine.test.js` follow this file.

## Setup

1. One player, one phone. There is no daily puzzle, no streak and no timer: play any time, as many cases as you like.
2. Pick a rank. Each rank sets the slots, the symbols in play, whether a symbol may repeat, and the guess limit.

| Rank | Level | Slots | Symbols | Repeats | Guesses |
| --- | --- | --- | --- | --- | --- |
| Rookie | Easy | 4 | 6 | no | 10 |
| Detective | Medium | 4 | 6 | yes | 10 |
| Inspector | Hard | 4 | 8 | yes | 10 |
| Mastermind | Expert | 5 | 8 | yes | 12 |

3. The default rank is Detective. The last rank you chose is remembered on this device.
4. The game deals a secret code of symbols (pegs) and a vault dossier (a codename and a short brief). There are eight pegs, each with its own colour, letter and shape: Ruby R circle, Blue B square, Green G triangle, Yellow Y diamond, Purple P hexagon, Amber A star, Teal T cross, Pink M pentagon. A rank uses the first 6 or 8 of them.

## Guessing

1. Fill every slot of the row, then tap **Check guess**. A guess needs exactly as many pegs as the rank has slots, and every peg must belong to the rank.
2. On Rookie a guess may not repeat a peg. The other ranks allow repeats.
3. Each guess gets feedback: one exact for every peg that is the right symbol in the right slot, and one misplaced for every other peg that is a right symbol in the wrong slot. Matches are paired one for one, so a symbol the code holds twice earns at most two feedback pegs however often you guess it. Feedback never says which peg earned it.
4. The case is won when every slot is exact. It is lost when the guess limit is used up without a win. A closed case accepts no more guesses.

## Hints

1. Up to 3 hints per case. A hint is optional, is counted in the case file, and never costs anything.
2. A hint either rules out one symbol that is not in the code (and not already ruled out), or reveals one slot that is not yet confirmed. Hints alternate, starting with ruling out a symbol; when one kind has nothing left the other is used. If neither can be given, the game says so and the hint is not spent.
3. A revealed slot is locked into the row and cannot be changed.

## Fresh cases

1. The game remembers the codes and dossiers you played in the last 4 hours on this device, and does not deal them again. If every code in a rank was played inside that window, the one played longest ago comes back.
2. Your case in progress is saved on this device. Going home never loses it: you can resume it or start a new case.

## Case file

1. During play and in the final reveal the case file lists every step in order: the case opening, each guess with its feedback and a plain-language deduction, each hint, and the ending.
2. After each step it states how many codes still fit all the clues known so far.
3. On a win it states how many guesses (and hints) it took; on a loss it reveals the code.
