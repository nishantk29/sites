# Two Truths rules

These rules are the single source of truth. `public/js/engine.js` and `test/engine.test.js` follow this file.

## Setup

1. Between 3 and 10 people play, all on one phone.
2. Names are entered in the order people take turns. Names are trimmed, may be up to 20 characters, and must be different from each other, ignoring capitals.
3. Players choose the discussion time: 1 minute, 90 seconds or 2 minutes. The default is 90 seconds.
4. Players choose whether everyone tells once or twice (one or two rotations). The default is once.
5. A game has as many rounds as players times rotations.

## Each round

1. The storyteller is the next person in the order. The first round is the first person entered, and the order then repeats.
2. The phone shows a prompt card, drawn from a deck of about 60 prompts in six categories. The storyteller says three statements out loud, one of them a lie, in any order.
3. The storyteller taps **Start the timer**. The timer counts down from the chosen time.
4. The table asks questions. The round ends when the timer reaches zero, or sooner when someone taps **Ready to vote**.
5. Every other player says out loud which statement they think is the lie. The storyteller says which statement was the lie.
6. The person holding the phone taps how many guessers guessed right. The number is from 0 up to the number of guessers.
7. If the number is more than 0, the phone asks who guessed right. Tap exactly that many names. Names cannot be picked more than once.
8. Scoring: each right guesser gets 1 point. The storyteller gets 1 point for each wrong guesser.
9. The round summary shows what each person gained and their total. Then the next round starts, or the final standings if this was the last round.

## Prompts

1. Tapping **Skip prompt** draws another prompt and never shows a prompt that is still in the current pass.
2. When every prompt has been used, the deck reshuffles. The first prompt after a reshuffle is never the one that was just on screen.
3. Skipping is only available while the storyteller is reading the prompt.

## Final standings

1. The players are listed from the highest score down.
2. Players with the same score share a place. If two players share first place, both are first, and the next player is third.
3. The winner line names the winner: "Ana wins with 7 points." If there is a tie for first, it says so: "Ana and Ben tie for the win with 7 points."
4. The game does not store anything. Ending a game or reloading the page starts again from the home screen.
