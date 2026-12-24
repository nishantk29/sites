// Top Rung for the seeded playthrough harness (packages/playthrough). A host bot drives whole games on made-up boards:
// climbs, banks, misses, steals, the tie-break and the odd Undo. The checks keep scores honest and answers hidden.
import { createGame, play, viewOf, winners, nextRung, COLS, ROWS } from '../public/js/engine.js';
import { pickOne } from '../../../packages/playthrough/index.mjs';

const board = (r) => Array.from({ length: COLS }, (_, c) => ({
  name: `Cat ${r}${c}`,
  clues: Array.from({ length: ROWS }, (_, i) => ({ q: `Q-${r}-${c}-${i}`, a: `ANSWER-${r}-${c}-${i}` })),
}));
const units = (seed) => 1 + (Number(seed.split('-').pop()) % 5);

export default {
  name: 'clue-board',
  stepCap: 3000,
  create(seed) {
    const n = Number(seed.split('-').pop());
    return {
      game: createGame({
        units: Array.from({ length: units(seed) }, (_, i) => ({ id: `u${i}`, name: `Team ${i + 1}` })),
        boards: n % 4 === 0 ? [board(0)] : [board(0), board(1)],
        final: { category: 'Tie', q: 'TIE-Q', a: 'TIE-ANSWER' }, startUnit: n % 3,
      }),
    };
  },
  isOver: (s) => s.game.phase === 'over',
  apply(s, m) {
    const out = play(s.game, m);
    if (out.error) throw new Error(out.error);
    return { game: out.state };
  },
  pick(s, rng) {
    const g = s.game;
    if (g.prev && rng() < 0.02) return { type: 'UNDO' };
    switch (g.phase) {
      case 'board': return { type: 'PICK', col: pickOne(g.boards[g.round].map((c, i) => (nextRung(c) < 0 ? null : i)).filter((i) => i !== null), rng) };
      case 'clue': return { type: 'JUDGE', correct: rng() < 0.65 };
      case 'choice': return { type: rng() < 0.55 ? 'CLIMB' : 'BANK' };
      case 'steal':
      case 'tie': {
        const c = g.cur;
        if (c.buzzed) return { type: 'JUDGE', correct: rng() < 0.5 };
        if (!c.open) return { type: 'OPEN' };
        const free = (g.phase === 'tie' ? c.tied : g.units.map((u) => u.id).filter((id) => id !== g.control)).filter((id) => !c.locked.includes(id));
        return rng() < 0.15 ? { type: 'REVEAL' } : { type: 'BUZZ', unit: pickOne(free, rng) };
      }
      case 'reveal': return { type: 'NEXT' };
      default: throw new Error(`no move in phase ${g.phase}`);
    }
  },
  result: (s) => ({ winners: winners(s.game), scores: s.game.units.map((u) => u.score) }),
  check(s) {
    const g = s.game;
    if (g.units.some((u) => u.score < 0)) return 'a score went below zero without the Host';
    if (g.boards.some((b) => b.some((col) => col.cells.some((c, i) => c.used && i > 0 && !col.cells[i - 1].used)))) return 'a rung was skipped';
    const view = JSON.stringify(viewOf(g, 'player'));
    for (const hit of view.match(/ANSWER-\d-\d-\d/g) || []) {
      if (!(g.cur && g.cur.revealed && hit === g.boards[g.round][g.cur.col].cells[g.cur.row].a)) return `a player's screen shows ${hit} early`;
    }
    if (view.includes('TIE-ANSWER')) return 'a player sees the tie-break answer';
    if (g.phase === 'over') {
      const w = winners(g);
      const top = Math.max(...g.units.map((u) => u.score));
      if (top > 0 ? !w.length : w.length) return 'winners do not match the top score';
    }
    return null;
  },
};
