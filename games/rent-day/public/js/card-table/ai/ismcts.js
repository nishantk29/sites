// Single-observer information-set MCTS (determinized, UCB1) for hidden-information card games. Pure: no DOM, no
// Math.random, no globals. Our own design; see docs/ai-core.md for the algorithm references.
//
// A game plugs in with an adapter (all functions pure; never mutate the state they are given):
//   legalMoves(state, seat)         -> array of moves (any JSON-able value) the seat may play now
//   apply(state, move)              -> new state after the seat to move plays `move`
//   isTerminal(state)               -> boolean
//   reward(state, seat)             -> number in [0, 1] for that seat (1 = win, 0 = loss), read at a terminal state
//   currentSeat(state)              -> the seat that must move
//   determinize(state, seat, rng)   -> a full state in which every hand `seat` cannot see is re-dealt at random from
//                                      what is unseen, consistent with public information. It must read the
//                                      opponents' real hidden cards for nothing but their count. rng() is in [0, 1).
//   moveKey(move)                   -> optional string identity of a move (default JSON.stringify)
//
// search(adapter, state, opts) -> { move, iterations, ms, children: [{ move, visits, value }] }
//   opts: iterations (default 200), maxMillis (default Infinity), exploration (UCB1 constant, default 0.7),
//         seed (default 1), rolloutPolicy(state, moves, rng) -> move (default uniform random), maxRolloutSteps (500).
// The state passed in is the searching seat's real state and the seat must be to move. A fixed seed and an
// iteration limit give the same move every time; a maxMillis cut-off depends on the machine's speed.
//
// createSearch(adapter, state, opts) -> { step(sliceMillis), result(), done } is the same search, run a piece at a time
// so a page can yield between pieces: step() runs whole iterations for about sliceMillis and returns true when the
// search is finished; result() is what search() returns. It is one tree and one random stream, so with an iteration
// limit the answer is the same however it is sliced. maxMillis counts from createSearch(), time between steps included.
import { createRng } from '../cards.js';

const now = () => globalThis.performance.now();
const pickOne = (list, rng) => list[Math.floor(rng() * list.length)];

export function createSearch(adapter, state, opts = {}) {
  const { iterations = 200, maxMillis = Infinity, exploration = 0.7, seed = 1, maxRolloutSteps = 500 } = opts;
  const rollout = opts.rolloutPolicy || ((s, moves, r) => pickOne(moves, r));
  const keyOf = adapter.moveKey || ((m) => JSON.stringify(m));
  const rng = createRng(seed);
  const t0 = now();
  const deadline = t0 + maxMillis;
  const seat = adapter.currentSeat(state);
  const rootMoves = adapter.legalMoves(state, seat);
  const single = rootMoves.length <= 1;
  const root = { kids: new Map() };
  let its = 0;
  let finished = single;

  // One iteration. Returns false when the deadline cut the rollout short (the iteration is then discarded).
  const iterate = () => {
    let s = adapter.determinize(state, seat, rng);
    let node = root;
    const path = [];
    // selection, then expand one untried move
    while (!adapter.isTerminal(s)) {
      const who = adapter.currentSeat(s);
      const keyed = adapter.legalMoves(s, who).map((m) => [keyOf(m), m]);
      if (!keyed.length) break;
      const tried = keyed.filter(([k]) => node.kids.has(k));
      for (const [k] of tried) node.kids.get(k).avail += 1;
      const fresh = keyed.filter(([k]) => !node.kids.has(k));
      let kid;
      if (fresh.length) {
        const [k, m] = pickOne(fresh, rng);
        kid = { move: m, seat: who, kids: new Map(), visits: 0, value: 0, avail: 1 };
        node.kids.set(k, kid);
      } else {
        let best = -Infinity;
        for (const [k] of tried) {
          const c = node.kids.get(k);
          const u = c.visits === 0 ? Infinity : c.value / c.visits + exploration * Math.sqrt(Math.log(c.avail) / c.visits);
          if (u > best) { best = u; kid = c; }
        }
      }
      s = adapter.apply(s, kid.move);
      path.push(kid);
      node = kid;
      if (fresh.length) break;
    }
    // rollout with the policy to the end of the game, giving up (and discarding the iteration) at the deadline
    let aborted = false;
    for (let step = 1; !adapter.isTerminal(s) && step <= maxRolloutSteps; step += 1) {
      if (step % 8 === 0 && now() > deadline) { aborted = true; break; }
      const moves = adapter.legalMoves(s, adapter.currentSeat(s));
      if (!moves.length) break;
      s = adapter.apply(s, rollout(s, moves, rng));
    }
    if (aborted) return false;
    for (const k of path) { k.visits += 1; k.value += adapter.reward(s, k.seat); }
    its += 1;
    return true;
  };

  // Runs whole iterations until the slice is used up (a slice never cuts an iteration short, so slicing cannot change
  // the answer), the iteration limit is reached or the overall deadline passes. Returns true when the search is finished.
  const step = (sliceMillis = Infinity) => {
    if (finished) return true;
    const sliceEnd = now() + sliceMillis;
    for (;;) {
      if (its >= iterations || now() >= deadline) { finished = true; break; }
      if (!iterate()) { finished = true; break; }
      if (now() >= sliceEnd) break;
    }
    if (its >= iterations) finished = true;
    return finished;
  };

  const result = () => {
    if (single) return { move: rootMoves[0] ?? null, iterations: 0, ms: now() - t0, children: [] };
    const children = rootMoves.map((m) => {
      const c = root.kids.get(keyOf(m));
      return { move: m, visits: c ? c.visits : 0, value: c && c.visits ? c.value / c.visits : 0 };
    });
    let best = children[0];
    for (const c of children) if (c.visits > best.visits || (c.visits === best.visits && c.value > best.value)) best = c;
    return { move: best.move, iterations: its, ms: now() - t0, children };
  };

  return { step, result, get done() { return finished; } };
}

export function search(adapter, state, opts = {}) {
  const s = createSearch(adapter, state, opts);
  s.step(Infinity);
  return s.result();
}
