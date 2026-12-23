// What just happened, in one plain line per event. Built from the move and the state before and after it, and only from
// what the whole table can see: nobody's hand is ever named.
import { actorOf, fullColours } from './engine.js';
import { ACTION_NAMES } from './cards-data.js';

const subject = (name, mine, theirs) => (name === 'You' ? `You ${mine}` : `${name} ${theirs}`);
const who = (name) => (name === 'You' ? 'you' : name);
const coins = (n) => `${n} ${n === 1 ? 'coin' : 'coins'}`;
const owner = (name) => (name === 'You' ? 'your' : `${name}'s`);
const cardIn = (p, id) => p.hand.find((c) => c.id === id) ?? p.bank.find((c) => c.id === id) ?? p.pieces.find((x) => x.card.id === id)?.card;

export function tell(before, move, after, { card: cardName, set: setName }) {
  const seat = actorOf(before);
  const actor = before.players[seat];
  const me = actor.name;
  const lines = [];
  const card = move.id ? cardIn(actor, move.id) : null;
  switch (move.type) {
    case 'bank': lines.push(`${subject(me, 'bank', 'banks')} ${coins(card.value)}.`); break;
    case 'play':
      lines.push(card.kind === 'building'
        ? `${subject(me, 'build', 'builds')} a ${cardName(card)} on ${setName(move.colour)}.`
        : `${subject(me, 'add', 'adds')} ${cardName(card)} to ${setName(move.colour ?? card.colours[0])}.`);
      break;
    case 'act': {
      const target = move.arg?.seat != null ? before.players[move.arg.seat].name : null;
      const play = subject(me, 'play', 'plays');
      if (card.kind === 'toll') lines.push(`${subject(me, 'charge', 'charges')} ${who(target)} ${coins(after.pending?.amount ?? 0)} rent for ${setName(move.arg.colour)}.`);
      else if (card.action === 'pocket') lines.push(`${play} ${ACTION_NAMES.pocket} and ${me === 'You' ? 'draw' : 'draws'} ${after.players[seat].hand.length - actor.hand.length + 1}.`);
      else if (card.action === 'takeover') lines.push(`${play} Landslide on ${owner(target)} ${setName(move.arg.colour)} quarter.`);
      else if (card.action === 'pickpocket') lines.push(`${play} Poach on ${who(target)}.`);
      else if (card.action === 'gift') lines.push(`${play} Invoice: ${who(target)} must pay 3 coins.`);
      else if (card.action === 'switch') lines.push(`${subject(me, 'swap', 'swaps')} a plot with ${who(target)}.`);
      else lines.push(`${play} ${ACTION_NAMES[card.action]}.`);
      break;
    }
    case 'pay': {
      const to = before.players[before.pending.from].name;
      const sum = move.ids.reduce((t, id) => t + (actor.bank.find((c) => c.id === id)?.value ?? 0), 0);
      lines.push(sum ? `${subject(me, 'pay', 'pays')} ${who(to)} ${coins(sum)}.` : `${subject(me, 'have', 'has')} no coins to pay with.`);
      const plot = move.ids.map((id) => actor.pieces.find((x) => x.card.id === id)).find(Boolean);
      if (plot) lines.push(`Short of coins, ${subject(me, 'hand', 'hands').replace('You', 'you')} ${who(to)} ${cardName(plot.card)}.`);
      else if (sum < before.pending.amount) lines.push(`${subject(to, 'draw', 'draws')} a card for the shortfall.`);
      break;
    }
    case 'veto': lines.push(`${subject(me, 'refuse', 'refuses')}.`); break;
    case 'accept': {
      const p = before.pending;
      const from = before.players[p.from].name;
      if (p.kind === 'takeover') lines.push(`A plot slides out of ${owner(me)} ${setName(p.arg.colour)} quarter, back into ${me === 'You' ? 'your' : 'their'} hand.`);
      else {
        const taken = actor.pieces.find((x) => x.card.id === p.arg.piece);
        lines.push(`${subject(from, 'take', 'takes')} ${taken ? cardName(taken.card) : 'a plot'} from ${who(me)}.`);
      }
      break;
    }
    case 'discard': lines.push(`${subject(me, 'discard', 'discards')} ${move.ids.length}.`); break;
    default: break;
  }
  after.players.forEach((p, i) => {
    for (const colour of fullColours(p)) {
      if (!fullColours(before.players[i]).includes(colour)) lines.push(`${subject(p.name, 'finish', 'finishes')} the ${setName(colour)} quarter!`);
    }
  });
  if (after.turns !== before.turns && !after.over) {
    const next = after.players[after.turn].name;
    lines.push(next === 'You' ? 'Your turn.' : `${next}'s turn.`);
  }
  return lines;
}
