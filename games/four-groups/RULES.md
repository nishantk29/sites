# Four groups rules

A puzzle is sixteen words. They split into four groups of four, and the words in a group share a category (for example "Types of pasta", "Words before BALL" or "Hidden body parts"). You find the groups by choosing four words at a time.

Each group has a level: Easy, Medium, Hard or Tricky. The level is shown by a colour, its name and a shape (circle, square, triangle, diamond), never by colour alone. Every puzzle has one group of each level.

Tap words to pick them (at most four). Try these four checks the pick:

- All four share a group: the group is revealed with its level and its category name, and moves to the top.
- Otherwise it is a mistake. You are allowed four mistakes. If three of the four belong to one group the game says "One away". Trying the exact same four again is not a mistake; the game says you already tried them.
- When three groups are found, the last four words are shown as the last group without a guess.
- Four mistakes end the game: the groups you missed are revealed in level order.

Shuffle mixes the order of the words left. Clear picks empties your pick. Neither costs a mistake.

Every puzzle is built from four categories in the bank (`public/js/bank.js`), one per level, in the order listed in `public/js/puzzles.js`. The game chooses four words from each category. A word is never chosen if it also fits another group of the same puzzle, using the category lists, the per-word tags and the hidden-word rules, and a solver checks each puzzle has exactly one way to split the sixteen words. The bank has more than 150 categories and the puzzle list more than 100 puzzles, all written by hand for this game.

The daily puzzle is picked from the UTC date: puzzle number 1 is 2026-12-13 and the list repeats after it runs out, with different words each time round. Practice picks a puzzle at random. Your game is saved on this device after every move.

A solved daily adds to the local streak (days in a row). A lost daily does not, and practice never changes it. Share text gives the puzzle number, the mistakes and one row of tier letters (E, M, H, T) per guess. It never shows a word or a category.
