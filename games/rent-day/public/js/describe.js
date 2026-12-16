// Plain-English lines for engine events (state.ev). Pure text, shared by every view and by the log.
import { SPACES, CARDS } from './board-data.js';

const money = (n) => `${Math.round(n)}`;
export function describe(e, names) {
  const who = (i) => (i >= 0 ? names[i] : 'the bank');
  const sp = (i) => SPACES[i].name;
  switch (e.k) {
    case 'roll': return `${who(e.seat)} rolled ${e.dice[0]} and ${e.dice[1]}.`;
    case 'move': return e.from === e.to ? '' : `${who(e.seat)} moved to ${sp(e.to)}.`;
    case 'bought': return `${who(e.seat)} bought ${sp(e.i)} for ${money(e.price)}.`;
    case 'auction': return `${sp(e.i)} goes to auction.`;
    case 'bid': return `${who(e.seat)} bid ${money(e.amt)}.`;
    case 'fold': return `${who(e.seat)} is out of the bidding.`;
    case 'sold': return `${who(e.seat)} won ${sp(e.i)} for ${money(e.price)}.`;
    case 'unsold': return `No one wanted ${sp(e.i)}.`;
    case 'rent': return `${who(e.seat)} paid ${who(e.to)} ${money(e.amt)} rent for ${sp(e.i)}.`;
    case 'pay': return e.why === 'rent' ? '' : `${who(e.seat)} paid ${who(e.to)} ${money(e.amt)}${e.why === 'rates' ? ' in rates' : ''}.`;
    case 'gain': return e.why === 'Rent Day' ? `${who(e.seat)} collected ${money(e.amt)} at Rent Day.` : `${who(e.seat)} collected ${money(e.amt)}.`;
    case 'card': return `${who(e.seat)} drew: ${CARDS[e.deck][e.id].text}`;
    case 'lockup': return `${who(e.seat)} is in the Lockup.`;
    case 'free': return `${who(e.seat)} is out of the Lockup.`;
    case 'build': return `${who(e.seat)} built on ${sp(e.i)}${e.level === 5 ? ' (a hotel)' : ''}.`;
    case 'unmortgage': return `${who(e.seat)} paid off the loan on ${sp(e.i)}.`;
    case 'sellHouse': return `${who(e.seat)} sold a house on ${sp(e.i)} to raise cash.`;
    case 'mortgage': return `${who(e.seat)} mortgaged ${sp(e.i)} to raise cash.`;
    case 'bankrupt': return `${who(e.seat)} is bankrupt${e.to >= 0 ? `. Everything goes to ${who(e.to)}` : ''}.`;
    case 'again': return `${who(e.seat)} rolled doubles and goes again.`;
    case 'over': return `Game over. ${e.winners.map(who).join(' and ')} won.`;
    default: return '';
  }
}
