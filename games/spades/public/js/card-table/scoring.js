// Scoring interface. The kit does not score anything: a game supplies a scoring object and the kit checks its shape
// and ranks the result. Each game owns its rules, so every game's scoring lives in that game's engine.
//
//   defineScoring({
//     name: 'Hearts',
//     score(state) -> { [seatId]: number },   // points for this round or hand, keyed by seat
//     isOver(state) -> boolean,                // true when the game has ended (optional; default never)
//   })

export function defineScoring({ name, score, isOver = () => false } = {}) {
  if (typeof name !== 'string' || !name.trim()) throw new TypeError('scoring needs a name');
  if (typeof score !== 'function') throw new TypeError('scoring needs a score(state) function');
  if (typeof isOver !== 'function') throw new TypeError('isOver must be a function');
  return Object.freeze({ name, score, isOver });
}

export function scoreRound(scoring, state) {
  const totals = scoring.score(state);
  if (!totals || typeof totals !== 'object') throw new TypeError('score() must return an object');
  for (const [seat, points] of Object.entries(totals)) {
    if (!Number.isFinite(points)) throw new TypeError(`seat ${seat} has a non-numeric score`);
  }
  return totals;
}

// Highest first. Equal scores share a place ("1, 1, 3"), the usual competition ranking.
export function leaderboard(totals) {
  const rows = Object.entries(totals).map(([seat, points]) => ({ seat, points }));
  rows.sort((a, b) => b.points - a.points);
  let place = 0;
  let last = null;
  return rows.map((row, i) => {
    if (row.points !== last) {
      place = i + 1;
      last = row.points;
    }
    return { ...row, place };
  });
}
