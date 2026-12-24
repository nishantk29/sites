// False Alibi: pure game logic, no DOM. Each suspect was alone in one room of the house and says where people were.
// Exactly one suspect is lying: every word of theirs is false, and every word of everyone else's is true. The player
// puts everyone in their rooms and names the liar. A solver proves there is one answer before a puzzle is offered.
// (The folder and address keep the game's first name, Whodunit grid.)

export const LEVELS = ['easy', 'medium', 'hard'];
export const LEVEL_NAMES = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
export const DAILY_LEVEL = 'medium';
// Rooms are a plan of `cols` columns on two floors. Room 0 is top left; rooms read left to right.
const PLANS = { easy: { suspects: 4, cols: 2 }, medium: { suspects: 5, cols: 3 }, hard: { suspects: 6, cols: 3 } };
export const SUSPECT_POOL = ['Ada', 'Bram', 'Cy', 'Dorrie', 'Ezra', 'Freya', 'Gil', 'Hana', 'Imre', 'Jun', 'Kit', 'Lark', 'Mina', 'Nell', 'Oskar', 'Pia'];
export const ROOM_POOL = ['Library', 'Kitchen', 'Cellar', 'Attic', 'Gallery', 'Scullery', 'Study', 'Pantry', 'Parlour', 'Nursery'];

export function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h >>> 0;
}

export function rngFrom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// The UTC calendar date, the only clock the daily puzzle uses.
export const utcDay = (d = new Date()) => d.toISOString().slice(0, 10);

const floor = (room, cols) => Math.floor(room / cols);
const column = (room, cols) => room % cols;
export const nextDoor = (a, b, cols) => Math.abs(floor(a, cols) - floor(b, cols)) + Math.abs(column(a, cols) - column(b, cols)) === 1;

// Is a statement true of an arrangement? where[s] is suspect s's room, or null while unplaced.
// Returns true, false, or null when someone it talks about is not placed yet.
export function truth(st, where, cols) {
  const a = where[st.a];
  const b = st.b == null ? null : where[st.b];
  if (a == null || (st.b != null && b == null)) return null;
  switch (st.t) {
    case 'in': return a === st.v;
    case 'notin': return a !== st.v;
    case 'up': return floor(a, cols) === 0;
    case 'down': return floor(a, cols) === 1;
    case 'next': return nextDoor(a, b, cols);
    case 'apart': return !nextDoor(a, b, cols);
    case 'level': return floor(a, cols) === floor(b, cols);
    case 'split': return floor(a, cols) !== floor(b, cols);
    case 'left': return column(a, cols) < column(b, cols);
    default: throw new Error(`unknown statement ${st.t}`);
  }
}

export function statementText(st, names, roomNames) {
  const who = (s) => (s === st.by ? 'I' : names[s]);
  const was = (s) => (s === st.by ? 'I was' : `${names[s]} was`);
  const both = () => (st.a === st.by ? `${names[st.b]} and I were` : st.b === st.by ? `${names[st.a]} and I were` : `${names[st.a]} and ${names[st.b]} were`);
  switch (st.t) {
    case 'in': return `${was(st.a)} in the ${roomNames[st.v]}.`;
    case 'notin': return `${was(st.a)} not in the ${roomNames[st.v]}.`;
    case 'up': return `${was(st.a)} upstairs.`;
    case 'down': return `${was(st.a)} downstairs.`;
    case 'next': return `${both()} in rooms that share a wall.`;
    case 'apart': return `${both()} in rooms with no shared wall.`;
    case 'level': return `${both()} on the same floor.`;
    case 'split': return `${both()} on different floors.`;
    case 'left': return `${was(st.a)} further left than ${who(st.b) === 'I' ? 'me' : who(st.b)}.`;
    default: return '';
  }
}

// Every way of putting `suspects` in the plan's rooms, one to a room.
function arrangements(suspects, rooms) {
  const out = [];
  const at = [];
  const used = new Array(rooms).fill(false);
  const go = () => {
    if (at.length === suspects) { out.push(at.slice()); return; }
    for (let r = 0; r < rooms; r++) {
      if (used[r]) continue;
      used[r] = true; at.push(r);
      go();
      at.pop(); used[r] = false;
    }
  };
  go();
  return out;
}

// Does the arrangement fit with `liar` lying: all of the liar's statements false and everyone else's true?
const fits = (statements, where, liar, cols) => statements.every((st) => truth(st, where, cols) === (st.by !== liar));

// Every { liar, where } that fits, stopping at `cap`.
export function solve(puzzle, cap = 2) {
  const { cols, statements, names } = puzzle;
  const out = [];
  for (const where of arrangements(names.length, cols * 2)) {
    for (let liar = 0; liar < names.length; liar++) {
      if (fits(statements, where, liar, cols)) out.push({ liar, where });
      if (out.length >= cap) return out;
    }
  }
  return out;
}

