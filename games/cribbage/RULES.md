# Cribbage rules

Two-player, six-card Cribbage. Source: Pagat, "Cribbage (two players, six cards)", https://www.pagat.com/adders/crib6.html
(opened and read on 2026-12-13). Anything not in that page, or chosen differently, is labelled "House rule" below.

## Object

First to reach 121 points wins. A player need not land on 121 exactly: reaching or passing it wins at once, at any stage,
including two for his heels, the play, or the count.

## Deal and discard

- Standard 52-card deck, ace low (ace 1, J Q K 10 for counting, but runs use the order A 2 3 ... 10 J Q K).
- Each player is dealt 6 cards. Each puts 2 face down into the crib. The crib belongs to the dealer.
- The dealer changes every hand (the other player deals next).
- House rule: the first dealer comes from the game's seed, not from a cut of the deck.
- House rule: the starter is cut automatically from the stock, from the game's seed, after both players have discarded.

## Starter and his heels

The starter counts in the show for both hands and the crib, but not in the play. If it is a jack, the dealer pegs 2
("two for his heels").

## The play

- The non-dealer leads. Players take turns laying one card, announcing the count. The count must not exceed 31.
- A player who cannot play without going over 31 says go; the other player carries on laying cards if able.
- Scores in the play: 15 for 2; 31 for 2; a pair (same rank as the previous card) 2; pair royal (three of a kind) 6; double pair
  royal (four of a kind) 12; a run of three or more consecutive cards in any order scores one per card, no other card between,
  ace low only (A K Q is not a run).
- When neither player can play and the count is under 31, the last card scores 1. Reaching 31 scores 2 instead, never both.
- After a go or a 31 the count restarts at 0 and the player who did not lay the last card leads. A pair or run counts only
  within one count. A player with no cards left is skipped.
- Flushes and nobs do not score in the play.

## The show

Order: the non-dealer's hand, then the dealer's hand, then the crib. If a player reaches 121 at any step, the game ends there
and the later hands are never counted.

- Fifteens: every combination of cards that adds to 15 scores 2 (a card can be in several).
- Pairs: 2 each; three of a kind is 6; four of a kind is 12.
- Runs: one point per card in each run of three or more. Only the longest run length counts, and each way of making it counts
  (so 3 3 4 4 5 is four runs of 3).
- Flush: four hand cards of one suit score 4, and 5 if the starter matches. In the crib only a five-card flush scores (5).
  There is no flush score for three hand cards and the starter.
- His nobs: 1 for the jack of the same suit as the starter, in the hand or crib being counted.
- There is no nineteen hand: a hand that scores 0 says so.

## Not included

- Muggins is NOT included. Every hand and crib is counted automatically, and the show screen lists each score with the
  cards that make it.
- No lurch or skunk bonuses, no matches or stakes. One game to 121.
- Pegging out of turn, missed points in the play and pegs that might be moved wrongly do not arise: the game does the pegging.

## The computer

It chooses its discard by averaging the best four cards it could keep over every possible starter, adding the likely worth of
the crib when it is the dealer's and subtracting it when it is not. In the play it takes points when it can, avoids leaving
a count of 5, 10, 14 or 21 where a reply would score, and leads low. It sees only its own cards and the cards played.
It is deterministic: the same seed gives the same game.
