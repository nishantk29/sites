# Rent Day rules

The code in `public/js/engine.js` and its tests follow this file. Board data (names, prices, rents, cards) is in `public/js/board-data.js`.

## Setup
- 2 to 6 players. Each seat is a person or a computer. Nothing is hidden, so there is no curtain.
- Everyone starts with 1500, on Rent Day. Seats play in order.
- 28 spaces on a ring: Rent Day, Lockup, Common and Sent Down at the corners; 16 streets in six colour sets (A to F), two tram stops, the Gas Works, two Fortune spaces, two Town Hall spaces and the Rates Bill.

## A turn
1. Roll two dice and move clockwise. Passing or landing on Rent Day pays 200.
2. Resolve the space:
   - Unowned property: buy it at its price, or turn it down and it is auctioned. With less cash than the price, it is auctioned straight away.
   - Owned by another player and not mortgaged: pay rent.
   - Rates Bill: pay 100 to the bank. Fortune or Town Hall: draw a card (texts in `board-data.js`). Sent Down: go to the Lockup.
3. Build (optional), then end the turn. Building is also allowed before the roll.
4. Doubles give another roll. Three doubles in a row send you to the Lockup instead of moving.

## Rent
- Street: the rent for its house count (0 to 4, then a hotel). A full set with no houses pays double the plain rent.
- Tram stop: 40, or 100 if the owner has both. Gas Works: ten times the dice just rolled.
- Mortgaged property pays no rent.

## Building
- Needs a full set with nothing mortgaged. One house at a time, evenly across the set (no street more than one level above the lowest). Five levels: four houses, then a hotel. The house price depends on the set. There is no limit on how many houses exist.

## Auctions
- Everyone still in the game may bid, starting with the player after the one who turned it down. A bid goes up by at least 10. Folding is final for that auction. The last bidder standing pays their bid. If nobody bids it stays unowned.

## Lockup
- Sent there by Sent Down, three doubles or a card. On your turn you may pay 50 (then roll normally), use an Out of Lockup card, or roll for doubles: doubles let you out and you move that roll (no extra roll). After three failed tries you pay 50 and move.

## Debts
- Any payment you cannot cover from cash first sells houses (highest first, for half their cost) and then mortgages property (least useful first, for half its price). If that still falls short you are bankrupt: your cash and property go to who you owed (the property stays mortgaged), or back to the bank. A mortgaged property can be paid off for its mortgage value plus 10%.

## Ending
- Quick game: after the chosen number of rounds (15) the richest player wins.
- Full game: until one player is left, or the round cap (60), then the richest wins.
- Richest means cash plus property at price (half if mortgaged) plus houses at cost. Ties share the win.

## Not in this version
- Trading between players.
