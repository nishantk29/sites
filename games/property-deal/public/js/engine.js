// Property Deal rules. Pure: no DOM, no Math.random. A game is a plain object; every move returns a new object (the input
// is never changed) or throws InvalidMove. The shuffle is seeded, so the same names and seed always play the same game.
import { shuffle } from './card-table/cards.js';
import {
  COLOURS, ALL_COLOURS, RENT, SHED_BONUS, TOWER_BONUS, PLOT_VALUE, SURVEY_MIN, SURVEY_MAX, BLOCK_PARTY_AMOUNT, GIFT_AMOUNT, HAND_LIMIT,
  START_HAND, DRAW_PER_TURN, DRAW_EMPTY_HAND, PLAYS_PER_TURN, roofsToWin, MAX_TURNS, buildDeck,
} from './cards-data.js';

export class InvalidMove extends Error {
  constructor(message) {
    super(message);
    this.name = 'InvalidMove';
  }
}
const bad = (message) => {
  throw new InvalidMove(message);
};
// Cards are never changed once dealt, so a copy shares them: only the lists and the piece wrappers are copied. This is the
// hot path of the computer's search (hundreds of copies per move), several times faster than structuredClone.
const clone = (s) => ({
  ...s,
  players: s.players.map((p) => ({ ...p, hand: p.hand.slice(), bank: p.bank.slice(), pieces: p.pieces.map((x) => ({ ...x })) })),
  stock: s.stock.slice(),
  discard: s.discard.slice(),
  pending: s.pending && { ...s.pending, arg: { ...s.pending.arg }, targets: s.pending.targets.slice() },
});

// Actions that the other players can answer with a Veto, and whether they ask for payment.
const BLOCKABLE = new Set(['takeover', 'pickpocket', 'party', 'gift', 'toll']);
const PAYABLE = new Set(['party', 'gift', 'toll']);

// ---------- setup ----------

export function newGame({ names, seed = 1 }) {
  if (!Array.isArray(names) || names.length < 2 || names.length > 5) bad('Property Deal is for 2 to 5 players');
  const cleanSeed = String(seed);
  let stock = shuffle(buildDeck(), cleanSeed);
  const players = names.map((name, seat) => {
    const hand = stock.slice(stock.length - START_HAND).reverse();
    stock = stock.slice(0, stock.length - START_HAND);
    return { name: String(name).trim().slice(0, 20) || `Player ${seat + 1}`, hand, bank: [], pieces: [] };
  });
  const state = {
    seed: cleanSeed, players, stock, discard: [], turn: 0, turns: 1, phase: 'turn', plays: 0, double: false,
    pending: null, recycles: 0, winner: null, over: false, endReason: null,
  };
  drawForTurn(state);
  return state;
}

// ---------- helpers ----------

function draw(s, n) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    if (!s.stock.length) recycle(s);
    if (!s.stock.length) break;
    out.push(s.stock.pop());
  }
  return out;
}

// When the stock runs out, the discard (except its top card) is shuffled into a new stock.
function recycle(s) {
  if (s.discard.length <= 1) return;
  const top = s.discard[s.discard.length - 1];
  // A card still being answered stays where it is: it is on show, so it must not be dealt into a hand.
  const held = s.discard.filter((c) => c === top || c.id === s.pending?.card);
  const rest = s.discard.filter((c) => !held.includes(c));
  if (!rest.length) return;
  s.recycles += 1;
  s.stock = shuffle(rest, `${s.seed}:${s.recycles}`);
  s.discard = held;
}

function drawForTurn(s) {
  const p = s.players[s.turn];
  const n = p.hand.length === 0 ? DRAW_EMPTY_HAND : DRAW_PER_TURN;
  p.hand.push(...draw(s, n));
}

const plotsIn = (p, colour) => p.pieces.filter((x) => x.colour === colour && x.card.kind !== 'building');
const buildingsIn = (p, colour) => p.pieces.filter((x) => x.colour === colour && x.card.kind === 'building');
export const isFull = (p, colour) => plotsIn(p, colour).length >= COLOURS[colour].size;
export const fullColours = (p) => ALL_COLOURS.filter((c) => isFull(p, c));

