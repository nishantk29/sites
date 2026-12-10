# Clue Board rules

The code in `public/js/engine.js` follows this file, and `test/engine.test.js` covers each rule. Change them together.

## The board

- A round is a board of **6 categories with 5 clues each**. A game has **two rounds** (or one, a short game).
- Round 1 clues are worth 200, 400, 600, 800 and 1000. Round 2 doubles them: 400 to 2000. The easiest clue is on top.
- Hidden among the clues are **wager clues**: one in round 1, two in round 2 (in different categories, never on the top row). Nobody knows where.
- Players are scored one by one, or in **teams**. A team shares one score and one buzzer: anyone on the team may buzz, and a miss locks the whole team out of that clue.

## A normal clue

1. The player **in control** picks a tile. Whoever has control first is chosen at random. The Host may pick for them.
2. The clue shows on every screen. The Host reads it aloud. **Buzzers stay closed** while the Host reads.
3. The Host taps **Open buzzers**. The **first buzz wins**; later buzzes are ignored. Nobody can buzz twice on the same clue after a miss.
4. The buzzer answers out loud. The **Host judges**: right or wrong. There are no typed answers.
5. **Right**: the clue value is added, the answer is shown to everyone, and that player (or team) takes control.
6. **Wrong**: the clue value is taken away (scores may go negative), that player is locked out of this clue, and the **buzzers reopen** for everyone else. If every player has missed, the answer is shown and control stays where it was.
7. When nobody buzzes, the Host may tap **Reveal answer**. Nobody scores.

## A wager clue

Only the player in control plays it, alone. They see the category, then **wager from 5 up to their score, or the highest clue value on the board (1000 in round 1, 2000 in round 2) if that is more**. After the wager the clue shows, nobody else may buzz, and the Host judges. Right adds the wager, wrong subtracts it.

## Between rounds

When every tile is played, round 2 starts with the **lowest score in control**. If two or more players (or teams) tie for the lowest score, the one seated earliest gets control (the order they joined, or the order on the one-phone setup). After round 2 the final begins.

## The final clue

- Only players with a **positive score** play. Everyone else sits out.
- Each player makes a **secret wager from 0 up to their whole score**. A wager is locked once made, and nobody (not even the Host's screen, and not the TV) sees it until it is judged. If a player is slow, the Host can start without them: that wager is 0.
- The Host reads the category, then the clue. Players write their answer on paper.
- The Host judges players from the **lowest score up**. As each is judged their wager is revealed and added (right) or taken away (wrong).
- The Host can **set or change a player's wager** before judging starts (someone can't reach their phone, or typed the wrong amount). It must still be from $0 to that player's score. This is never secret: every phone and the TV show "The Host set Ana's wager to $500." until the end of the game. On one phone, where each player types their own wager on the Host's phone, wagers stay secret and can't be changed once locked. (Approved 2026-12-10.)
- The highest score wins. A tie is a shared win.
- If nobody ends above $0 (everyone sat out the final, or everyone lost it all), **nobody wins** (approved 2026-12-10).

## The Host

The Host runs the game and does not play. The Host can **undo** the last move, **fix a score** after a dispute, or **end the game**. In one-phone mode the phone is the Host and the Host taps which player buzzed.

## Rooms

- Players join by scanning the QR code in the lobby, opening the shared link, or typing the 6-letter code. A room holds 10 players besides the Host.
- Someone who joins after the game starts **watches**: they see the board but have no buzzer and no unit. They play from the next game.
- If the Host's phone has been away for **15 seconds**, any player can tap **Take over as Host**. The new Host judges from then on and stops playing; their score (or their team's) stays on the board. The old Host watches until the next game.
- The phone that made the room always gets its own seat back. The Host can hand the role back to anyone.
- In the lobby, anyone can leave and the Host can remove players. Mid-game, the Host can remove someone who is watching, and a player can leave once the game ends, so scores never vanish mid-game. If the Host leaves the lobby, a connected player becomes Host.
- Each phone has its own settings: animations, vibration (a buzz when the buzzers open for you or you get control of the board) and keeping the screen on.

## What each screen may see

- The **Host's console** sees the answer to the clue on screen only, and only after tapping **Peek at answer** (hidden by default so a TV never shows it by accident).
- **Player phones** and the optional **TV screen** never receive an answer until it is revealed. They never receive the question of a wager clue before the wager, or another player's final wager before it is judged.
- The starter clue file is public (only a Host's device fetches it). The server keeps the whole board of a running room. Its payloads are tested for leaks.
- `GET /api/fresh` is public too, and it returns the fresh categories **with their answers**, so anyone who opens that address can read them. This is accepted (approved 2026-12-10): fresh clues come from a public trivia site anyway, the Host's device has to download them before a game, and a player who looks them up is only cheating at a party game. Room payloads still never carry an unrevealed answer.

## Fresh questions

The Host's pool may include extra `Fresh:` categories loaded from a live source (see README). They play exactly like starter categories (5 clues, easiest first) and can be switched off on the **Edit clues** screen. They are optional: with no connection, or if the source is slow or down, the game uses the built-in set and plays the same. They hold answers, so only the Host's device and the server see them before a clue is revealed.
