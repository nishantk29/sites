// Pieces both ways of playing share: buttons, the four tiles, the round result and the standings.
import { h } from './dom.js';
import { POINTS } from './engine.js';

export const btn = (label, onclick, look = 'secondary', extra = {}) => h('button', { type: 'button', class: `f-btn f-btn--${look}`, onclick, ...extra }, label);
export const link = (label, href, look = 'secondary') => h('a', { class: `f-btn f-btn--${look}`, href }, label);
export const title = (t) => h('h2', { class: 'screen-title' }, t);
export const note = (t, extra = {}) => h('p', { class: 'muted', ...extra }, t);

export const LETTERS = ['A', 'B', 'C', 'D'];
export const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
export const pts = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;

// The four items. onPick makes them buttons; otherwise they are plain boxes. `odd` marks the one that doesn't belong.
export function tiles(items, { onPick = null, picked = null, odd = null } = {}) {
  return h('div', { class: 'tiles' }, items.map((text, i) => {
    const cls = ['opt', odd === i ? 'is-odd' : '', picked === i ? 'is-picked' : ''].filter(Boolean).join(' ');
    const tag = h('span', { class: 'opt-tag' }, odd === i ? 'Odd one out' : picked === i ? 'Your pick' : '');
    const body = [h('span', { class: 'opt-letter', 'aria-hidden': 'true' }, LETTERS[i]), h('span', { class: 'opt-text' }, text), tag];
    return onPick
      ? h('button', { type: 'button', class: cls, onclick: () => onPick(i), 'aria-label': `${LETTERS[i]}: ${text}` }, body)
      : h('div', { class: cls }, body);
  }));
}

export function roundBar(round, rounds) {
  return h('p', { class: 'round' }, `Round ${round} of ${rounds}`);
}

export function standingsList(list, { heading = 'Scores' } = {}) {
  return h('section', { class: 'stack', 'aria-label': heading },
    h('h3', { class: 'sub' }, heading),
    h('ol', { class: 'ranks' }, list.map((s) => h('li', { class: 'rank' },
      h('span', { class: 'rank-n' }, `${s.rank}.`), h('span', { class: 'pname' }, s.name), h('span', { class: 'rank-score' }, pts(s.score))))));
}

// What happened this round, one row per player, with the reason the puzzle was built on.
export function resultView(last) {
  return h('section', { class: 'stack', 'aria-label': 'This round' },
    h('p', { class: 'why' }, last.why),
    h('ul', { class: 'results' }, last.rows.map((r) => {
      const bits = [];
      if (r.pick == null) bits.push('No answer');
      else {
        bits.push(r.correct ? 'Right' : `Picked ${LETTERS[r.pick]}`);
        if (r.ms != null) bits.push(secs(r.ms));
      }
      if (r.speed) bits.push(`speed +${r.speed}`);
      if (r.best) bits.push(`best reason +${POINTS.reason}`);
      return h('li', { class: `prow${r.best ? ' is-best' : ''}` },
        h('span', { class: 'pname' }, r.name),
        h('span', { class: 'pdetail' }, bits.join(', ')),
        r.text ? h('span', { class: 'ptext' }, `“${r.text}”`) : null,
        h('span', { class: 'ppts' }, `+${r.points}`));
    })));
}

export function winnerLine(list) {
  const top = list.filter((s) => s.rank === 1).map((s) => s.name);
  if (!top.length) return '';
  if (top.length === 1) return `${top[0]} wins with ${pts(list[0].score)}.`;
  return `${top.slice(0, -1).join(', ')} and ${top[top.length - 1]} tie for first with ${pts(list[0].score)}.`;
}
