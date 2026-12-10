// Plays random full games through the engine at every table size and both modes, checking the rules hold end to end.
//   node scripts/sim-games.mjs [gamesPerCase]     (also run by test/sim.test.js)
import * as E from '../public/js/engine.js';

// The ends of the range and a middle value; every lap count is covered by test/engine.test.js.
function shuffled(a, rnd) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const SIM_LAPS = [1, 2, 6]; // there is no practical lap limit; 6 is past the old cap of 5

export function simulate(perCase = 20) {
  const stats = { games: 0, rounds: 0, steps: 0, ties: 0 };
  for (let n = E.MIN_PLAYERS; n <= E.MAX_PLAYERS; n++) for (const mode of E.MODES) for (const laps of SIM_LAPS) for (let k = 0; k < perCase; k++) {
    let seed = (n * 7919 + k * 104729 + (mode === 'grid' ? 13 : 0) + (laps === 1 ? 977 : laps === 6 ? 3571 : 0)) >>> 0;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const target = E.MIN_TARGET + Math.floor(rnd() * (E.MAX_TARGET - E.MIN_TARGET + 1));
    let s = E.createGame({ names: Array.from({ length: n }, (_, i) => `P${i}`), mode, target, laps, seed: Math.floor(rnd() * 2 ** 32) });
    let guard = 0, clues = 0; // clues: turns taken in this round's clue phase, checked against the laps setting
    let spoke = new Map(); // player -> clues given this round
    while (s.phase !== 'over') {
      if (++guard > 20000) throw new Error(`no end: n=${n} ${mode} target ${target}`);
      const r = s.round, before = s.scores.reduce((a, b) => a + b, 0);
      if (rnd() < 0.12) { // the Host moves people round the table at any moment; it must change nothing but the seat order
        const ring = shuffled(Array.from({ length: n }, (_, i) => i), rnd), keep = { names: s.names, scores: s.scores, spies: s.round.spies, phase: s.phase, turn: s.round.turn, accused: s.round.accused };
        const speaker = s.phase === 'clues' ? E.clueSeat(s.round, n, s.round.turn) : null, bef = s;
        s = E.apply(s, { type: 'RESEAT', seats: ring });
        const k2 = { names: s.names, scores: s.scores, spies: s.round.spies, phase: s.phase, turn: s.round.turn, accused: s.round.accused };
        if (JSON.stringify(keep) !== JSON.stringify(k2)) throw new Error('a reseat changed more than the seat order');
        if (speaker !== null && E.clueSeat(s.round, n, s.round.turn) !== speaker) throw new Error('a reseat changed whose turn it is');
        if (s.phase === 'clues') for (let t = 0; t <= s.round.turn; t++) if (E.clueSeat(s.round, n, t) !== E.clueSeat(bef.round, n, t)) throw new Error('a reseat changed a clue already given');
      }
      let a = { type: 'NEXT' };
      if (s.phase === 'vote') {
        const x = rnd();
        if (x < 0.1) a = { type: 'VOTE', seat: null };
        else if (x < 0.3) { const p = shuffled(Array.from({ length: n }, (_, i) => i), rnd); a = { type: 'VOTE', tied: p.slice(0, 2 + Math.floor(rnd() * 2)) }; }
        else a = { type: 'VOTE', seat: Math.floor(rnd() * n) };
      } else if (s.phase === 'tievote') a = { type: 'BREAK_TIE', seat: r.tied[Math.floor(rnd() * r.tied.length)] };
      if (s.phase === 'guess') a = r.mode === 'grid' ? { type: 'GUESS', word: r.grid[Math.floor(rnd() * r.grid.length)] } : { type: 'GUESS', right: rnd() < 0.4 };
      const next = E.apply(s, a);
      if (next === s) throw new Error(`stuck in ${s.phase} (n=${n}, ${mode})`);
      if (s.phase === 'deal' || next.phase === 'pass') if (next.round && next.round.spies.length !== E.spyCount(n)) throw new Error('wrong Odd Card count');
      if (next.phase === 'flip') { const d = next.round.delta.reduce((x, y) => x + y, 0); if (d <= 0) throw new Error('a round must score'); stats.rounds++; if (next.round.outcome === 'escape') stats.ties++; }
      if (next.scores.reduce((x, y) => x + y, 0) < before) throw new Error('scores went down');
      if (s.phase === 'clues') { const who = E.clueSeat(s.round, n, s.round.turn); spoke.set(who, (spoke.get(who) || 0) + 1); }
      if (s.phase === 'clues') { clues++; if (next.phase === 'vote') {
        if (spoke.size !== n || [...spoke.values()].some(c => c !== laps)) throw new Error(`every player must speak exactly ${laps} times (n=${n})`);
        spoke = new Map(); if (clues !== laps * n) throw new Error(`${clues} clues, expected ${laps * n} (n=${n}, ${laps} lap)`); clues = 0; } }
      s = next; stats.steps++;
    }
    const top = Math.max(...s.scores);
    if (top < s.target || s.win.leaders.length !== 1) throw new Error(`ended without a lone leader at the target (n=${n})`);
    const again = E.apply(s, { type: 'NEXT' });
    if (again !== s) throw new Error('over is not terminal');
    stats.games++;
  }
  return stats;
}
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) console.log(simulate(Number(process.argv[2]) || 20));
