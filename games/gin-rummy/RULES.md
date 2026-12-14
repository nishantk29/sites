# Gin Rummy rules

Standard two-player Gin Rummy with one 52-card deck, no jokers. You play the computer, or two people pass the phone.

Checked on 2026-12-13 against the Gin Rummy page on Pagat (https://www.pagat.com/rummy/ginrummy.html), opened and read in full.
What matches Pagat: 10 cards each and a turned-up card; the non-dealer is offered the upcard first, then the dealer, and if both
decline the non-dealer draws from the stock; a turn is draw then discard, and a card taken from the discard pile cannot be thrown
straight back; sets of 3 or 4 of a rank, runs of 3 or more in a suit with the ace low only; face cards 10, ace 1; knocking with 10
or less deadwood; gin means no deadwood; the knocker's opponent may lay off onto the knocker's melds unless it was gin; a knock
that does not beat the opponent is an undercut; when the stock is down to 2 cards and the player who just drew discards without
knocking, the deal is cancelled with no score and the same dealer deals again; the winner of a hand deals next; play to 100.

Variations Pagat lists, chosen here: a gin bonus of 25 and an undercut bonus of 25 ("all three bonuses at 25"; Pagat's
main text has 20 and 10). The game bonus is 100, doubled to 200 if the loser never scored, and each player adds 20 for every hand
won (the line, or box, bonus). Line bonuses do not count towards the 100 needed to win. The app shows both final totals and the
difference.

House choices, not from Pagat: the app does not offer the "take the third-last discard to go out" option, so the deal is simply
cancelled at 2 cards. Big gin (11 cards all in melds) is just gin: you discard one card and knock. Oklahoma Gin and Hollywood
scoring are not included.

## Deal and the first card

1. The dealer gives 10 cards to each player, turns up the next card, and leaves the other 31 as the stock.
2. The non-dealer may take the turned-up card. If they pass, the dealer may take it. If both pass, the card goes on the
   discard pile and the non-dealer must draw from the stock.
3. Whoever took the card then discards, and play passes to the other player.

## A turn

1. Draw the top card of the stock or the top of the discard pile.
2. Then discard one card. If you took it from the discard pile you cannot discard that same card.
3. Or knock: discard one card face down, and if your remaining 10 cards have 10 or less deadwood, show your hand.

Melds: a set is 3 or 4 cards of the same rank. A run is 3 or more cards in sequence in one suit; the ace is low, so A-2-3 is a
run and Q-K-A is not. A card can belong to one meld only. Deadwood is the cards that are in no meld, counted at face value
(ace 1, face cards 10). The app always arranges your hand to leave the fewest deadwood points.

## Laying off

If the knocker did not go gin, the other player may add their deadwood cards to the knocker's melds: a fourth card to a set, or a
card at either end of a run. They may not add to the knocker's deadwood, and the knocker never lays off onto their opponent's
melds. After laying off, the other player's remaining deadwood is what counts.

## Scoring a hand

- Knock: if the knocker's deadwood is lower, the knocker scores the difference.
- Gin: 25 bonus plus the opponent's deadwood (gin cannot be undercut and there is no laying off).
- Undercut: if the knocker's deadwood is equal to or higher than the opponent's (after laying off), the opponent scores the
  difference plus 25.
- Draw: if the stock is down to 2 cards after a discard (no knock), nobody scores and the same dealer deals again.

## Game end

The first player to reach 100 points wins. They get a 100 game bonus (200 if the other player scored nothing). Each player
then adds 20 for each hand they won. The higher total is the final score, shown with the difference.

## Computer player

The computer arranges its hand for the fewest deadwood points. It takes the discard only if the card joins a meld (or makes
gin), otherwise draws from the stock. It discards the card that leaves the least deadwood, keeps pairs and near-runs, counts
cards already on the discard pile when judging whether a partner card can still arrive, and avoids throwing what you have
been picking up. It always goes gin when it can, knocks at 3 or less, at 6 or less once the stock is under 27 cards, and at 10
or less once the stock is under 15. It lays off every card it can. It looks only at its own hand and public information, and
plays the same moves for the same seed.
