// Pieces every game's TV scenes share: the strip along the top, name chips, the scoreboard.
import { h } from './ui.js';

// How far the 1280 by 720 picture is scaled on this screen; a canvas multiplies its pixels by it to stay sharp.
let scale = 1;
export const stageScale = () => scale;
export const setStageScale = (s) => { scale = s; };

// The strip along the top of every game scene: which game, and how to join late.
export function strip(view, gameName) {
  const code = view.lobby.code;
  return h('header', { class: 'fr-strip' },
    h('p', { class: 'fr-strip__game' }, gameName),
    h('p', { class: 'fr-strip__join' }, h('span', {}, `Join at ${location.host}`), h('b', { 'aria-label': `Room code ${code.split('').join(' ')}` }, code)));
}

// A row of names that fill in as people finish. update(players, isOn).
export function chips(label) {
  const el = h('ul', { class: 'fr-chips', 'aria-label': label });
  const made = new Map();
  return { el, update(players, isOn) {
    for (const [id, li] of made) if (!players.some((p) => p.id === id)) { li.remove(); made.delete(id); }
    for (const p of players) {
      let li = made.get(p.id);
      if (!li) { li = h('li', { class: 'fr-chip' }, p.name); made.set(p.id, li); el.append(li); }
      li.classList.toggle('is-on', !!isOn(p));
    }
  } };
}

// Scores as rows with a bar each, longest for the leader. Bars grow from nothing the first time they are drawn.
export function standingsList(rows) {
  const top = Math.max(1, ...rows.map((r) => r.score));
  const el = h('ol', { class: 'fr-ranks' }, rows.map((r, i) => h('li', { class: `fr-rank${r.place === 1 ? ' is-first' : ''}`, style: `--i:${i};--w:${Math.max(0.02, r.score / top)}` },
    h('span', { class: 'fr-rank__place' }, String(r.place)),
    h('span', { class: 'fr-rank__name' }, r.name),
    h('span', { class: 'fr-rank__bar', 'aria-hidden': 'true' }),
    h('span', { class: 'fr-rank__score' }, String(r.score)))));
  return el;
}

export function winnersLine(rows) {
  const first = rows.filter((r) => r.place === 1).map((r) => r.name);
  if (!first.length) return 'Game over';
  if (first.length === 1) return `${first[0]} wins`;
  return `${first.slice(0, -1).join(', ')} and ${first[first.length - 1]} tie`;
}

