// Code Breaker engine: pure ES module, no DOM. Every function takes its inputs (rng, storage, clock) as arguments.
// A puzzle is a secret code of symbol ids. Play any time, as many cases as you like; each case is a fresh random code.
import { DOSSIERS, dossierAt } from './dossiers.js';

// Eight pegs. Each one differs in colour AND letter AND shape, so no player ever needs to tell colours apart.
export const SYMBOLS = [
  { id: 0, key: 'ruby', name: 'Ruby', color: '#F2605F', letter: 'R', shape: 'circle' },
  { id: 1, key: 'blue', name: 'Blue', color: '#5B97FF', letter: 'B', shape: 'square' },
  { id: 2, key: 'green', name: 'Green', color: '#43C783', letter: 'G', shape: 'triangle' },
  { id: 3, key: 'yellow', name: 'Yellow', color: '#F4D14F', letter: 'Y', shape: 'diamond' },
  { id: 4, key: 'purple', name: 'Purple', color: '#B085FF', letter: 'P', shape: 'hexagon' },
  { id: 5, key: 'amber', name: 'Amber', color: '#F58E45', letter: 'A', shape: 'star' },
  { id: 6, key: 'teal', name: 'Teal', color: '#3CCBDC', letter: 'T', shape: 'cross' },
  { id: 7, key: 'pink', name: 'Pink', color: '#F59BC8', letter: 'M', shape: 'pentagon' },
];

export const DIFFICULTIES = {
  easy: { id: 'easy', label: 'Easy', name: 'Rookie', slots: 4, symbols: 6, duplicates: false, guesses: 10 },
  medium: { id: 'medium', label: 'Medium', name: 'Detective', slots: 4, symbols: 6, duplicates: true, guesses: 10 },
  hard: { id: 'hard', label: 'Hard', name: 'Inspector', slots: 4, symbols: 8, duplicates: true, guesses: 10 },
  expert: { id: 'expert', label: 'Expert', name: 'Mastermind', slots: 5, symbols: 8, duplicates: true, guesses: 12 },
};
export const DIFFICULTY_ORDER = ['easy', 'medium', 'hard', 'expert'];
export const DEFAULT_DIFFICULTY = 'medium';
export const MAX_HINTS = 3;
export const RECENT_WINDOW_MS = 4 * 60 * 60 * 1000;
export const RECENT_KEY = 'cb:recent';
export const GAME_KEY = 'cb:game';

export const config = (id) => {
  const c = DIFFICULTIES[id];
  if (!c) throw new RangeError(`Unknown difficulty: ${id}`);
  return c;
};
export const symbolsFor = (id) => SYMBOLS.slice(0, config(id).symbols);

