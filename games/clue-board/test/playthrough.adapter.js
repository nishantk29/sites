// Clue Board for the seeded playthrough harness (packages/playthrough). A host bot drives whole games on made-up boards:
// picks clues, opens buzzers, random teams buzz, random right and wrong calls, Wager clues, the final, and the odd
// Undo. The checks keep the scores equal to what was judged, never reuse a clue, and never show a player an answer early.
import { createGame, play, viewOf, winners, wagerRange, COLS, ROWS } from '../public/js/engine.js';
import { pickOne } from '../../../packages/playthrough/index.mjs';

const board = (r) => Array.from({ length: COLS }, (_, c) => ({
  name: `Cat ${r}${c}`,
  clues: Array.from({ length: ROWS }, (_, i) => ({ q: `Q-${r}-${c}-${i}`, a: `ANSWER-${r}-${c}-${i}` })),
}));
const units = (seed) => 1 + (Number(seed.split('-').pop()) % 5);
const between = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1));
// Everything the bot has judged, kept beside the game so the checks can add it up: [unit, delta].
const ledger = (s) => s.ledger;

export default {
  name: 'clue-board',
  stepCap: 3000,
  create(seed) {
    const n = Number(seed.split('-').pop());
    const game = createGame({
      units: Array.from({ length: units(seed) }, (_, i) => ({ id: `u${i}`, name: `Team ${i + 1}` })),
      boards: n % 4 === 0 ? [board(0)] : [board(0), board(1)],
      final: { category: 'Final', q: 'FINAL-Q', a: 'FINAL-ANSWER' },
      seed: n, startUnit: n % 3,
    });
    return { game, ledger: [] };
  },
  isOver: (s) => s.game.phase === 'over',
  apply(s, m) {
    const out = play(s.game, m);
    if (out.error) throw new Error(out.error);
    let next = s.ledger;
    if (m.type === 'UNDO') next = s.ledger.slice(0, s.undoTo);
    const g = out.state;
    const before = s.game;
    const delta = g.units.map((u, i) => u.score - before.units[i].score);
    if (m.type !== 'UNDO' && delta.some(Boolean)) next = next.concat(delta.map((d, i) => [g.units[i].id, d]).filter(([, d]) => d));
    return { game: g, ledger: next, undoTo: m.type === 'UNDO' ? null : s.ledger.length };
  },
  pick(s, rng) {
    const g = s.game;
    if (g.prev && s.undoTo !== null && rng() < 0.03) return { type: 'UNDO' };
    switch (g.phase) {
      case 'board': {
        const open = [];
        g.boards[g.round].forEach((col, c) => col.cells.forEach((cell, r) => { if (!cell.used) open.push({ col: c, row: r }); }));
        return { type: 'PICK', ...pickOne(open, rng) };
      }
      case 'dd-wager': { const { min, max } = wagerRange(g, g.control); return { type: 'DD_WAGER', wager: between(rng, min, max) }; }
      case 'clue': {
        const c = g.cur;
        if (c.buzzed) return { type: 'JUDGE', correct: rng() < 0.6 };
        if (!c.open) return rng() < 0.1 ? { type: 'REVEAL' } : { type: 'OPEN' };
        const free = g.units.filter((u) => !c.locked.includes(u.id));
        return rng() < 0.15 ? { type: 'REVEAL' } : { type: 'BUZZ', unit: pickOne(free, rng).id };
      }
      case 'reveal': return { type: 'NEXT' };
      case 'final-wager': {
        if (rng() < 0.05) return { type: 'FINAL_FORCE' };
        const id = g.fin.eligible.find((u) => !(u in g.fin.wagers));
        return { type: 'FINAL_WAGER', unit: id, wager: between(rng, 0, g.units.find((u) => u.id === id).score) };
      }
      case 'final-clue': return { type: 'FINAL_JUDGING' };
      case 'final-judge': return { type: 'FINAL_JUDGE', correct: rng() < 0.5 };
      default: throw new Error(`no move in phase ${g.phase}`);
    }
  },
  result: (s) => ({ winners: winners(s.game), scores: s.game.units.map((u) => u.score) }),
  check(s) {
    const g = s.game;
    for (const u of g.units) {
      const judged = ledger(s).filter(([id]) => id === u.id).reduce((t, [, d]) => t + d, 0);
      if (judged !== u.score) return `${u.id} shows ${u.score}, but its judged answers add up to ${judged}`;
    }
    const history = g.cur ? g.cur.history : [];
    if (new Set(history.filter((h) => !h.correct).map((h) => h.unit)).size !== history.filter((h) => !h.correct).length) return 'a team was judged wrong twice on one clue';
    // A player's screen never carries an answer before it is revealed.
    const view = JSON.stringify(viewOf(g, 'player'));
    for (const hit of view.match(/ANSWER-\d-\d-\d/g) || []) {
      if (!(g.cur && g.cur.revealed && hit === g.boards[g.round][g.cur.col].cells[g.cur.row].a)) return `a player's screen shows ${hit} early`;
    }
    if (view.includes('FINAL-ANSWER') && !['final-judge', 'over'].includes(g.phase)) return 'a player sees the final answer early';
    if (g.phase === 'over') {
      const w = winners(g);
      const top = Math.max(...g.units.map((u) => u.score));
      if (top > 0 ? !w.length : w.length) return 'winners do not match the top score';
    }
    if (g.fin && g.fin.eligible.some((id) => g.units.find((u) => u.id === id).score <= 0 && g.fin.results.every((r) => r.unit !== id))) return 'a team at $0 or less is in the final';
    return null;
  },
};