export function rentFor(p, colour) {
  const n = Math.min(plotsIn(p, colour).length, 4);
  let amount = RENT[n];
  if (isFull(p, colour)) {
    amount *= 2; // a finished quarter charges double
    for (const b of buildingsIn(p, colour)) amount += b.card.action === 'shed' ? SHED_BONUS : TOWER_BONUS;
  }
  return amount;
}

const valueOf = (card) => (card.kind === 'money' ? card.value : PLOT_VALUE);

// The score: each finished quarter is worth its set size in roofs, and each building on it is one more.
export const roofsOf = (p) => fullColours(p).reduce((t, c) => t + COLOURS[c].size + buildingsIn(p, c).length, 0);

export function assetValue(p) {
  return p.bank.reduce((t, c) => t + c.value, 0) + p.pieces.filter((x) => x.card.kind !== 'building').reduce((t, x) => t + valueOf(x.card), 0);
}

function takeFromHand(p, id) {
  const at = p.hand.findIndex((c) => c.id === id);
  if (at < 0) bad('that card is not in your hand');
  return p.hand.splice(at, 1)[0];
}

function takeFromPieces(p, id) {
  const at = p.pieces.findIndex((x) => x.card.id === id);
  if (at < 0) bad('that card is not on the table in front of that player');
  return p.pieces.splice(at, 1)[0];
}

function other(s, seat) {
  if (!Number.isInteger(seat) || seat < 0 || seat >= s.players.length || seat === s.turn) bad('pick another player');
  return s.players[seat];
}

// Decides the winner, or ends the game at the turn cap. Full sets count first, then the value of everything held.
function checkEnd(s) {
  if (s.over) return;
  for (const [seat, p] of s.players.entries()) {
    if (roofsOf(p) >= roofsToWin(s.players.length)) {
      s.over = true; s.winner = seat; s.endReason = 'roofs';
      return;
    }
  }
  if (s.turns >= MAX_TURNS) {
    const score = (p) => [roofsOf(p), assetValue(p)];
    let best = 0;
    s.players.forEach((p, seat) => {
      const a = score(p);
      const b = score(s.players[best]);
      if (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])) best = seat;
    });
    s.over = true; s.winner = best; s.endReason = 'turn-cap';
  }
}

function advanceTurn(s) {
  s.double = false;
  s.plays = 0;
  s.phase = 'turn';
  s.turn = (s.turn + 1) % s.players.length;
  s.turns += 1;
  drawForTurn(s);
}

function endTurn(s) {
  const p = s.players[s.turn];
  if (p.hand.length > HAND_LIMIT) {
    s.phase = 'discard';
    return;
  }
  advanceTurn(s);
}

// ---------- moves ----------

// The one entry point. Returns the next state, or throws InvalidMove.
export function apply(state, action) {
  if (!state || state.over) bad('the game is over');
  if (!action || typeof action !== 'object') bad('no move');
  const s = clone(state);
  if (s.phase === 'turn') turnMove(s, action);
  else if (s.phase === 'discard') discardMove(s, action);
  else if (s.phase === 'respond') respondMove(s, action);
  else bad('no move now');
  checkEnd(s);
  return s;
}

function turnMove(s, a) {
  const p = s.players[s.turn];
  if (a.type === 'end') return endTurn(s);
  if (s.plays >= PLAYS_PER_TURN) bad('you have used your three plays; end the turn');
  if (a.type === 'bank') {
    const card = takeFromHand(p, a.id);
    if (card.kind !== 'money') bad('only money goes to the bank');
    p.bank.push(card);
    s.plays += 1;
    return;
  }
  if (a.type === 'play') {
    const card = takeFromHand(p, a.id);
    if (card.kind === 'plot' || card.kind === 'wild') {
      const colour = a.colour ?? card.colours[0];
      if (!card.colours.includes(colour)) bad('that card cannot go into that colour');
      const wasFull = isFull(p, colour);
      p.pieces.push({ card, colour });
      s.plays += 1;
      // The twist: completing a set from your hand with no wild in it earns one free draw.
      const hasWild = plotsIn(p, colour).some((x) => x.card.kind === 'wild');
      if (!wasFull && isFull(p, colour) && !hasWild) p.hand.push(...draw(s, 1));
      return;
    }
    if (card.kind === 'building') {
      if (!isFull(p, a.colour) || !fullColours(p).includes(a.colour)) bad('buildings go on a finished quarter you own');
      if (buildingsIn(p, a.colour).some((x) => x.card.action === card.action)) bad('only one of each building per set');
      p.pieces.push({ card, colour: a.colour });
      s.plays += 1;
      return;
    }
    p.hand.push(card);
    bad('that card is played with its action');
  }
  if (a.type === 'act') {
    const card = takeFromHand(p, a.id);
    if (card.kind === 'toll') return playToll(s, card, a.arg ?? {});
    if (card.kind !== 'action') {
      p.hand.push(card);
      bad('that card is not an action');
    }
    s.plays += 1;
    s.discard.push(card);
    return playAction(s, card, a.arg ?? {});
  }
  bad('unknown move');
}

