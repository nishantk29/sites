# Gather rules

Gather is the name shown to players; the folder and the address (fourgroups.hatethespurs.com) keep their old names.

A puzzle is eighteen words in four sets. The words in a set share something ("Types of pasta", "Words before BALL", "Hidden body parts"). A set holds three to six words, and the player is not told how many.

- Pick two or more words and link them. Each try is judged at once.
- All in one set, and that is the whole set: it is named. This counts as a link.
- All in one set, with more still loose: they stay together as one bunch. This counts as a link. A later try can add loose words to that bunch.
- Not all in one set: a miss, and nothing moves. Four misses end the game. If all but one of three or more belong together, the game says so. Trying the same pick again costs nothing.
- When three sets are named, the fourth is shown without another try.
- Score: links used (par 4, one per set) and misses. Fewer is better.

Shuffle mixes the loose words. Clear empties the pick. Neither costs anything.

Every puzzle is built from four categories in the bank (`public/js/bank.js`), in the order listed in `public/js/puzzles.js`. The seed chooses the four set sizes and the words. A word is never chosen if it also fits another category of the same puzzle, so there is exactly one right answer. The bank has more than 150 categories and the puzzle list more than 100 puzzles, all written by hand for this game.

The daily puzzle is picked from the UTC date: puzzle number 1 is 2026-12-13 and the list repeats after it runs out, with different words each time round. Practice picks a puzzle at random. Your game is saved on this device after every try. A game saved on the earlier four-by-four board still opens with its own words and keeps its score.

A solved daily adds to the local streak (days in a row). A lost daily does not, and practice never changes it. Share text gives the puzzle number, links, misses and one letter per try. It never shows a word or a category.
