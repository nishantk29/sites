// What both the phone and the TV draw: tiles, the three currents, a pool, and the legend. No state of its own.
import { KINDS, COLS, ROWS, SHOWN, score } from './engine.js';
import { CREATURES, creatureSvg } from './art.js';

export const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...kids.flat().filter((x) => x != null && x !== false));
  return el;
};

export function tile(kind, extra = '') {
  const el = h('span', { class: `sl-tile sl-${kind}${extra ? ` ${extra}` : ''}` });
  el.innerHTML = creatureSvg(kind); // our own fixed drawings
  return el;
}

export const named = (kinds) => {
  const n = new Map();
  for (const k of kinds) n.set(k, (n.get(k) || 0) + 1);
  const parts = [...n].map(([k, c]) => (c === 1 ? CREATURES[k].name.toLowerCase() : `${c} ${CREATURES[k].many}`));
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0] || '';
};

// The currents run towards the left: the first creature of each is at the front. Tapping the second takes two, and so
// on. The last one in sight can't be reached yet; it is what moves up.
// placed: how many of the picked ones already have a column; the next one to place stands out.
export function currents(list, { max = 0, pick = null, placed = 0, onPick = null, gone = null } = {}) {
  return h('div', { class: 'sl-currents' }, list.map((kinds, c) =>
    h('ol', { class: `sl-current${gone === c ? ' sl-current--moved' : ''}`, 'aria-label': `Current ${c + 1}` }, kinds.slice(0, SHOWN).map((kind, i) => {
      const chosen = pick?.current === c && i < pick.count;
      const state = !chosen ? '' : i < placed ? ' is-chosen is-placed' : i === placed ? ' is-chosen is-next' : ' is-chosen';
      const can = onPick && i < max;
      const label = i === 0 ? `Take the ${CREATURES[kind].name.toLowerCase()} from current ${c + 1}` : `Take ${named(kinds.slice(0, i + 1))} from current ${c + 1}`;
      return h('li', { class: i >= 3 ? 'sl-later' : '' },
        can ? h('button', { type: 'button', class: `sl-take${state}`, 'aria-label': label, 'aria-pressed': String(chosen), 'data-key': `c${c}-${i}`, onclick: () => onPick(c, i + 1) }, tile(kind))
          : h('span', { class: 'sl-take', role: 'img', 'aria-label': CREATURES[kind].name }, tile(kind)));
    }))));
}

// A pool, floor at the bottom. ghosts: cells about to be filled. fresh: cells that just were. onCol: tap a column.
export function pool(cells, { ghosts = [], fresh = [], onCol = null, full = () => false, label = 'Pool' } = {}) {
  const grid = h('div', { class: 'sl-pool', role: 'img', 'aria-label': describePool(cells, label) });
  for (let row = ROWS - 1; row >= 0; row -= 1) {
    for (let col = 0; col < COLS; col += 1) {
      const i = row * COLS + col;
      const ghost = ghosts.find((g) => g.at === i);
      const landed = fresh.indexOf(i);
      grid.append(h('span', { class: 'sl-cell', style: landed >= 0 ? `--fall:${ROWS - row}` : null }, cells[i] ? tile(cells[i], landed >= 0 ? `is-new is-new-${landed}` : '') : ghost ? tile(ghost.kind, 'is-ghost') : null));
    }
  }
  if (!onCol) return grid;
  return h('div', { class: 'sl-pool-wrap' }, grid, h('div', { class: 'sl-cols' }, Array.from({ length: COLS }, (_, col) =>
    h('button', { type: 'button', class: 'sl-col', 'data-key': `col${col}`, disabled: full(col), 'aria-label': `Drop into column ${col + 1}`, onclick: () => onCol(col) }))));
}

const describePool = (cells, label) => {
  const rows = [];
  for (let row = 0; row < ROWS; row += 1) rows.push(cells.slice(row * COLS, row * COLS + COLS).map((k) => (k ? CREATURES[k].name : 'open')).join(', '));
  return `${label}, from the floor up: ${rows.join('; ')}`;
};

// The whole of the scoring, on screen all the time.
export function legend(points = null) {
  return h('ul', { class: 'sl-legend', 'aria-label': 'How each creature scores' },
    KINDS.map((k) => h('li', {}, tile(k), h('span', {}, h('strong', {}, CREATURES[k].name), ' ', CREATURES[k].rule), points ? h('b', {}, String(points[k])) : null)),
    h('li', { class: 'sl-rowline' }, h('span', {}, h('strong', {}, 'A full row with all five'), ' 5 more'), points ? h('b', {}, String(points.rows)) : null));
}

// The final table, highest first, with where each player's points came from.
export function results(players) {
  const rows = players.map((p) => ({ ...p, s: score(p.pool) })).sort((a, b) => b.s.total - a.s.total);
  const best = rows[0].s.total;
  return h('ol', { class: 'sl-results' }, rows.map((r) => h('li', { class: r.s.total === best ? 'is-best' : '' },
    h('span', { class: 'sl-results__name' }, r.name),
    h('span', { class: 'sl-results__total' }, String(r.s.total)),
    h('span', { class: 'sl-results__parts' }, KINDS.map((k) => h('span', { 'aria-label': `${CREATURES[k].name} ${r.s[k]}` }, tile(k), h('span', { 'aria-hidden': 'true' }, String(r.s[k])))), h('span', {}, `rows ${r.s.rows}`)))));
}

export const winLine = (players) => {
  const totals = players.map((p) => score(p.pool).total);
  const best = Math.max(...totals);
  const who = players.filter((_, i) => totals[i] === best).map((p) => p.name);
  if (who.length > 1) return `${who.join(' and ')} share the win`;
  return who[0] === 'You' ? 'You win' : `${who[0]} wins`;
};