function playToll(s, card, arg) {
  const me = s.players[s.turn];
  const colour = arg.colour;
  if (!card.colours.includes(colour)) bad('that toll card is not for that colour');
  if (plotsIn(me, colour).length === 0) bad('you need a plot in that colour to collect');
  other(s, arg.seat);
  let amount = rentFor(me, colour);
  if (s.double) amount *= 2;
  s.double = false;
  s.plays += 1;
  s.discard.push(card);
  openPending(s, { kind: 'toll', card, arg: { colour }, amount, targets: [arg.seat] });
}

function others(s) {
  return s.players.map((_, seat) => seat).filter((seat) => seat !== s.turn);
}

export function surveyCount(p) {
  const started = new Set(p.pieces.map((x) => x.colour)).size;
  return Math.min(SURVEY_MAX, Math.max(SURVEY_MIN, started));
}

function playAction(s, card, arg) {
  const me = s.players[s.turn];
  switch (card.action) {
    case 'pocket':
      me.hand.push(...draw(s, surveyCount(me)));
      return;
    case 'twice':
      if (s.double) bad('Twice Over is already on');
      s.double = true;
      return;
    case 'switch': {
      const them = other(s, arg.seat);
      const mine = me.pieces.find((x) => x.card.id === arg.mine);
      const theirs = them.pieces.find((x) => x.card.id === arg.theirs);
      if (!mine || !theirs) bad('pick a plot from each side');
      if (mine.card.kind === 'building' || theirs.card.kind === 'building') bad('buildings cannot be swapped');
      if (isFull(me, mine.colour) || isFull(them, theirs.colour)) bad('finished quarters cannot be swapped');
      if (!mine.card.colours.includes(theirs.colour) || !theirs.card.colours.includes(mine.colour)) bad('those plots do not fit each other\'s set');
      const a = takeFromPieces(me, mine.card.id);
      const b = takeFromPieces(them, theirs.card.id);
      const colourA = a.colour;
      a.colour = b.colour;
      b.colour = colourA;
      them.pieces.push(a);
      me.pieces.push(b);
      return;
    }
    case 'takeover': {
      const them = other(s, arg.seat);
      if (!ALL_COLOURS.includes(arg.colour) || !isFull(them, arg.colour)) bad('pick a finished quarter');
      return openPending(s, { kind: 'takeover', card, arg: { colour: arg.colour }, amount: 0, targets: [arg.seat] });
    }
    case 'pickpocket': {
      const them = other(s, arg.seat);
      const piece = them.pieces.find((x) => x.card.id === arg.piece);
      if (!piece || piece.card.kind === 'building') bad('pick a plot to take');
      if (isFull(them, piece.colour)) bad('plots in finished quarters cannot be taken');
      if (!piece.card.colours.includes(arg.colour)) bad('that plot does not fit that set');
      return openPending(s, { kind: 'pickpocket', card, arg: { piece: arg.piece, colour: arg.colour }, amount: 0, targets: [arg.seat] });
    }
    case 'party':
      return openPending(s, { kind: 'party', card, arg: {}, amount: BLOCK_PARTY_AMOUNT, targets: others(s) });
    case 'gift':
      other(s, arg.seat);
      return openPending(s, { kind: 'gift', card, arg: {}, amount: GIFT_AMOUNT, targets: [arg.seat] });
    case 'veto':
      bad('Refusal answers a card aimed at you');
      return undefined;
    default:
      bad('that card cannot be played this way');
      return undefined;
  }
}

