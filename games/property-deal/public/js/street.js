// The town as a picture: one house for each plot you hold, in its quarter's colour, standing on a street. A finished
// quarter gets the coral roofs the game is named for. Only the picture lives here; app.js says who holds what.
const WALLS = { brick: '#A93226', sky: '#2562A0', moss: '#47702D', plum: '#6E3A86', sand: '#8A6420', ink: '#2B3150', rose: '#B03A6C', teal: '#14756A', ember: '#B4501B', frost: '#2F7590' };
const ROOF = '#FF6B4A';
const SLATE = '#3C1107';
const LIT = '#FFE9B8';
const W = 34; // one house and its gap
const GAP = 12; // between quarters
const TALL = [46, 58, 40, 52];

// One house, its foot on y = 0. `done` raises the coral roof, `built` flies a flag for a shed or a tower.
function house(x, colour, i, { done, built, fresh }) {
  const t = TALL[(i + colour.length) % TALL.length];
  const mid = x + 15;
  const windows = [12, 28].filter((up) => up + 14 < t).map((up) => `<path d="M${x + 6} ${-up - 10}h7v9h-7zm11 0h7v9h-7z" fill="${LIT}"/>`).join('');
  return `<g class="pd-house${fresh ? ' is-new' : ''}" style="--i:${i}">`
    + `<path d="M${x} 0V${-t}h30V0z" fill="${WALLS[colour]}"/>${windows}<path d="M${mid - 4} 0v-10h8V0z" fill="${SLATE}"/>`
    + `<path d="M${x + 21} ${-t - 6}v-14h6v14z" fill="${SLATE}"/><path d="M${x - 3} ${-t}L${mid} ${-t - 20}L${x + 33} ${-t}z" fill="${done ? ROOF : SLATE}"/>`
    + `${built ? `<path d="M${mid - 1} ${-t - 18}v-20h2v20z" fill="${SLATE}"/><path d="M${mid + 1} ${-t - 38}l13 5-13 5z" fill="${ROOF}"/>` : ''}</g>`;
}
const tree = (x, s = 1) => `<g transform="translate(${x} 0) scale(${s})"><path d="M-2 0v-20h4V0z" fill="${SLATE}"/><circle cy="-28" r="14" fill="#2F6B57"/></g>`;

// quarters: [{ colour, plots, size, built, fresh }], fresh being how many of the plots have just arrived.
// A big town stands in two rows, so its houses stay large enough to count.
export function streetArt(quarters, { rowMax = 11 } = {}) {
  const total = quarters.reduce((n, q) => n + q.plots, 0);
  const rows = [[]];
  let count = 0;
  for (const q of quarters) {
    if (count && total > rowMax && rows.length === 1 && count + q.plots / 2 > total / 2) rows.push([]);
    rows.at(-1).push(q);
    count += q.plots;
  }
  let n = 0;
  const drawn = rows.map((row) => {
    let x = 0;
    let body = '';
    for (const q of row) {
      for (let k = 0; k < q.plots; k += 1, x += W, n += 1) body += house(x, q.colour, n, { done: q.plots >= q.size, built: q.built > k, fresh: k >= q.plots - (q.fresh ?? 0) });
      x += GAP;
    }
    return { body, width: Math.max(0, x - GAP - 4) };
  });
  const width = Math.max(300, ...drawn.map((r) => r.width + 90));
  const [front, back] = [...drawn].reverse();
  const at = (r) => (width - r.width) / 2;
  const place = (r, y) => `<g transform="translate(${at(r)} ${y})">${tree(-24, 1.1)}${r.body}${tree(r.width + 24, 0.9)}</g>`;
  const empty = `<g>${tree(width / 2 - 96, 1.3)}${plot(width / 2 - 62)}${plot(width / 2 - 14)}${plot(width / 2 + 34)}${tree(width / 2 + 100, 1)}${tree(width / 2 + 134, 1.4)}</g>`;
  return `<svg class="pd-street__art" viewBox="0 ${back ? -186 : -112} ${width} ${back ? 192 : 118}" preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">`
    + `<circle class="pd-sun" cx="${width * 0.82}" cy="${back ? -150 : -80}" r="20"/>${back ? '' : far(width)}`
    + `${back ? `<path class="pd-far" d="M-2000 -84h6000v90h-6000z"/>${place(back, -84)}` : ''}<path class="pd-ground" d="M-2000 0h6000v400h-6000z"/>${total ? place(front, 0) : empty}</svg>`;
}

// An empty plot: turned ground with a peg at each end, waiting for a house.
const plot = (x) => `<path d="M${x} 0v-6h34v6z" fill="#B4501B"/><path d="M${x} 0v-15h3V0zm31 0v-15h3V0z" fill="${SLATE}"/>`;

// The rest of the city, a long way off: the same few blocks again and again, wide enough for any screen.
const BLOCKS = [[0, 26, 34], [30, 20, 52], [54, 34, 26], [92, 22, 44], [118, 30, 30], [152, 18, 58], [174, 36, 38]];
function far(width) {
  let d = '';
  for (let x = width / 2 - 1260; x < width / 2 + 1260; x += 210) for (const [dx, w, up] of BLOCKS) d += `M${x + dx} 0v-${up}l${w / 2} -10l${w / 2} 10v${up}z`;
  return `<path class="pd-far" d="${d}"/>`;
}
