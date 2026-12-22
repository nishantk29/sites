// Bluff Dice for the seeded playthrough harness (packages/playthrough). Pass-and-play only, so the bots here are a
// simple legal-random player: raise to a random legal bid, call liar or calza now and then (more often as bids climb).
// Dice rolls take their randomness from the move (`seed`), so apply stays a pure function and a save resumes exactly.
import { createGame, placeBid, challenge, calza, continueRound, bidLegal, countFace, totalDice, livingIds, MIN_PLAYERS, MAX_PLAYERS, START_DICE } from '../public/js/rules.js';
import { rngFor, pickOne } from '../../../packages/playthrough/index.mjs';

const players = (seed) => MIN_PLAYERS + (Number(seed.split('-').pop()) % (MAX_PLAYERS - MIN_PLAYERS + 1));
const must = (out) => {
  if (!out.ok) throw new Error(out.error);
  return out.state;
};

function bids(s) {
  const out = [];
  for (let qty = 1; qty <= totalDice(s); qty += 1) for (let face = 1; face <= 6; face += 1) if (bidLegal(s, qty, face)) out.push({ type: 'bid', qty, face });
  return out;
}

export default {
  name: 'bluff-dice',
  stepCap: 3000,
  create(seed) {
    const roster = Array.from({ length: players(seed) }, (_, i) => ({ id: `p${i}`, name: `Player ${i + 1}` }));
    return { seed, game: must(createGame(roster, rngFor(`${seed}:deal`))) };
  },
  isOver: (s) => s.game.phase === 'done',
  apply(s, m) {
    const g = s.game;
    if (m.type === 'bid') return { ...s, game: must(placeBid(g, g.turn, m.qty, m.face)) };
    if (m.type === 'liar') return { ...s, game: must(challenge(g, g.turn)) };
    if (m.type === 'calza') return { ...s, game: must(calza(g, g.turn)) };
    if (m.type === 'next') return { ...s, game: must(continueRound(g, rngFor(m.seed))) };
    throw new Error(`unknown move ${m.type}`);
  },
  pick(s, rng) {
    const g = s.game;
    if (g.phase === 'reveal') return { type: 'next', seed: `${s.seed}:${Math.floor(rng() * 1e9)}` };
    const raise = bids(g);
    if (g.bid) {
      const heat = g.bid.qty / totalDice(g);
      if (!raise.length || rng() < heat * 0.8) return { type: rng() < 0.15 ? 'calza' : 'liar' };
    }
    return pickOne(raise.slice(0, Math.max(1, Math.ceil(raise.length * 0.3))), rng); // modest raises, like real players
  },
  result: (s) => (s.game.winnerId ? { winner: s.game.winnerId } : null),
  check(s, { prev, move }) {
    const g = s.game;
    for (const p of g.players) {
      const cup = g.dice[p.id];
      if (cup.length > START_DICE) return `${p.id} holds ${cup.length} dice`;
      if (g.phase !== 'done' && cup.some((d) => !Number.isInteger(d) || d < 1 || d > 6)) return `${p.id} rolled ${cup}`;
    }
    if (g.phase === 'bid' && !g.players.some((p) => p.id === g.turn && g.dice[p.id].length)) return 'the turn is with a player who is out';
    if (g.phase === 'done') {
      if (livingIds(g).length !== 1 || livingIds(g)[0] !== g.winnerId) return 'the game ended without exactly one player left';
    }
    if (g.reveal && prev?.game.phase === 'bid') {
      if (g.reveal.actual !== countFace(prev.game, g.reveal.bid.face)) return 'the reveal miscounted the dice';
      if (move.type === 'liar' && g.reveal.loserId !== (g.reveal.actual >= g.reveal.bid.qty ? g.reveal.challengerId : g.reveal.bid.playerId)) return 'liar: the wrong player loses a die';
    }
    if (prev && move.type === 'next') {
      const lost = totalDice(prev.game) - g.players.reduce((t, p) => t + g.dice[p.id].length, 0);
      const r = prev.game.reveal;
      const want = r.loserId ? 1 : (prev.game.dice[r.gainerId].length < START_DICE ? -1 : 0);
      if (lost !== want) return `a settled call changed the dice by ${-lost}, expected ${-want}`;
    }
    if (g.phase === 'bid' && g.bid && bidLegal(g, g.bid.qty, g.bid.face)) return 'the standing bid can be bid again';
    if (g.phase === 'bid' && !g.bid && bidLegal(g, totalDice(g) + 1, 2)) return 'a bid above the dice on the table is allowed';
    return null;
  },
};
