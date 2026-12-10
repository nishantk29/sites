// Pure logic for the line view data (no network, no files): from the stop sequence of every trip on a line,
// work out one ordered station list from one end to the other, with its branches and where the line skips stops.

// A short turn runs one unbroken stretch of a longer trip; a trip that skips stops is a different service.
const isStretch = (small, big) => {
  const i = big.indexOf(small[0]);
  return i >= 0 && small.every((s, k) => big[i + k] === s);
};

/** Merge stop sequences into one order. The longest sequence is the backbone; stops only other sequences
 *  have go right after the stop they follow, so a branch ends up as one contiguous run next to its junction. */
export function mergeOrder(patterns) {
  const pats = [...patterns].sort((a, b) => b.length - a.length);
  const order = [...pats[0]];
  for (const p of pats.slice(1)) {
    let prev = -1;
    let pending = [];
    const flush = (anchor) => {
      if (!pending.length) return;
      const at = prev >= 0 ? prev + 1 : anchor >= 0 ? 0 : order.length; // new far-end terminals go at the top
      order.splice(at, 0, ...pending);
      pending = [];
    };
    for (const s of p) {
      const i = order.indexOf(s);
      if (i < 0) { pending.push(s); continue; }
      flush(i);
      prev = order.indexOf(s);
    }
    flush(-1);
  }
  return order;
}

/** Stops another route makes between two stops this line runs straight through (the line is express there). */
export function skippedBetween(a, b, others) {
  let best = [];
  for (const o of others) {
    const i = o.indexOf(a); if (i < 0) continue;
    const j = o.indexOf(b); if (j < 0) continue;
    const mid = i < j ? o.slice(i + 1, j) : o.slice(j + 1, i).reverse();
    if (mid.length > best.length) best = mid;
  }
  return best;
}

/**
 * @param {object} o
 * @param {Array<{seq: string[], n: number}>} o.patterns   trip stop sequences, all running the same way, with trip counts
 * @param {(id: string) => string} o.nameOf
 * @param {(id: string) => number} o.latOf
 * @param {string[][]} [o.others]                           stop sequences of the other routes, for the skip notes
 * @param {number} [o.minShare]                             drop a sequence run by fewer than this share of trips (0 to keep all)
 * @param {(order: string[]) => boolean} [o.reverse]        true to show the order backwards; default: northernmost end first
 * @param {number} [o.rareShare]                            a sequence below this share of trips is dropped when its stops are all on the others
 * @param {boolean} [o.flat]                               one run, no branches (lines whose trips end at many different stations)
 * @param {string} [o.word]                                 "branch" (default) or e.g. "service"
 */