function openPending(s, { kind, card, arg, amount, targets }) {
  if (!targets.length) bad('no one to play that on');
  s.pending = { kind, from: s.turn, card: card.id, arg, amount, targets, idx: 0 };
  s.phase = 'respond';
}

function discardMove(s, a) {
  const p = s.players[s.turn];
  if (a.type !== 'discard') bad('discard down to seven first');
  const excess = p.hand.length - HAND_LIMIT;
  const ids = a.ids ?? [];
  if (ids.length !== excess || new Set(ids).size !== excess) bad(`discard exactly ${excess} card${excess === 1 ? '' : 's'}`);
  for (const id of ids) s.discard.push(takeFromHand(p, id));
  advanceTurn(s);
}

// The plots that can be handed over when coins run out: any plot in a quarter that is not finished.
export const loosePlots = (p) => p.pieces.filter((x) => x.card.kind !== 'building' && !isFull(p, x.colour));

// Debts are paid in coins from the bank. Overpaying is fine and no change is given. If you hold fewer coins than you owe,
// you pay them all and also hand one plot from an unfinished quarter into the collector's hand; with no such plot, the
// collector draws one card instead.
function settle(s, payer, receiver, amount, ids) {
  const total = payer.bank.reduce((t, c) => t + c.value, 0);
  const short = total < amount;
  if (new Set(ids).size !== ids.length) bad('pick each card once');
  const loose = loosePlots(payer);
  const plots = ids.filter((id) => loose.some((x) => x.card.id === id));
  const coins = ids.filter((id) => !plots.includes(id)).map((id) => {
    const c = payer.bank.find((x) => x.id === id);
    if (!c) bad('pay with coins from your bank');
    return c;
  });
  if (plots.length > (short && loose.length ? 1 : 0)) bad('plots are only handed over when your coins run short, and only one');
  const sum = coins.reduce((t, c) => t + c.value, 0);
  if (sum < Math.min(amount, total)) bad(`pay at least ${Math.min(amount, total)}`);
  if (short && loose.length && !plots.length) bad('your coins are short: hand over one plot too');
  for (const c of coins) {
    payer.bank.splice(payer.bank.findIndex((x) => x.id === c.id), 1);
    receiver.bank.push(c);
  }
  if (plots.length) receiver.hand.push(takeFromPieces(payer, plots[0]).card);
  else if (short) receiver.hand.push(...draw(s, 1));
}

function applyEffect(s, pd, seat) {
  const me = s.players[pd.from];
  const them = s.players[seat];
  if (pd.kind === 'takeover') {
    const colour = pd.arg.colour;
    if (!isFull(them, colour)) return;
    // Landslide: one plot (a wild first, else the newest) and every building on the quarter go back to their owner's hand.
    const plots = plotsIn(them, colour);
    const slid = plots.find((x) => x.card.kind === 'wild') ?? plots[plots.length - 1];
    const gone = [slid, ...buildingsIn(them, colour)];
    them.pieces = them.pieces.filter((x) => !gone.includes(x));
    them.hand.push(...gone.map((x) => x.card));
  } else if (pd.kind === 'pickpocket') {
    const piece = them.pieces.find((x) => x.card.id === pd.arg.piece);
    if (!piece || isFull(them, piece.colour)) return;
    takeFromPieces(them, piece.card.id);
    piece.colour = pd.arg.colour;
    me.pieces.push(piece);
  }
}

function respondMove(s, a) {
  const pd = s.pending;
  const seat = pd.targets[pd.idx];
  const t = s.players[seat];
  const me = s.players[pd.from];
  if (a.type === 'veto') {
    if (!BLOCKABLE.has(pd.kind)) bad('this card cannot be vetoed');
    const card = takeFromHand(t, a.id);
    if (card.action !== 'veto') {
      t.hand.push(card);
      bad('only a Refusal answers a card');
    }
    s.discard.push(card);
  } else if (a.type === 'accept') {
    if (PAYABLE.has(pd.kind)) bad('pay the amount, or refuse');
    applyEffect(s, pd, seat);
  } else if (a.type === 'pay') {
    if (!PAYABLE.has(pd.kind)) bad('nothing to pay here');
    settle(s, t, me, pd.amount, a.ids ?? []);
  } else {
    bad('answer the card');
  }
  pd.idx += 1;
  if (pd.idx >= pd.targets.length) {
    s.pending = null;
    s.phase = 'turn';
  }
}

