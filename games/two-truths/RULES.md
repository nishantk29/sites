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

## Playing on everyone's phones

Play on everyone’s phones makes a room. Everyone else joins with its six-letter code, the QR code or the link, and types a name of up to 16 characters. The Host picks the discussion time and the rotations in the room. A room needs 3 to 10 people, and turns go in the order people joined.

1. The storyteller sees the prompt and marks which statement is the lie on their own phone. Only that phone knows the lie until the answer shows. Typing the three statements is optional, up to 100 characters each; typed statements show on every phone.
2. The storyteller taps Start the timer. Every phone shows the same clock, kept by the server, so a phone that sleeps shows the right time when it wakes.
3. Voting opens when the timer reaches zero or anyone taps Ready to vote. Each guesser votes on their own phone and can change their vote until the answer shows. Each phone sees only its own vote and who has voted.
4. The answer shows by itself once every guesser has voted. The storyteller or the Host can show it sooner; anyone who has not voted gets no point that round.
5. Scoring is the same as on one phone: each right guess gets 1 point, and the storyteller gets 1 point for each wrong guess. A guesser who did not vote does not count as a wrong guess.
6. If two phones tap Next round at once, the game moves on by one round, not two.
7. People can join during a game. They vote from the next vote and get one turn to tell before the game ends. Someone who joins after the last round watches the standings until the Host starts again.
8. Anyone can leave, and the Host can remove someone. A player who leaves loses their turns and their vote; if they were telling, the next storyteller starts. If fewer than 2 people are left, the game ends with the standings. If the Host's phone is away for 15 seconds, someone else can take over as Host.
9. Ending the game (Host only) takes everyone back to the room, where the Host can change the time or the rotations.

Rooms need an internet connection. The single-phone game works offline.

## Final standings

1. The players are listed from the highest score down.
2. Players with the same score share a place. If two players share first place, both are first, and the next player is third.
3. The winner line names the winner: "Ana wins with 7 points." If there is a tie for first, it says so: "Ana and Ben tie for the win with 7 points."
4. The game does not store anything. Ending a game or reloading the page starts again from the home screen.