// Everything a suspect could say about an arrangement.
function sayings(by, suspects, cols) {
  const out = [];
  for (let a = 0; a < suspects; a++) {
    for (let v = 0; v < cols * 2; v++) out.push({ by, t: 'in', a, v }, { by, t: 'notin', a, v });
    out.push({ by, t: 'up', a }, { by, t: 'down', a });
    for (let b = 0; b < suspects; b++) {
      if (b === a) continue;
      if (a < b) for (const t of ['next', 'apart', 'level', 'split']) out.push({ by, t, a, b });
      out.push({ by, t: 'left', a, b });
    }
  }
  return out;
}

// A statement about the same thing already on the table adds nothing and reads as a repeat.
const topic = (st) => (st.b == null ? `${st.a}-${st.v ?? 'floor'}` : `${Math.min(st.a, st.b)}+${Math.max(st.a, st.b)}`);
// Easy leans on plain statements; harder levels on ones that compare two people.
const WEIGHT = { easy: { in: 3, notin: 1, up: 2, down: 2, next: 2, level: 1, left: 1 }, medium: { in: 1, notin: 1, up: 2, down: 2, next: 3, apart: 1, level: 2, split: 1, left: 2 }, hard: { notin: 1, up: 1, down: 1, next: 3, apart: 2, level: 2, split: 2, left: 3 } };

function pickSaying(pool, level, rng) {
  const total = pool.reduce((sum, st) => sum + (WEIGHT[level][st.t] || 0), 0);
  let at = rng() * total;
  return pool.find((st) => (at -= WEIGHT[level][st.t] || 0) < 0);
}

// The puzzle for a seed. Same seed, same puzzle.
export function generate(seedStr, level = DAILY_LEVEL) {
  const { suspects, cols } = PLANS[level];
  const rng = rngFrom(hashSeed(`${seedStr}|${level}`));
  const all = arrangements(suspects, cols * 2).flatMap((where) => Array.from({ length: suspects }, (_, liar) => ({ liar, where })));
  for (let tries = 0; tries < 200; tries++) {
    const names = shuffle(SUSPECT_POOL.slice(), rng).slice(0, suspects);
    if (new Set(names.map((n) => n[0])).size !== suspects) continue;
    const roomNames = shuffle(ROOM_POOL.slice(), rng).slice(0, cols * 2);
    const where = shuffle([...Array(cols * 2).keys()], rng).slice(0, suspects);
    const liar = Math.floor(rng() * suspects);
    const statements = [];
    let left = all;
    const keep = (st) => left.filter((w) => truth(st, w.where, cols) === (st.by !== w.liar));
    const say = (by) => {
      const taken = new Set(statements.map(topic));
      const plain = statements.filter((st) => st.t === 'in').length;
      const pool = sayings(by, suspects, cols).filter((st) => !taken.has(topic(st))
        && truth(st, where, cols) === (by !== liar) && (st.t !== 'in' || plain === 0) && keep(st).length < left.length);
      const st = pool.length ? pickSaying(pool, level, rng) : null;
      if (st) { statements.push(st); left = keep(st); }
    };
    // Everyone speaks once; then second statements, in a shuffled order, until one answer is left.
    for (let s = 0; s < suspects; s++) say(s);
    for (const s of shuffle([...Array(suspects).keys()], rng)) if (left.length > 1) say(s);
    if (left.length !== 1 || statements.filter((st) => st.by === liar).length === 0) continue;
    if (new Set(statements.map((st) => st.by)).size !== suspects) continue;
    // Drop any second statement the rest already make unnecessary.
    for (const st of shuffle(statements.slice(), rng)) {
      if (statements.filter((o) => o.by === st.by).length < 2) continue;
      const rest = statements.filter((o) => o !== st);
      if (solve({ cols, names, statements: rest }).length === 1) statements.splice(statements.indexOf(st), 1);
    }
    statements.sort((x, y) => x.by - y.by);
    return { seed: seedStr, level, cols, names, roomNames, statements, solution: { liar, where }, text: statements.map((st) => statementText(st, names, roomNames)) };
  }
  throw new Error(`no puzzle for seed ${seedStr}`);
}

// Naming the liar is right only with everyone in the right room.
export function isSolved(puzzle, where, liar) {
  return liar === puzzle.solution.liar && puzzle.solution.where.every((r, s) => where[s] === r);
}

// A hint puts one suspect in the right room: the first who is missing or in the wrong one. Returns null when all are right.
export function hint(puzzle, where) {
  const s = puzzle.solution.where.findIndex((r, i) => where[i] !== r);
  return s === -1 ? null : { suspect: s, room: puzzle.solution.where[s] };
}

export function shareText({ date, mode, level, seconds, wrong = 0, hints = 0, streak = 0 }) {
  const mm = Math.floor(seconds / 60);
  const ss = String(seconds % 60).padStart(2, '0');
  const extras = `${wrong ? ` · ${wrong} wrong ${wrong === 1 ? 'guess' : 'guesses'}` : ''}${hints ? ` · ${hints} ${hints === 1 ? 'hint' : 'hints'}` : ''}`;
  const lines = [`False Alibi ${date}${mode === 'daily' ? '' : ' (practice)'}`, `${LEVEL_NAMES[level]} · ${mm}:${ss}${extras}`];
  if (mode === 'daily') lines.push(`Streak: ${streak} ${streak === 1 ? 'day' : 'days'}`);
  return lines.join('\n');
}
