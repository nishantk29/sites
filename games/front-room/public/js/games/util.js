// Small pure helpers the three games share. They run on the server and in tests, so no DOM here.
export const shuffle = (list, rng) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const pick = (list, rng) => list[Math.floor(rng() * list.length)];
export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const fail = (error) => ({ error });

// Everyone at the table, in seat order, with their score. Every game's screen view carries this.
export const table = (s) => s.order.map((id) => ({ id, name: s.names[id], score: s.scores[id] || 0 }));

// Highest score first; ties share a place (1, 1, 3).
export function standings(s) {
  const rows = table(s).sort((a, b) => b.score - a.score);
  let place = 0, last = null;
  return rows.map((r, i) => { if (r.score !== last) { place = i + 1; last = r.score; } return { ...r, place }; });
}

// A new player's row in any game.
export const seat = (s, p) => ({ ...s, order: [...s.order, p.id], names: { ...s.names, [p.id]: p.name }, scores: { ...s.scores, [p.id]: 0 } });
export function unseat(s, id) {
  const names = { ...s.names }, scores = { ...s.scores };
  delete names[id]; delete scores[id];
  return { ...s, order: s.order.filter((x) => x !== id), names, scores };
}