// ---------- what can be played ----------

// Every legal move for whoever must act now. Used by the bot, the random-game tests and the UI's card menus.
export function legalMoves(state) {
  if (!state || state.over) return [];
  if (state.phase === 'discard') {
    const p = state.players[state.turn];
    const excess = p.hand.length - HAND_LIMIT;
    return [{ type: 'discard', ids: p.hand.slice(0, excess).map((c) => c.id) }];
  }
  if (state.phase === 'respond') {
    const pd = state.pending;
    const seat = pd.targets[pd.idx];
    const t = state.players[seat];
    const moves = [];
    if (t.hand.some((c) => c.action === 'veto') && BLOCKABLE.has(pd.kind)) {
      moves.push({ type: 'veto', id: t.hand.find((c) => c.action === 'veto').id });
    }
    if (PAYABLE.has(pd.kind)) {
      for (const ids of paymentOptions(t, pd.amount)) moves.push({ type: 'pay', ids });
    } else {
      moves.push({ type: 'accept' });
    }
    return moves;
  }
  return turnMoves(state);
}

function paymentOptions(t, amount) {
  const coins = t.bank.map((c) => ({ id: c.id, value: c.value }));
  const total = coins.reduce((n, a) => n + a.value, 0);
  if (total < amount) {
    const all = coins.map((c) => c.id);
    const loose = loosePlots(t);
    return loose.length ? loose.map((x) => [...all, x.card.id]) : [all];
  }
  const pick = (order) => {
    const ids = [];
    let sum = 0;
    for (const a of order) {
      if (sum >= amount) break;
      ids.push(a.id);
      sum += a.value;
    }
    return ids;
  };
  const out = [pick([...coins].sort((x, y) => x.value - y.value))];
  const big = pick([...coins].sort((x, y) => y.value - x.value));
  if (big.join('|') !== out[0].join('|')) out.push(big);
  return out;
}

function turnMoves(s) {
  const p = s.players[s.turn];
  const moves = [{ type: 'end' }];
  if (s.plays >= PLAYS_PER_TURN) return moves;
  const seats = others(s);
  for (const card of p.hand) {
    if (card.kind === 'money') moves.push({ type: 'bank', id: card.id });
    if (card.kind === 'plot' || card.kind === 'wild') {
      for (const c of card.colours) moves.push({ type: 'play', id: card.id, colour: c });
    }
    if (card.kind === 'building') {
      for (const c of fullColours(p)) {
        if (!buildingsIn(p, c).some((x) => x.card.action === card.action)) moves.push({ type: 'play', id: card.id, colour: c });
      }
    }
    if (card.kind === 'toll') {
      for (const c of card.colours) if (plotsIn(p, c).length) for (const seat of seats) moves.push({ type: 'act', id: card.id, arg: { colour: c, seat } });
    }
    if (card.kind === 'action') {
      switch (card.action) {
        case 'pocket': moves.push({ type: 'act', id: card.id, arg: {} }); break;
        case 'twice': if (!s.double) moves.push({ type: 'act', id: card.id, arg: {} }); break;
        case 'party': moves.push({ type: 'act', id: card.id, arg: {} }); break;
        case 'switch':
          for (const mine of p.pieces) {
            if (mine.card.kind === 'building' || isFull(p, mine.colour)) continue;
            for (const seat of seats) {
              for (const theirs of s.players[seat].pieces) {
                if (theirs.card.kind === 'building' || isFull(s.players[seat], theirs.colour)) continue;
                if (mine.card.colours.includes(theirs.colour) && theirs.card.colours.includes(mine.colour)) {
                  moves.push({ type: 'act', id: card.id, arg: { seat, mine: mine.card.id, theirs: theirs.card.id } });
                }
              }
            }
          }
          break;
        case 'takeover':
          for (const seat of seats) {
            for (const c of fullColours(s.players[seat])) moves.push({ type: 'act', id: card.id, arg: { seat, colour: c } });
          }
          break;
        case 'pickpocket':
          for (const seat of seats) {
            const them = s.players[seat];
            for (const piece of them.pieces) {
              if (piece.card.kind === 'building' || isFull(them, piece.colour)) continue;
              for (const c of piece.card.colours) moves.push({ type: 'act', id: card.id, arg: { seat, piece: piece.card.id, colour: c } });
            }
          }
          break;
        case 'gift':
          for (const seat of seats) moves.push({ type: 'act', id: card.id, arg: { seat } });
          break;
        default:
          break;
      }
    }
  }
  return moves;
}

