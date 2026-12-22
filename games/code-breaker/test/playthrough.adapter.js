// Code Breaker for the seeded playthrough harness (packages/playthrough). Every difficulty in turn; the bot guesses a
// random code that fits every answer so far (sometimes any code at all) and takes the odd hint. The checks keep the
// secret consistent with every answer and every hint, and the status honest.
import { newGame, submitGuess, applyHint, scoreGuess, config, codeAt, codeCount, makeRng, possibilitiesLeft, DIFFICULTY_ORDER } from '../public/js/engine.js';

const hash = (s) => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const fits = (game, code) => game.guesses.every((g) => { const r = scoreGuess(code, g.guess); return r.exact === g.exact && r.misplaced === g.misplaced; })
  && game.hints.every((h) => (h.kind === 'reveal' ? code[h.slot] === h.symbol : !code.includes(h.symbol)));

export default {
  name: 'code-breaker',
  stepCap: 40,
  create(seed) {
    const difficulty = DIFFICULTY_ORDER[Number(seed.split('-').pop()) % DIFFICULTY_ORDER.length];
    return newGame({ difficulty, rng: makeRng(hash(seed)), now: 0 });
  },
  isOver: (g) => g.status !== 'playing',
  apply(g, m) {
    if (m.type === 'guess') return submitGuess(g, m.code);
    const out = applyHint(g, { rng: makeRng(m.seed) });
    if (out.error) throw new Error(out.error);
    return out.game;
  },
  pick(g, rng) {
    if (g.hints.length < 3 && rng() < 0.15) return { type: 'hint', seed: Math.floor(rng() * 2 ** 32) };
    const n = codeCount(g.difficulty);
    const start = Math.floor(rng() * n);
    if (rng() < 0.2) return { type: 'guess', code: codeAt(g.difficulty, start) };
    for (let k = 0; k < n; k += 1) {
      const code = codeAt(g.difficulty, (start + k) % n);
      if (fits(g, code)) return { type: 'guess', code };
    }
    throw new Error('no code fits the answers so far');
  },
  result: (g) => ({ status: g.status, guesses: g.guesses.length }),
  check(g) {
    const c = config(g.difficulty);
    if (g.secret.length !== c.slots || g.secret.some((x) => x < 0 || x >= c.symbols)) return `bad secret ${g.secret}`;
    if (!c.duplicates && new Set(g.secret).size !== c.slots) return 'a secret repeats a symbol on a no-repeats level';
    if (!fits(g, g.secret)) return 'the secret does not fit an answer or a hint shown';
    if (g.guesses.length > c.guesses) return `${g.guesses.length} guesses on a ${c.guesses}-guess case`;
    const won = g.guesses.some((x) => x.exact === c.slots);
    if (won !== (g.status === 'won')) return `status ${g.status} but a guess ${won ? 'was' : 'was not'} all exact`;
    if (g.status === 'lost' && g.guesses.length !== c.guesses) return 'lost before the guesses ran out';
    if (g.status === 'playing' && possibilitiesLeft(g) < 1) return 'no code is left that fits the clues';
    return null;
  },
};
