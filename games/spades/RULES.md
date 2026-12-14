# Spades rules

Standard four-player partnership Spades with one 52-card deck, no jokers. Partners sit opposite each other: seats 1 and 3
are one team, seats 2 and 4 the other. In the app, you are South with the computer as North (partner), West and East.

Checked on 2026-12-13 against the Spades page on Pagat (https://www.pagat.com/auctionwhist/spades.html), the "Basic Spades for
Four Players" section, opened and read in full. What matches Pagat: the 13-card deal, the dealer rotation, one round of bids from 0
to 13 starting left of the dealer, partners' bids adding up, Nil, spades leading only once broken (or when the leader holds
only spades), follow suit, 10 points per bid trick plus 1 per overtrick, the 10-bag penalty of 100 (Pagat's 337 to 290 example is
a test), failed Nil tricks counting as bags and not towards the partner's bid, and 500 to win with the higher score winning if
both sides pass 500 together.

House rules, not from Pagat (it mentions a minus-500 loss only as an optional variant): a side at -200 or less loses the game,
and an exact tie on the deciding score means another hand. Blind Nil is NOT included (Pagat lists it as an optional extra).

## Deal and bidding

1. The dealer rotates every hand. Cards are dealt one at a time until each player has 13.
2. The player on the dealer's left bids first, then play goes clockwise. Each player bids once, from 0 to 13. Bids cannot be changed
   and nobody can pass.
3. A bid of 0 is Nil: the player says they will win no tricks. There is no Blind Nil.
4. The team's bid is the two bids added together. A Nil bid adds nothing to it.

## Play

1. The player on the dealer's left leads the first trick. After that, the winner of a trick leads the next.
2. You must follow the suit led if you can. If you cannot, you may play any card, including a spade.
3. Spades are always trumps. A trick with a spade is won by the highest spade, and otherwise by the highest card of the suit led.
   Cards rank A high down to 2.
4. A spade cannot be led until a spade has been played on an earlier trick (spades are "broken"), unless the leader holds only spades.

## Scoring a hand

- A team that wins at least as many tricks as its bid scores 10 x its bid, plus 1 for each extra trick (an overtrick, or bag).
- A team that wins fewer tricks than it bid loses 10 x its bid.
- Bags carry from hand to hand. Each time a team reaches 10 bags it loses 100 points and the count drops by 10 (bags over 10 stay).
- A Nil bidder who wins no tricks scores +100. One who wins any trick scores -100. Those tricks do not count towards the partner's
  bid, and each is a bag for the team.
- If both partners bid Nil, each is scored as a Nil on their own, and the team has no bid to make.

## Game end

- The first team to reach 500 points wins. If both teams reach 500 or more in the same hand, the higher score wins.
- A team at -200 or less loses; the other team wins. (House rule.)
- If the two scores that decide the game are exactly equal, another hand is played.

## Computer players

The computer bids by counting expected tricks (high spades, long spades, aces and kings elsewhere, short suits to ruff with) and
goes Nil on a hand that can duck every trick. In play it tries to win the tricks its team still needs as cheaply as it can,
ducks once the bid is made, covers a Nil partner, and ducks tricks itself when on Nil. It looks only at its own hand and public
information, and plays the same moves for the same seed.
