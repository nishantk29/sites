# Table Questions rules

Table Questions is a set of conversation cards for a family dinner or a dinner with friends. It works for 2 to 12 people with one phone in the middle of the table. Nobody scores and nobody wins.

## Start

Pick a crowd: Family or Friends.

Pick a level: Warm-up, Stories, Deeper, Silly, or Mix. Mix draws from all four levels of the chosen crowd.

Enter how many people are at the table, from 2 to 12. Names are optional. If you enter one or more names, Pick someone chooses from those names and the count is ignored.

Names are remembered on this phone only. Tap Start to begin.

## Cards

Each card shows one question, and the question is the biggest thing on the screen.

Family questions are safe for children and grandparents. Friends questions may be a little cheeky, but they are never explicit.

Each crowd has at least 25 questions in each level. Mix draws from all four levels for that crowd, so it has at least 100. No question appears twice.

## Drawing

Cards come in a shuffled order. No card repeats until every card in that deck has been shown.

When a deck is used up, it is shuffled again, and the first card of the new round is never the card that was on screen last.

Next question shows the next card in the deck.

Pass skips the card on screen and puts it at the bottom of the deck, so it comes back only after the rest of the deck has been shown. Passing the last card of a round does the same thing and starts a new shuffle.

## Levels

Each level keeps its own deck and its own place in it. Changing level shows that level's current card, and switching back picks up where you left off.

Changing level never changes the place in any other level's deck.

Decks last for the current game. Starting a new game from the start screen shuffles fresh decks.

## Keep and saved questions

Keep marks the card on screen as a favourite. Tap Kept again to take it off the list.

Saved questions lists every kept question with its crowd and level. Remove takes one off the list.

Favourites are stored in this phone's local storage. If storage is blocked or missing, the game still works, and Keep says that favourites cannot be saved right now.

## Pick someone

Pick someone chooses one name at random from the names list. With no names, it picks Player 1 up to the number of people at the table.

## Offline

Once the game has loaded, it works with no signal.

## Editing the questions

Questions live in `public/js/cards.js`. A saved favourite points to a question by its crowd, level and position in that level's list. So add new questions at the end of a list, and never reorder or remove a question in the middle of one. Removing one would make a saved favourite point at a different question. If a question must go, replace its text in place.
