# Voice guide

How every page, game and site in this repo should read. One copy, used by every agent. If a rule here is wrong, fix it here in a PR.

The short version: write the way a friend who knows the subject explains it. Warm, plain and easy to read. Say it, then stop.

## The voice

- **Talk to the player.** Use "you" for the person holding the phone and "the next player" or a name for anyone else. Not "the user" or "one".
- **Plain words.** "Pick", not "select". "Start", not "initiate". "Lose a life", not "a life is deducted". If a ten-year-old at the table would ask what a word means, use a different word.
- **Sentences that flow.** Join facts that belong together and vary the length. A run of clipped sentences reads as machine-written. If a long sentence is hard to follow, split it. When two versions work, take the easier one. A page of rules should fit on a phone screen without scrolling more than once.
- **Active voice.** Say who does it. "The referee taps **Good word**", not "Good word is tapped".
- **Warm, not cute.** A little personality is fine on a home page or a win screen. Rules, errors and anything about money, data or deleting stay straight. No jokes in an error.
- **Sound like a person.** Read it out loud. If you wouldn't say it at a table, rewrite it.

## How to play pages

Every game's How to play follows the same shape, so players learn it once.

1. **The goal, in one line.** What wins. "Be the last player with a life left."
2. **Who does what.** Who holds the phone, who is the host or referee, whether the phone gets passed around.
3. **Numbered steps** for one turn or round, in the order they happen. One action per step. Button names in bold.
4. **One short example** with real words, names or numbers. "The category is Animals and the letter is T. You say tiger, so the next player needs an animal that starts with R."
5. **How it ends**, if the steps didn't already say.

Leave out what the screen already makes obvious, and edge cases a group would settle by talking. The full rules live in each game's `RULES.md`; the How to play page is the version you read out loud before the first round.

Check the rules against the game itself (the engine and a real playthrough), not against the old text.

## Naming buttons and screens

- In running text, put a button's name in bold, exactly as it appears on the button: "Tap **Good word**." On a page with no bold, use the name in sentence case and say it's a button: "tap the Good word button".
- Never use a button name as a noun on its own. Not "Not a word costs a life". Say what happens: "If the referee taps **Not a word**, you lose a life."
- Name screens the way their heading reads: "the **How to play** page", "the lobby".
- Use one name for one thing everywhere. If the button says **Start game**, the rules say **Start game**, not "Begin".

## Buttons and labels

- A button says what happens when you press it: a verb and, if needed, an object. **Start game**, **Add player**, **Reveal role**, **Play again**. Not **OK**, **Submit**, **Yes** or **Continue** when a clearer verb exists.
- Keep labels to one to three words.
- Field labels are nouns that sit above the field: "Category", "Seconds per turn". A placeholder is an example, not the label.
- A destructive button names what it destroys: **End game**, **Delete list**. Its confirm message says what you lose: "End this game? Scores will be lost."

## Errors, empty states and confirmations

- **Errors** say what went wrong and how to fix it, without blaming anyone. "Two players have the same name. Change one of them." Not "Invalid input". Don't guess a cause the app can't know.
- **Empty states** say why it's empty and what to do next. "No saved questions yet. Tap **Keep** on a question to save it here."
- **Loading** names the real thing: "Joining the room…". Never fake progress.
- **Success** is short. Say what happened only when it changes what you do next.
- **404 pages** say the page isn't here and give one way back, named by where it goes: "Back to Last Letter".

## Numbers, dates and times

- Numbers as digits in the interface ("3 lives", "5 to 10 players"). Spell out one to nine only inside running sentences in rules and prose, where digits look like a form.
- Ranges with "to", not a dash: "2 to 8 players".
- Times in 12-hour form with am/pm and, on sites with live data, the time zone: "7:42 pm ET".
- Money with the symbol and no trailing zeros for whole amounts: "$40", "$12.50".

## Capitals, bold and punctuation

- **Bold is for headings and the thing to tap**, such as a button's name in a How to play step. Don't bold for emphasis.

- **Sentence case everywhere**: headings, buttons, labels, tabs, menus. Capitalize only the first word and proper names. "How to play", not "How To Play".
- **Never all caps**, in the text or by CSS (`text-transform: uppercase`). Not for labels, badges or emphasis.
- Proper names keep their capitals: game names (Last Letter, The Odd Card), role names that the game treats as titles (the Host, Merlin, the Odd Card), places and people.
- **No em dashes.** Use a full stop, a comma, a colon or brackets. If a dash really helps, use a spaced hyphen ( - ). No en dashes for ranges either; write "to".
- Straight or curly quotes are both fine; be consistent within a page.
- No exclamation marks in rules, errors or buttons. At most one on a win screen.
- No trailing full stop on buttons, labels, headings or one-word list items. Full sentences end with one.

## What to leave out

These read as filler or as machine-written. Cut them.

- Openers and fluff: "Welcome to…", "Get ready to…", "Simply…", "Just…", "Easily…", "Seamlessly…", "It's that simple."
- Marketing words: "streamline", "empower", "supercharge", "elevate", "unlock", "immersive", "ultimate", "world-class", "cutting-edge", "next-level", "game-changer", "experience" as a verb or as a vague noun.
- Rhythm tricks: "Not X. Y.", "No X. Just Y.", lists of three for the sake of three, a clever line that closes a paragraph or card.
- Slogans and labels in front of a sentence ("The idea: …"). Say the thing.
- Pages describing themselves: how a picture moves, "in plain words", "open one to read more". Keep the facts, sources and safety notices.
- Technical details such as which company runs a search. They go on the privacy page.
- Calling something "theater".
- Hedges and padding: "Please note that", "In order to", "It's important to", "feel free to", "at this time".
- Labels above headings (eyebrows and kickers), numbered section labels, and headings that are full sentences at display size.
- Emoji and symbols used as words or icons in text.
- Repeating the heading in the first sentence under it.

## Before you ship text

- Read each screen in context, in the order a player meets it, at phone size and at laptop size.
- Read the How to play page out loud. Could a new player start the first round from it?
- Check every rule against the engine and a real playthrough.
- Check that every button named in the text exists with that exact name.
- Check long player names and the longest values (8 players, 20 seconds) don't break a line badly.
- Run the design detector (`node scripts/check-impeccable.mjs <app>`); it flags marketing buzzwords, em-dash overuse, aphorism cadence and kicker labels.
- Rebuild the app's service-worker stamp if you changed anything in `public/` and the app still commits its stamp (build-time-stamped games need nothing).

## Examples

| Before | After |
| --- | --- |
| Running out of time, Not a word or Already said costs a life, and the letter stays the same. | If time runs out, or the referee taps **Not a word** or **Already said**, you lose a life. The next player gets the same letter. |
| The referee taps Good word, then the last letter of your word. That letter is the next one. | If the word counts, the referee taps **Good word**, then taps its last letter. That is the next player's letter. |
| A word chain for the car. Say it out loud. | A word game for the car. Each word starts with the last letter of the one before. |
| Up to 8 players. | Up to 8 players can play. |
