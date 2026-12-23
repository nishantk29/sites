# Word ladder rules

- The ladder starts on the start word and must end on the end word.
- Each step changes exactly one letter, keeping the other three in place.
- Every word must be in the word list. The game rejects anything else.
- No word may repeat on one ladder.
- Par is the fewest steps between the two words, found by a breadth-first search over the word list. Finishing in par steps is par; each extra step is +1.
- Daily: everyone gets the same pair from the UTC date. The pair is only offered when its par is between 3 and 6.
- Practice: unlimited new pairs. Practice does not change the streak.
- Undo takes back the last word. Restart clears the ladder.
- Hint follows the shortest way to the end that does not repeat a word. The first press points at the letter to change; pressing again takes the step. Every press is counted and shown with the result. If no way through is left, the game says so and the player has to undo.
- A step is made by picking a letter of the current word and choosing its new letter.
- Streak: consecutive UTC days with a solved daily, kept on this device.
- Share text gives the puzzle number, steps, par, hints and streak. It never shows a word.
