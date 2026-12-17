# Waystone rules

The single source of truth: `public/js/engine.js` and `test/engine.test.js` follow this file.

## Players and cards

- 3 or 4 players. Pass one phone, or play against two or three computers.
- 61 resource cards: Clay 11, Pine 11, Fleece 14, Barley 12, Iron 13. Spent and discarded cards go to a discard pile, which is shuffled into a new deck when the deck runs out.
- 34 building cards: 10 Trails, 11 Hamlets, 5 Towns, 8 Guards. Five lie face up as the market; a built card is replaced from the building deck.
- 4 Capitals, kept apart from the deck.
- 7 events: Good harvest, Market fair, Royal grant, Alms, and Bandits three times.

## Setup

Each player takes one Hamlet and one Trail (out of the building deck) and two resource cards. The rest is shuffled.

## A turn

1. Harvest: every player draws one resource card. The player whose turn it is draws one more for each Town and two more for each Capital.
2. Act, in any order, as often as the cards allow:
   - Build a card from the market (or a Capital) by paying its cost.
   - Swap once per turn with one other player: offer one card for one card of a type you name. They accept or decline. If they accept, they also draw one bonus card.
   - Trade with the bank once per turn: give several cards of one type for one card of another. The rate comes from your Trails: 1 Trail 4 for 1, 2 Trails 3 for 1, 3 Trails 2 for 1, 4 or more 1 for 1.
3. End the turn.

## Costs

- Trail: clay and pine.
- Hamlet: clay, pine, fleece and barley. Worth 1 point. Building one draws an event.
- Town: 2 barley and 3 iron, built on one of your Hamlets. Worth 2 points.
- Capital: 3 fleece and 1 iron, built on one of your Towns. Worth 3 points.
- Guard: fleece, barley and iron. Each Guard raises your hand limit (7) by one.

## Banners (2 points each)

- Longest trail: the first player with 3 Trails. It moves to anyone who gets strictly more Trails than its holder.
- Strongest watch: the first player with 2 Guards. It moves to anyone who gets strictly more Guards than its holder.

## Events (drawn when a Hamlet is built; the event deck is reshuffled when used up)

- Good harvest: every player draws one card.
- Market fair: the builder draws two cards.
- Royal grant: the player or players with the fewest points draw two cards each.
- Alms: if not everyone is level, each player with the most points gives one card of their choice to the player with the fewest (ties for fewest: the first of them in turn order from the builder).
- Bandits (three of these): every player holding more cards than their hand limit discards half, rounded down, choosing which. Computers choose at once.

## Winning

The first player to have 7 or more points on their own turn wins at once. Points: Hamlets, Towns, Capitals and banners. As a safety stop, a game that reaches 400 turns goes to the player with the most points.
