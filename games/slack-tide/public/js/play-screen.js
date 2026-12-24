// The screen a player moves from: the same on one shared screen and on a phone in a room. It holds only the move being
// put together (which current, how many, which columns); `send` hands the finished move over.
import { COLS, ROWS, MAX_TAKE, free, drop, landing, score } from './engine.js';
import { CREATURES } from './art.js';
import { h, tile, currents, pool, legend, named } from './draw.js';

export const fresh = () => ({ pick: null, cols: [] });

// table: publicView. seat: whose pool is drawn large. mine: this screen may move now.
export function playScreen({ table, names, seat, mine, draft, redraw, send, title, note = '', tags = [], bar = null, animate = false, own = false }) {
  const me = table.players[seat];
  const max = mine ? Math.min(MAX_TAKE, free(me.pool)) : 0;
  if (!mine) Object.assign(draft, fresh());
  const taken = draft.pick ? table.currents[draft.pick.current].slice(0, draft.pick.count) : [];
  let after = me.pool;
  const ghosts = draft.cols.map((col, i) => {
    const at = landing(after, col);
    after = drop(after, col, taken[i]);
    return { at, kind: taken[i] };
  });
  const next = taken[draft.cols.length];
  const ready = !!draft.pick && draft.cols.length === taken.length;
  const gain = score(after).total - score(me.pool).total;
  const last = table.last;

  const hint = !mine ? (last ? `${names[last.seat]} took ${named(last.kinds)}.` : 'Watch the currents.')
    : !draft.pick ? 'Take 1, 2 or 3 from the front of one current.'
    : ready ? `${gain >= 0 ? '+' : ''}${gain} points. Drop them in, or start again.`
    : `Tap a column for the ${CREATURES[next].name.toLowerCase()}.`;

  const onPick = (current, count) => { draft.pick = { current, count }; draft.cols = []; redraw(); };
  const onCol = (col) => { if (!next) return; draft.cols = [...draft.cols, col]; redraw(); };
  const fullCol = (col) => !next || after[(ROWS - 1) * COLS + col] !== null;

  const rivals = table.players.map((p, i) => ({ p, i })).filter(({ i }) => i !== seat);
  return h('main', { class: 'sl-play', id: 'main', tabindex: '-1' },
    bar,
    h('h1', { class: `sl-turn${mine ? ' is-mine' : ''}` }, title),
    h('section', { class: 'sl-sea', 'aria-label': 'The currents' },
      currents(table.currents, { max, pick: draft.pick, onPick: mine ? onPick : null, gone: animate ? last?.current : null }),
      h('p', { class: 'sl-hint', role: 'status' }, note || hint),
      draft.pick ? h('div', { class: 'sl-queue', 'aria-label': 'Waiting to drop' }, taken.map((k, i) => tile(k, i < draft.cols.length ? 'is-placed' : i === draft.cols.length ? 'is-next' : ''))) : null),
    h('section', { class: 'sl-mine', 'aria-label': `${names[seat]}: your pool` },
      h('h2', { class: 'sl-name' }, h('span', {}, own || names[seat] === 'You' ? 'Your pool' : `${names[seat]}'s pool`), h('b', {}, `${score(me.pool).total} points`)),
      pool(me.pool, { ghosts, onCol: mine && next ? onCol : null, full: fullCol, label: names[seat], fresh: animate && last?.seat === seat ? last.cells : [] }),
      mine ? h('div', { class: 'sl-actions' },
        h('button', { type: 'button', class: 'f-btn f-btn--secondary', 'data-key': 'again', disabled: draft.cols.length === 0, onclick: () => { draft.cols = draft.cols.slice(0, -1); redraw(); } }, 'Undo'),
        h('button', { type: 'button', class: 'f-btn f-btn--primary', 'data-key': 'drop', disabled: !ready, onclick: () => { const move = { type: 'take', current: draft.pick.current, cols: draft.cols }; Object.assign(draft, fresh()); send(move); } }, 'Drop them in')) : null),
    h('section', { class: 'sl-rivals', 'aria-label': 'Other pools' }, rivals.map(({ p, i }) => h('div', { class: `sl-rival${table.turn === i && table.phase === 'play' ? ' is-turn' : ''}` },
      h('h2', { class: 'sl-name' }, h('span', {}, names[i]), h('b', {}, String(score(p.pool).total))),
      tags[i] ? h('p', {}, tags[i]) : null,
      pool(p.pool, { label: names[i], fresh: animate && last?.seat === i ? last.cells : [] })))),
    h('section', { class: 'sl-help' }, legend(score(me.pool))));
}

// Put the focus back where it was, so a keyboard or a TV remote keeps its place when the screen is redrawn.
export function replaceKeepingFocus(box, node) {
  const key = document.activeElement?.dataset?.key;
  box.replaceChildren(node);
  if (!key) return;
  const at = node.querySelector(`[data-key="${key}"]:not(:disabled)`)
    || (key.startsWith('c') && node.querySelector('.sl-col:not(:disabled)'))
    || node.querySelector('[data-key="drop"]:not(:disabled), .sl-take:is(button)');
  at?.focus({ preventScroll: true });
}
