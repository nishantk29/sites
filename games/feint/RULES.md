# Feint rules

Feint is a bluffing card game for 2 to 6 players. The mechanics are the familiar kind for this style of game; the names, art and wording are our own.

## Setup
- The deck has 15 cards: five roles (Patron, Shade, Corsair, Fence, Warden), three copies of each. Shuffle and deal 2 face down to every player. The rest is the deck.
- Every player starts with 2 coins. A seeded shuffle picks who goes first.

## A turn
The turn player picks one action. With 10 or more coins they must Ouster.

| Action | Needs | Effect | Blocked by |
| --- | --- | --- | --- |
| Income | nothing | take 1 coin | nothing |
| Aid | nothing | take 2 coins | anyone claiming Patron |
| Ouster | 7 coins | a chosen player loses a card | nothing |
| Levy | claim Patron | take 3 coins | nothing |
| Strike | claim Shade, pay 3 coins | a chosen player loses a card | the target claiming Warden |
| Raid | claim Corsair | take up to 2 coins from a chosen player who has coins | the target claiming Corsair or Fence |
| Swap | claim Fence | draw 2 from the deck, keep as many cards as you had, return the rest and shuffle | nothing |

## Claims and challenges
- A claim may be a bluff. After a role is claimed, each other living player in seat order may challenge it, or let it stand.
- Challenged and honest: the claimer shows the card, shuffles it into the deck and draws a replacement. The challenger loses a card. The action carries on.
- Challenged and bluffing: the claimer loses a card and the action fails. A failed Strike returns its 3 coins.
- Blocks: after an action's claim stands, the players who may block (see the table) may claim a role to stop it, in seat order. A block is a claim and can be challenged by anyone else. If the block stands the action fails (a Strike's 3 coins stay spent). If the blocker is caught bluffing, they lose a card and the action goes ahead with no further block.
- A player who loses a challenge and is also the target of a Strike still faces the Strike, and may then block it.

## Losing cards and winning
- Losing a card means turning one face up (the player chooses; with one card, or two of the same, there is no choice). A player with no cards is out and their coins go back to the bank.
- The last player holding a card wins.

## Differences you may notice
- Everyone starts with 2 coins, including in a 2-player game.
- A Raid needs a target with at least 1 coin.
- Challenges are answered one player at a time in seat order, not all at once.

## Computers
Easy, Medium and Hard see only their own cards and what is public. Each guesses what the others hold from the claims they have made, then Medium and Hard search possible deals. See `public/js/ai.js`.
