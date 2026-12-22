// Imposter Night for the seeded playthrough harness (packages/playthrough). One round per seed with 4 to 10 players:
// everyone reads their card, takes their drawing turns (a stroke, a sticker or a timeout), votes, and a caught imposter
// guesses (sometimes the word, sometimes not). The Host's force button is pressed now and then. The clock travels in
// the moves, so a save resumes exactly.
import { createGame, act, viewFor, tally, pointsFor, MIN_PLAYERS, MAX_PLAYERS, TURN_CHOICES } from '../public/js/engine.js';
import { rngFor, pickOne } from '../../../packages/playthrough/index.mjs';

const num = (seed) => Number(seed.split('-').pop());

export default {
  name: 'imposter-night',
  stepCap: 500,
  create(seed) {
    const n = MIN_PLAYERS + (num(seed) % (MAX_PLAYERS - MIN_PLAYERS + 1));
    const out = createGame({
      players: Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Player ${i + 1}` })),
      rng: rngFor(seed), settings: { turns: TURN_CHOICES[num(seed) % 3], autoStart: num(seed) % 2 === 0 }, now: 0,
    });
    if (out.error) throw new Error(out.error);
    return { g: out.state, now: 0 };
  },
  isOver: (s) => s.g.phase === 'result',
  apply(s, m) {
    const now = s.now + (m.wait || 1000);
    const out = act(s.g, m.action, now);
    if (out.error) throw new Error(out.error);
    return { g: out.state, now };
  },
  pick({ g }, rng) {
    const ids = g.players.map((p) => p.id);
    if (rng() < 0.02 && ['reveal', 'vote', 'guess'].includes(g.phase)) return { action: { type: 'force' } };
    if (g.phase === 'reveal') return { action: { type: 'ready', by: ids.find((id) => !g.seen[id]) } };
    if (g.phase === 'draw') {
      const by = g.order[g.turn];
      if (g.waiting) return { action: { type: 'begin', by } };
      const r = rng();
      if (r < 0.1) return { action: { type: 'timeout', by: pickOne(g.players, rng).id }, wait: g.settings.seconds * 1000 + 1 };
      if (r < 0.5) return { action: { type: 'shape', by, shape: 'circle', x: Math.floor(rng() * 1000), y: Math.floor(rng() * 1000), size: 'medium' } };
      return { action: { type: 'stroke', by, points: [[Math.floor(rng() * 1000), Math.floor(rng() * 1000)], [Math.floor(rng() * 1000), Math.floor(rng() * 1000)]] } };
    }
    if (g.phase === 'vote') {
      const by = ids.find((id) => !(id in g.votes));
      // Most players suspect the imposter, so both outcomes come up.
      const target = rng() < 0.5 && by !== g.imposter ? g.imposter : pickOne(ids.filter((id) => id !== by), rng);
      return { action: { type: 'vote', by, target } };
    }
    return { action: { type: 'guess', by: g.imposter, text: rng() < 0.5 ? g.word.toUpperCase() : 'not it' } };
  },
  result: ({ g }) => g.result,
  check({ g }) {
    const ids = g.players.map((p) => p.id);
    if (g.order.length !== ids.length * g.settings.turns) return 'the drawing order does not give everyone their turns';
    for (let i = 1; i < g.order.length; i += 1) if (g.order[i] === g.order[i - 1]) return `${g.order[i]} draws twice in a row`;
    if (!ids.includes(g.imposter)) return 'the imposter is not at the table';
    for (const id of ids) {
      const v = viewFor(g, id);
      if (g.phase !== 'result' && id === g.imposter && 'word' in v) return 'the imposter can see the word';
      if (g.phase !== 'result' && 'imposter' in v) return 'a player can see who the imposter is before the result';
    }
    if (g.phase !== 'result' && 'word' in viewFor(g, null)) return 'the shared screen shows the word';
    if (Object.entries(g.votes).some(([by, t]) => by === t)) return 'someone voted for themselves';
    if (g.phase === 'result') {
      const { outcome, points, winner } = g.result;
      const t = tally(g.votes, ids);
      const forced = !g.players.every((p) => p.id in g.votes);
      if (!forced && (t.suspect === g.imposter) !== (outcome !== 'escaped')) return `outcome ${outcome}, but the vote named ${t.suspect}`;
      if ((winner === 'crew') !== (outcome === 'caught')) return 'the winning side does not match the outcome';
      if (JSON.stringify(points) !== JSON.stringify(pointsFor(g, outcome))) return 'points do not match the scoring rules';
      if (outcome === 'guessed' && !g.guess?.correct) return 'a wrong guess won the round';
    }
    return null;
  },
};
