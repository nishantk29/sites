# Top Rung rules

The code in `public/js/engine.js` follows this file, and `test/engine.test.js` covers each rule. Change them together.

## The board

- A board is **six ladders** (categories) of **five rungs** (questions), easiest at the bottom. A game has **one board** or **two**.
- Rungs are worth 1, 2, 3, 4 and 5 points. The second board doubles them.
- Players score one by one, or in **teams**. A team shares one pot and one score.

## A turn

1. The first turn goes to a random player. Turns then pass in the order people joined.
2. The player whose turn it is picks a ladder. Only its next rung can be played. The Host may pick for them.
3. The Host reads the question and judges the answer out loud. There are no typed answers.
4. **Right**: the rung's points go into the player's **pot**. They choose to **Bank** (the pot is added to their score and the turn ends) or **Climb** (the next rung of the same ladder, with the pot at risk). When the ladder has no rung left, the pot banks itself.
5. **The top rung** doubles the whole pot as it banks.
6. **Wrong**: the pot is lost to them, and the buzzers open for everyone else at once. The first to buzz answers. Right: they score the pot plus the rung. Wrong: they are locked out of that question and the buzzers reopen. When nobody is left, or the Host taps **Reveal answer**, nobody scores. No score ever goes down by playing.
7. Either way the question is used up, and the Host taps **Next turn**.

## Rounds and the end

- With two boards, the second starts with the **lowest score** (ties: the one who joined first).
- The game ends when every rung is used. The highest score wins.
- **Tie-break**: if two or more share the top score, they get one question from the tie-break list. The Host reads it, then opens the buzzers. The first right answer wins by 1 point. A miss locks that player out. If all miss, or the Host taps **Share the win**, the win is shared.
- If nobody scored, nobody wins.

## The Host

The Host runs the game and does not play. The Host can **undo** the last move, **fix a score** after a dispute, or **end the game**. In one-phone mode the phone is the Host and the Host taps which player buzzed.

## Rooms

- Players join by scanning the QR code in the lobby, opening the shared link, or typing the 6-letter code. A room holds 10 players besides the Host.
- Someone who joins after the game starts **watches** and plays from the next game.
- If the Host's phone has been away for **15 seconds**, any player can tap **Take over as Host**. The new Host judges from then on and stops playing; their score stays on the board.
- The phone that made the room always gets its own seat back. The Host can hand the role back to anyone.
- In the lobby, anyone can leave and the Host can remove players. Mid-game, the Host can remove someone who is watching, and a player can leave once the game ends. If the Host leaves the lobby, a connected player becomes Host.
- Each phone has its own settings: animations, vibration and keeping the screen on.
- A room left over from the game's earlier rules opens in the lobby.

## What each screen may see

- The **Host** sees the answer to the question on screen only, and only after tapping **Peek at answer**.
- **Player phones** and the **TV screen** never receive an answer until it is revealed, or a question from a rung nobody has climbed to. They do not receive a tie-break question before the Host opens the buzzers.
- The starter question file is public (only a Host's device fetches it). The server keeps the whole board of a running room.
- `GET /api/fresh` is public and returns the fresh categories with their answers. This is accepted (approved 2026-12-10).

## Fresh questions

The Host's pool may include extra `Fresh:` categories loaded from a live source (see README). They play like starter categories and can be switched off on the **Edit questions** screen. They are optional.
