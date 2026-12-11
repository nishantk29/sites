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

Decks last for the current game. Starting a new game from the start screen shuffles fresh decks. Menu, then New round, shuffles the current level's deck again with the same people and settings.

Changing the crowd in Settings starts a fresh deck for that crowd. Changing the level in Settings shows that level's current card at once.

A saved game is kept on this phone for 12 hours. Reloading or leaving brings it back with Resume game: the crowd, the level, the place in each deck, the card on screen, the names and the people.

## Keep and saved questions

Keep marks the card on screen as a favorite. Tap Kept again to take it off the list.

Saved questions lists every kept question with its crowd and level. Remove takes one off the list.

Favorites are stored in this phone's local storage. If storage is blocked or missing, the game still works, and Keep says that favorites cannot be saved right now.

## Pick someone

Pick someone chooses one name at random from the names list. With no names, it picks Player 1 up to the number of people at the table. It never names the same person twice running, while there is anyone else to name.

## Playing on everyone's phones

Play on everyone’s phones makes a room. Everyone else joins with its six-letter code, the QR code or the link, and types a name. The Host picks the crowd and the starting level in the room.

- Every phone shows the same card. Anyone can tap Next question or Pass. If two phones tap at once on the same card, the table moves on by one card, not two.
- Pick someone chooses one person in the room at random, never the same one twice running. Every phone shows who, and the picked phone buzzes if vibration is on.
- Menu, then Settings, sets the crowd and level for the next game (the room keeps its deck until then). Menu, then New round, is the Host's: a fresh shuffle of the current level.
- Only the Host changes the level. Every phone switches to the new level's card.
- Keep and Saved questions stay on each phone.
- People can join at any time and see the current card straight away. Anyone can leave, and the Host can remove someone. If the Host's phone is away for 15 seconds, someone else can take over as Host.
- Ending the game (Host only) takes everyone back to the room, where the Host can pick a new crowd or level.

Rooms need an internet connection. The single-phone game works offline.

## Offline

Once the game has loaded, it works with no signal.

## Editing the questions

Questions live in `public/js/cards.js`. A saved favorite points to a question by its crowd, level and position in that level's list. So add new questions at the end of a list, and never reorder or remove a question in the middle of one. Removing one would make a saved favorite point at a different question. If a question must go, replace its text in place.