// ---------- the computer opponent ----------

// Legal-move bot with simple priorities: finish sets, take full sets, collect rent, then bank money. Deterministic.
export function botMove(state) {
  const moves = legalMoves(state);
  if (!moves.length) return null;
  if (state.phase === 'respond') {
    const veto = moves.find((m) => m.type === 'veto');
    if (veto) return veto;
    return moves.find((m) => m.type === 'pay') ?? moves[0];
  }
  if (state.phase === 'discard') return moves[0];
  const p = state.players[state.turn];
  const score = (m) => {
    if (m.type === 'end') return 0;
    if (m.type === 'bank') return 3;
    if (m.type === 'play') {
      const card = p.hand.find((c) => c.id === m.id);
      if (card.kind === 'building') return 6;
      const count = plotsIn(p, m.colour).length;
      if (count + 1 >= COLOURS[m.colour].size) return 10;
      return count ? 5 : 2;
    }
    if (m.type === 'act') {
      const card = p.hand.find((c) => c.id === m.id);
      if (card.kind === 'toll') return 6 + rentFor(p, m.arg.colour) + Math.min(4, state.players[m.arg.seat].bank.reduce((t, c) => t + c.value, 0)) * 0.1;
      switch (card.action) {
        case 'takeover': return 9;
        case 'pocket': return 7;
        case 'party': return 5;
        case 'gift': return 4;
        case 'pickpocket': return 4;
        case 'switch': return 3;
        case 'twice': return 3;
        default: return 1;
      }
    }
    return 0;
  };
  let best = moves[0];
  for (const m of moves) if (score(m) > score(best)) best = m;
  return best;
}

// What one seat may see. Other hands are never included: only their size. Piece and bank cards are public.
export function viewFor(state, viewer) {
  const players = state.players.map((p, seat) => ({
    seat,
    name: p.name,
    handCount: p.hand.length,
    bank: p.bank.map((c) => ({ id: c.id, value: c.value })),
    bankTotal: p.bank.reduce((t, c) => t + c.value, 0),
    pieces: p.pieces.map((x) => ({ id: x.card.id, kind: x.card.kind, colour: x.colour, name: x.card.name, action: x.card.action ?? null, value: valueOf(x.card) })),
    full: fullColours(p),
  }));
  const you = state.players[viewer];
  return {
    viewer,
    turn: state.turn,
    phase: state.phase,
    plays: state.plays,
    over: state.over,
    winner: state.winner,
    endReason: state.endReason,
    double: state.double,
    stockCount: state.stock.length,
    discardTop: state.discard.length ? { id: state.discard[state.discard.length - 1].id, name: state.discard[state.discard.length - 1].name } : null,
    pending: state.pending ? { kind: state.pending.kind, from: state.pending.from, amount: state.pending.amount, target: state.pending.targets[state.pending.idx], card: state.pending.card } : null,
    players,
    hand: you ? you.hand.map((c) => ({ ...c })) : [],
  };
}

// The seat that must act now: the player in the turn, or the target of a card being answered.
export function actorOf(state) {
  if (state.over) return null;
  if (state.phase === 'respond') return state.pending.targets[state.pending.idx];
  return state.turn;
}

export const RULES = { HAND_LIMIT, PLAYS_PER_TURN, roofsToWin, MAX_TURNS, START_HAND };
