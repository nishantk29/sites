// Running Order for the seeded playthrough harness (packages/playthrough). Every level in turn; the bot sends an order
// that fits every answer so far (sometimes any order at all) and takes the odd tip.
import { newGame, send, hint, score, orders, config, makeRng, isOrder, same, alreadySent, LEVEL_ORDER, MAX_HINTS } from '../public/js/engine.js';

const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const fits = (game, order) => game.sends.every((s) => { const r = score(order, s.order); return r.home === s.home && r.forward === s.forward && r.back === s.back; })
  && game.pins.every((i) => order[i] === game.secret[i]);

export default {
  name: 'code-breaker',
  stepCap: 40,
  create(seed) {
    return newGame({ level: LEVEL_ORDER[Number(seed.split('-').pop()) % LEVEL_ORDER.length], rng: makeRng(hash(seed)) });
  },
  isOver: (g) => g.status !== 'playing',
  apply(g, m) {
    if (m.type === 'send') return send({ ...g, order: m.order });
    return hint(g, makeRng(m.seed));
  },
  pick(g, rng) {
    if (g.pins.length < MAX_HINTS && rng() < 0.15) return { type: 'hint', seed: Math.floor(rng() * 2 ** 32) };
    const fresh = orders(config(g.level).cars).filter((o) => g.pins.every((i) => o[i] === g.secret[i]) && !alreadySent({ ...g, order: o }));
    const likely = fresh.filter((o) => fits(g, o));
    const pool = rng() < 0.2 ? fresh : likely;
    if (!pool.length) throw new Error('no order fits the answers so far');
    return { type: 'send', order: pool[Math.floor(rng() * pool.length)] };
  },
  result: (g) => ({ status: g.status, sends: g.sends.length }),
  check(g) {
    const c = config(g.level);
    if (!isOrder(g.secret, c.cars) || !isOrder(g.order, c.cars)) return 'a train lost or doubled a car';
    if (!fits(g, g.secret)) return 'the secret does not fit an answer shown';
    if (g.sends.length > c.sends) return `${g.sends.length} trains on a ${c.sends}-train game`;
    const won = g.sends.some((s) => same(s.order, g.secret));
    if (won !== (g.status === 'won')) return `status ${g.status} but a train ${won ? 'was' : 'was not'} right`;
    if (g.status === 'lost' && g.sends.length !== c.sends) return 'lost with trains left';
    return null;
  },
};