export function buildLine({ patterns, nameOf, latOf, others = [], minShare = 0, rareShare = 0.02, flat = false, reverse, word = 'branch' }) {
  const total = patterns.reduce((s, p) => s + p.n, 0);
  let pats = patterns.filter((p) => p.seq.length > 1 && p.n / total >= minShare);
  // A sequence that is only one stretch of a longer one (a short turn) adds no stop and no branch.
  pats = pats.filter((p, i) => !pats.some((q, j) => j !== i && (q.seq.length > p.seq.length || (q.seq.length === p.seq.length && j < i)) && isStretch(p.seq, q.seq)));
  const everyTrip = pats; // "some trains" is judged against all trips, not just the ones kept as branches
  // Drop a rare sequence when every stop it makes is already on the others: it only adds noise.
  for (const p of [...pats].sort((a, b) => a.n - b.n)) {
    const rest = pats.filter((q) => q !== p);
    if (p.n / total < rareShare && rest.length && p.seq.every((id) => rest.some((q) => q.seq.includes(id)))) pats = rest;
  }
  let order = mergeOrder(pats.map((p) => p.seq));
  const flip = reverse ? reverse(order) : latOf(order[0]) < latOf(order.at(-1));
  if (flip) { order = order.reverse(); pats = pats.map((p) => ({ ...p, seq: [...p.seq].reverse() })); }

  // A stop's branch is which end stations the trips that stop there run between. Trips that only differ in
  // which stops they skip (local and express) still reach the same ends, so they stay one run.
  const endsOf = (id) => {
    const here = pats.filter((p) => p.seq.includes(id));
    return { F: [...new Set(here.map((p) => p.seq[0]))].sort(), L: [...new Set(here.map((p) => p.seq.at(-1)))].sort() };
  };
  // "Some trains": fewer than 90% of the trips that run between those ends actually stop there.
  const partial = (id) => {
    const { F, L } = endsOf(id);
    const pool = everyTrip.filter((p) => F.includes(p.seq[0]) && L.includes(p.seq.at(-1)));
    return pool.filter((p) => p.seq.includes(id)).reduce((n, p) => n + p.n, 0) < 0.9 * pool.reduce((n, p) => n + p.n, 0);
  };
  const firsts = new Set(pats.map((p) => p.seq[0])), lasts = new Set(pats.map((p) => p.seq.at(-1)));
  const edges = new Set(pats.flatMap((p) => p.seq.slice(0, -1).map((s, i) => `${s}>${p.seq[i + 1]}`)));

  const segs = [];
  for (const id of order) {
    const { F, L } = endsOf(id);
    const key = flat ? '/' : `${F.join(',')}/${L.join(',')}`;
    const last = segs.at(-1);
    if (last && last.key === key) last.st.push(id);
    else segs.push({ key, st: [id] });
  }
  // A run between two runs of the same kind is a stretch only some trains stop at (a local stretch), not a branch.
  const forced = new Set();
  for (let i = 1; i < segs.length - 1; ) {
    if (segs[i - 1].key === segs[i + 1].key && segs[i].key !== segs[i - 1].key) {
      for (const id of segs[i].st) forced.add(id);
      segs.splice(i - 1, 3, { key: segs[i - 1].key, st: [...segs[i - 1].st, ...segs[i].st, ...segs[i + 1].st] });
      i = Math.max(1, i - 1);
    } else i++;
  }
  const label = (key) => {
    if (flat) return '';
    const [F, L] = key.split('/').map((x) => x.split(','));
    const ends = [...(F.length < firsts.size ? F : []), ...(L.length < lasts.size ? L : [])];
    const names = [...new Set(ends.map(nameOf))];
    if (!names.length) return '';
    if (names.length > 2) return 'Some branches';
    return `${names.join(' and ')} ${names.length > 1 ? (word === 'branch' ? 'branches' : `${word}s`) : word}`;
  };
  return {
    segs: segs.map((g) => ({
      label: label(g.key),
      st: g.st.map((id, i) => {
        const next = g.st[i + 1];
        const skip = next && edges.has(`${id}>${next}`) ? skippedBetween(id, next, others).filter((s) => !order.includes(s)) : [];
        const some = forced.has(id) || partial(id);
        return some ? [id, skip, 1] : skip.length ? [id, skip] : [id];
      }),
    })),
    ends: [order[0], order.at(-1)],
  };
}

/**
 * A LIRR branch: several ways in from the city (Penn Station, Grand Central, Atlantic Terminal, ...) that all meet at
 * Jamaica, then one run out to the end of the branch. Each way in is its own run, so they never interleave.
 * @param {string} o.pivot  station id of Jamaica
 * @param {RegExp} o.nyc    matches the city-end station names
 */
export function buildLirrLine({ patterns, nameOf, pivot, nyc }) {
  const cityFirst = patterns.map((p) => ({ ...p, seq: !nyc.test(nameOf(p.seq[0])) && nyc.test(nameOf(p.seq.at(-1))) ? [...p.seq].reverse() : p.seq }));
  const east = [], chains = new Map();
  for (const p of cityFirst) {
    const j = p.seq.indexOf(pivot); if (j < 0) continue;
    if (p.seq.length - j > 1) east.push({ seq: p.seq.slice(j), n: p.n });
    if (j > 0) { const k = p.seq[0]; chains.set(k, [...(chains.get(k) || []), p.seq.slice(0, j)]); }
  }
  for (const [k, list] of chains) chains.set(k, mergeOrder(list));
  const count = new Map();
  for (const c of chains.values()) for (const id of c) count.set(id, (count.get(id) || 0) + 1);
  const segs = [], shared = [];
  for (const [origin, c] of chains) {
    const own = [];
    for (const id of c) { if (count.get(id) > 1) break; own.push(id); }
    if (own.length) segs.push({ label: `From ${nameOf(origin)}`, st: own.map((id) => [id]) });
    shared.push(c.slice(own.length));
  }
  const trunk = shared.some((c) => c.length) ? mergeOrder(shared.filter((c) => c.length)) : [];
  const out = buildLine({ patterns: east, nameOf, latOf: () => 0, reverse: () => false, rareShare: 1.1, flat: true });
  const first = out.segs[0];
  if (segs.length) first.label = `${nameOf(pivot)} and beyond`;
  first.st = [...trunk.map((id) => [id]), ...first.st];
  const all = [...segs, ...out.segs];
  return { segs: all, ends: [all[0].st[0][0], all.at(-1).st.at(-1)[0]] };
}