// ---- randomness ----
export function cryptoRng() {
  const g = globalThis.crypto;
  if (g && g.getRandomValues) { const b = new Uint32Array(1); return () => { g.getRandomValues(b); return b[0] / 4294967296; }; }
  return Math.random;
}
export function makeRng(seed) { // mulberry32, for tests and repeatable sims
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---- feedback ----
// exact: right symbol in the right slot. misplaced: right symbol, wrong slot. Duplicates are matched one for one:
// a symbol the code holds twice can earn at most two pegs, however many times you guess it.
export function scoreGuess(secret, guess) {
  const n = secret.length;
  let exact = 0;
  const sCount = new Array(8).fill(0), gCount = new Array(8).fill(0);
  for (let i = 0; i < n; i++) {
    if (secret[i] === guess[i]) exact++;
    else { sCount[secret[i]]++; gCount[guess[i]]++; }
  }
  let misplaced = 0;
  for (let s = 0; s < 8; s++) misplaced += Math.min(sCount[s], gCount[s]);
  return { exact, misplaced };
}

export function validateGuess(difficulty, guess) {
  const c = config(difficulty);
  if (!Array.isArray(guess) || guess.length !== c.slots) return { ok: false, error: `Fill all ${c.slots} slots, then check your guess.` };
  for (const s of guess) if (!Number.isInteger(s) || s < 0 || s >= c.symbols) return { ok: false, error: 'That peg is not used at this rank. Pick another one.' };
  if (!c.duplicates && new Set(guess).size !== guess.length) return { ok: false, error: 'On Rookie, each peg can only be used once. Swap out the repeat.' };
  return { ok: true };
}

// ---- the code space ----
const permCache = {};
function permutations(n, k) {
  const out = [];
  const cur = [], used = new Array(n).fill(false);
  (function rec() {
    if (cur.length === k) { out.push(cur.slice()); return; }
    for (let s = 0; s < n; s++) if (!used[s]) { used[s] = true; cur.push(s); rec(); cur.pop(); used[s] = false; }
  })();
  return out;
}
export function codeCount(difficulty) {
  const c = config(difficulty);
  if (c.duplicates) return c.symbols ** c.slots;
  let t = 1; for (let i = 0; i < c.slots; i++) t *= c.symbols - i;
  return t;
}
export function codeAt(difficulty, index) {
  const c = config(difficulty);
  if (!c.duplicates) {
    const list = permCache[difficulty] || (permCache[difficulty] = permutations(c.symbols, c.slots));
    return list[index].slice();
  }
  const code = new Array(c.slots);
  let x = index;
  for (let i = c.slots - 1; i >= 0; i--) { code[i] = x % c.symbols; x = Math.floor(x / c.symbols); }
  return code;
}
export const codeKey = (difficulty, code) => `${difficulty}:${code.join('')}`;

// ---- freshness: remember what you played in the last four hours ----
export const emptyRecent = () => ({ codes: {}, dossiers: {} });

export function pruneRecent(recent, now) {
  const keep = (m) => Object.fromEntries(Object.entries(m || {}).filter(([, t]) => Number.isFinite(t) && now - t < RECENT_WINDOW_MS && t <= now + 60000));
  return { codes: keep(recent && recent.codes), dossiers: keep(recent && recent.dossiers) };
}

export function loadRecent(storage, now) {
  try { return pruneRecent(JSON.parse(storage.getItem(RECENT_KEY)) || emptyRecent(), now); } catch { return emptyRecent(); }
}
export function saveRecent(storage, recent) {
  try { storage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch { /* private mode: freshness just resets */ }
}

export function rememberCase(recent, difficulty, code, dossierId, now) {
  return {
    codes: { ...recent.codes, [codeKey(difficulty, code)]: now },
    dossiers: { ...recent.dossiers, [String(dossierId)]: now },
  };
}

// A code you have not seen in the last four hours. A handful of random draws almost always lands on one; if the
// random source is unlucky (or the space is nearly spent) we walk the space from the draw, so a fresh code is
// found whenever one exists. If every code was played inside the window, the one played longest ago comes back.
export function generateCode(difficulty, { rng = cryptoRng(), recent = emptyRecent() } = {}) {
  const N = codeCount(difficulty);
  const seen = recent.codes || {};
  const isFresh = (code) => !(codeKey(difficulty, code) in seen);
  for (let i = 0; i < 24; i++) {
    const code = codeAt(difficulty, Math.floor(rng() * N) % N);
    if (isFresh(code)) return code;
  }
  const start = Math.floor(rng() * N) % N;
  let oldest = null, oldestAt = Infinity;
  for (let k = 0; k < N; k++) {
    const code = codeAt(difficulty, (start + k) % N);
    const t = seen[codeKey(difficulty, code)];
    if (t === undefined) return code;
    if (t < oldestAt) { oldestAt = t; oldest = code; }
  }
  return oldest;
}

export function pickDossier(rng = cryptoRng(), recent = emptyRecent()) {
  const seen = recent.dossiers || {};
  const fresh = [];
  for (let i = 0; i < DOSSIERS.length; i++) if (!(String(i) in seen)) fresh.push(i);
  if (fresh.length) return dossierAt(fresh[Math.floor(rng() * fresh.length) % fresh.length]);
  let best = 0, bestAt = Infinity;
  for (let i = 0; i < DOSSIERS.length; i++) { const t = seen[String(i)]; if (t < bestAt) { bestAt = t; best = i; } }
  return dossierAt(best);
}

// ---- a game ----
// { v, difficulty, secret, dossier, guesses: [{ guess, exact, misplaced }], hints: [{ kind, slot|symbol, after }],
//   status: 'playing' | 'won' | 'lost', startedAt }
export function newGame({ difficulty = DEFAULT_DIFFICULTY, rng = cryptoRng(), recent = emptyRecent(), now = Date.now() } = {}) {
  config(difficulty);
  const secret = generateCode(difficulty, { rng, recent });
  const dossier = pickDossier(rng, recent);
  return { v: 1, difficulty, secret, dossier, guesses: [], hints: [], status: 'playing', startedAt: now };
}

// Starts a case and records it, so the following cases within four hours are different.
export function startCase({ difficulty, storage, rng = cryptoRng(), now = Date.now() }) {
  const recent = loadRecent(storage, now);
  const game = newGame({ difficulty, rng, recent, now });
  saveRecent(storage, rememberCase(recent, difficulty, game.secret, game.dossier.id, now));
  return game;
}

export function submitGuess(game, guess) {
  if (game.status !== 'playing') throw new Error('This case is closed.');
  const v = validateGuess(game.difficulty, guess);
  if (!v.ok) throw new RangeError(v.error);
  const c = config(game.difficulty);
  const { exact, misplaced } = scoreGuess(game.secret, guess);
  const guesses = [...game.guesses, { guess: guess.slice(), exact, misplaced }];
  const status = exact === c.slots ? 'won' : guesses.length >= c.guesses ? 'lost' : 'playing';
  return { ...game, guesses, status };
}

export const guessesLeft = (game) => config(game.difficulty).guesses - game.guesses.length;
export const hintsLeft = (game) => Math.max(0, MAX_HINTS - game.hints.length);

// ---- what the player can already rule out ----
// Symbols a guess proved absent (it scored nothing) plus symbols a hint eliminated.
export function knownAbsent(game) {
  const out = new Set();
  for (const g of game.guesses) if (g.exact + g.misplaced === 0) for (const s of g.guess) out.add(s);
  for (const h of game.hints) if (h.kind === 'eliminate') out.add(h.symbol);
  return out;
}
export function revealedSlots(game) {
  const out = {};
  for (const h of game.hints) if (h.kind === 'reveal') out[h.slot] = game.secret[h.slot];
  return out;
}

// ---- hints ----
// Optional and free of penalties: a hint is counted, shown in the case file, and never held against you.
// 'eliminate' names one symbol that is not in the code. 'reveal' shows one slot you have not confirmed.
// 'auto' alternates, starting with an elimination.
export function eliminationOptions(game) {
  const c = config(game.difficulty);
  const absent = knownAbsent(game);
  const inCode = new Set(game.secret);
  const out = [];
  for (let s = 0; s < c.symbols; s++) if (!inCode.has(s) && !absent.has(s)) out.push(s);
  return out;
}
export function revealOptions(game) {
  const c = config(game.difficulty);
  const known = revealedSlots(game);
  const open = [];
  for (let i = 0; i < c.slots; i++) if (!(i in known)) open.push(i);
  const last = game.guesses[game.guesses.length - 1];
  const stillWrong = last ? open.filter((i) => last.guess[i] !== game.secret[i]) : open;
  return stillWrong.length ? stillWrong : open;
}

export function applyHint(game, { rng = cryptoRng(), kind = 'auto' } = {}) {
  if (game.status !== 'playing') return { game, error: 'This case is closed.' };
  if (hintsLeft(game) === 0) return { game, error: 'You have used all your hints for this case.' };
  const elim = eliminationOptions(game), reveal = revealOptions(game);
  let pick = kind;
  if (pick === 'auto') pick = (game.hints.length % 2 === 0 ? elim.length : 0) ? 'eliminate' : reveal.length ? 'reveal' : 'eliminate';
  const pool = pick === 'eliminate' ? elim : reveal;
  if (!pool.length) return { game, error: 'There is nothing left for a hint to show. This one was not used.' };
  const v = pool[Math.floor(rng() * pool.length) % pool.length];
  const hint = pick === 'eliminate' ? { kind: 'eliminate', symbol: v, after: game.guesses.length } : { kind: 'reveal', slot: v, symbol: game.secret[v], after: game.guesses.length };
  return { game: { ...game, hints: [...game.hints, hint] }, hint };
}

// ---- deduction ----
const letters = (arr) => [...new Set(arr)].map((s) => SYMBOLS[s].letter).join(', ');
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : w.endsWith('s') ? 'es' : 's'}`;

export function deductionNotes(game, index) {
  const c = config(game.difficulty);
  const g = game.guesses[index];
  const total = g.exact + g.misplaced;
  const notes = [];
  if (g.exact === c.slots) return ['Every peg is in the right slot. You cracked it.'];
  if (total === 0) notes.push(new Set(g.guess).size === 1 ? `${letters(g.guess)} is not in the code. You can rule it out.` : `None of ${letters(g.guess)} are in the code. You can rule them out.`);
  else if (total === c.slots) notes.push(`All ${c.slots} pegs are in the code. Only the order is wrong.`);
  else {
    const lead = `${total} of your ${c.slots} pegs ${total === 1 ? 'is' : 'are'} in the code`;
    if (!g.misplaced) notes.push(`${lead}, in the right slot.`);
    else if (!g.exact) notes.push(`${lead}, but in the wrong slot.`);
    else notes.push(`${lead}: ${g.exact} in the right slot, ${g.misplaced} in the wrong slot.`);
  }
  if (g.exact === 0 && total > 0 && total < c.slots) notes.push('Try them in other slots.');
  return notes;
}

function constraintsOf(game) {
  const list = [];
  const hints = [...game.hints];
  const push = (after) => { while (hints.length && hints[0].after <= after) list.push({ hint: hints.shift() }); };
  push(0);
  game.guesses.forEach((g, i) => { list.push({ guess: g }); push(i + 1); });
  push(Infinity);
  return list;
}

// How many codes still fit everything known after each step (hints and guesses in the order they happened).
// curve[0] is the whole code space. One pass over the space: each code stops at the first step it fails.
export function possibilityCurve(game) {
  const list = constraintsOf(game);
  const curve = new Array(list.length + 1).fill(0);
  const N = codeCount(game.difficulty);
  for (let i = 0; i < N; i++) {
    const code = codeAt(game.difficulty, i);
    let k = 0;
    for (; k < list.length; k++) {
      const c = list[k];
      if (c.guess) { const r = scoreGuess(code, c.guess.guess); if (r.exact !== c.guess.exact || r.misplaced !== c.guess.misplaced) break; }
      else if (c.hint.kind === 'reveal') { if (code[c.hint.slot] !== c.hint.symbol) break; }
      else if (code.includes(c.hint.symbol)) break;
    }
    for (let j = 0; j <= k; j++) curve[j]++;
  }
  return curve;
}
export const possibilitiesLeft = (game) => { const c = possibilityCurve(game); return c[c.length - 1]; };

export function hintText(game, hint) {
  const s = SYMBOLS[hint.symbol];
  return hint.kind === 'eliminate' ? `${s.name} (${s.letter}) is not in the code.` : `Slot ${hint.slot + 1} is ${s.name} (${s.letter}).`;
}

// The case file: every step in order, with the deductions the clues allow. Safe to show during play and after the reveal.
export function actionLog(game) {
  const c = config(game.difficulty);
  const list = constraintsOf(game);
  const curve = possibilityCurve(game);
  const log = [{ type: 'open', text: `${game.dossier.codename}: ${c.slots} slots, ${c.symbols} kinds of peg, ${c.duplicates ? 'repeats allowed' : 'no repeats'}, ${c.guesses} guesses.` }];
  let gi = 0, hn = 0;
  list.forEach((item, k) => {
    const left = curve[k + 1];
    if (item.guess) {
      const index = gi++;
      log.push({ type: 'guess', n: index + 1, guess: item.guess.guess, exact: item.guess.exact, misplaced: item.guess.misplaced, notes: deductionNotes(game, index), possibilities: left });
    } else {
      hn++;
      log.push({ type: 'hint', n: hn, kind: item.hint.kind, symbol: item.hint.symbol, slot: item.hint.slot, text: hintText(game, item.hint), possibilities: left });
    }
  });
  if (game.status === 'won') log.push({ type: 'end', result: 'won', text: `You cracked it in ${plural(game.guesses.length, 'guess')}${game.hints.length ? ` with ${plural(game.hints.length, 'hint')}` : ''}.` });
  if (game.status === 'lost') log.push({ type: 'end', result: 'lost', text: `The vault held. The code was ${game.secret.map((s) => SYMBOLS[s].letter).join(' ')}.` });
  return log;
}

// ---- saving a case in progress (so Home never loses your place) ----
export function saveGame(storage, game) {
  try { if (game && game.status === 'playing') storage.setItem(GAME_KEY, JSON.stringify(game)); else storage.removeItem(GAME_KEY); } catch { /* ignore */ }
}
export function loadGame(storage) {
  try {
    const g = JSON.parse(storage.getItem(GAME_KEY));
    if (!g || g.v !== 1 || !DIFFICULTIES[g.difficulty] || g.status !== 'playing') return null;
    if (!validateGuess(g.difficulty, g.secret).ok || !Array.isArray(g.guesses) || !Array.isArray(g.hints)) return null;
    for (const x of g.guesses) if (!validateGuess(g.difficulty, x.guess).ok) return null;
    return g;
  } catch { return null; }
}
