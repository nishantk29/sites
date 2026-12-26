// Show of Hands on a phone: Yes or No, then a number, then the count and what it earned you. The words are always here
// too, so a room with no TV can play on phones alone.
import { h, btn, everyFrame, timeLine } from '../ui.js';
import { buzz } from '../../rooms/device.js';
import { T, PTS } from './hands.js';
import { handRow, counting, names } from './hands-row.js';

const waitingFor = (g) => { const left = g.playing.filter((id) => !g.done.includes(id)).length; return left ? `Waiting for ${left} more.` : 'Everyone is in.'; };

// The two screens with something to press share a shape: the words, the time, big buttons, one line of status.
function pressScene(view, ctx, { key, cls, head, buttons, pressed, said }) {
  return { key, make() {
    let now = view;
    const line = timeLine('Time left');
    const note = h('p', { class: 'hd-note', role: 'status' });
    const el = h('main', { class: `fr-phone hd-press ${cls}`, id: 'main' }, ctx.bar(), head, line.el, note, buttons);
    const stop = everyFrame(() => line.tick(now.stage.until - T[now.stage.phase], now.stage.until));
    return { el, stop, update(v) {
      now = v;
      [...buttons.children].forEach((b, i) => b.setAttribute('aria-pressed', String(pressed(v.game) === i)));
      note.textContent = said(v);
    } };
  } };
}

function answerScene(view, ctx) {
  const g = view.stage;
  const say = (yes) => btn(yes ? 'Yes' : 'No', () => { ctx.send({ type: 'answer', yes }); buzz(30); }, 'secondary', { 'aria-pressed': 'false' });
  return pressScene(view, ctx, { key: `hands:answer:${g.round}`, cls: 'hd-answer',
    head: h('div', { class: 'hd-head' }, h('p', { class: 'fr-label' }, `Statement ${g.round} of ${g.rounds}`), h('h1', {}, g.statement)),
    buttons: h('div', { class: 'hd-keys', style: '--cols:2;--all:2' }, say(true), say(false)),
    pressed: (me) => (me.answer === null ? -1 : me.answer ? 0 : 1),
    said: (v) => (v.game.answer === null ? 'Your answer stays secret until the count.' : `${waitingFor(v.stage)} You can still change it.`) });
}

const COLS = { 2: 2, 3: 3, 4: 2, 5: 3, 6: 3, 7: 4, 8: 4, 9: 3 }; // columns for that many number buttons
function guessScene(view, ctx) {
  const g = view.stage, me = view.game, all = g.of + 1;
  return pressScene(view, ctx, { key: `hands:guess:${g.round}`, cls: 'hd-guess',
    head: h('div', { class: 'hd-head' }, h('p', { class: 'hd-said' }, g.statement), h('h1', {}, `How many of the ${g.of} said yes?`)),
    buttons: h('div', { class: 'hd-keys', style: `--cols:${COLS[all]};--all:${all}` }, Array.from({ length: all }, (_, n) => btn(String(n), () => { ctx.send({ type: 'guess', count: n }); buzz(30); }, 'secondary', { 'aria-pressed': 'false' }))),
    pressed: (m) => m.guess ?? -1,
    said: (v) => (v.game.guess !== null ? `${waitingFor(v.stage)} You can still change it.` : me.answer === null ? 'You missed the statement, so you are not in the count.' : `You said ${me.answer ? 'yes' : 'no'}.`) });
}

function verdict(r) {
  const guess = r.guess === null ? 'You did not guess.' : r.off === 0 ? `You guessed ${r.guess}. Exactly right.` : r.off === 1 ? `You guessed ${r.guess}. One away.` : `You guessed ${r.guess}.`;
  return r.odd ? `${guess} You were the odd one out, for ${PTS.odd} ${r.off < 2 && r.guess !== null ? 'extra' : 'points'}.` : guess;
}

function revealScene(view, ctx) {
  const g = view.stage, r = view.game.result;
  return { key: `hands:reveal:${g.round}`, make() {
    const row = handRow();
    const num = h('b', { class: 'fr-big' }, '0');
    const count = h('p', { class: 'hd-count' }, num, h('span', {}, `of ${g.of} said yes`));
    const result = h('div', { class: 'hd-result', role: 'status' });
    const bar = ctx.bar();
    const el = h('main', { class: 'fr-phone hd-reveal', id: 'main' }, bar, h('p', { class: 'hd-said' }, g.statement), count, h('div', { class: 'hd-table' }, row.el), result);
    // The score at the top waits for the count as well.
    const total = bar.querySelector('.fr-bar__score');
    if (total && r) total.textContent = String(view.game.score - r.pts);
    let shown = false;
    const show = () => {
      shown = true;
      const who = (yes) => names(g.hands.filter((x) => x.yes === yes).map((x) => x.name));
      if (total) total.textContent = String(view.game.score);
      if (r?.pts) el.classList.add('is-good');
      if (r) buzz(r.pts ? [30, 60, 30] : 80);
      result.append(...[r ? h('p', { class: 'fr-big' }, r.pts ? `+${r.pts}` : 'Not this time') : null, r ? h('p', { class: 'fr-lede' }, verdict(r)) : null,
        h('dl', { class: 'hd-who' }, h('dt', {}, 'Yes'), h('dd', {}, who(true)), h('dt', {}, 'No'), h('dd', {}, who(false)))].filter(Boolean));
    };
    const stop = everyFrame(() => {
      const { up, done } = counting(g);
      if (num.textContent !== String(up)) num.textContent = String(up);
      row.set(g.of, g.of, up);
      if (done && !shown) show();
    });
    row.set(g.of, g.of);
    return { el, stop };
  } };
}

function overScene(view, ctx) {
  const g = view.stage;
  return { key: 'hands:over', make() {
    const actions = h('div', { class: 'fr-actions' });
    const el = h('main', { class: 'fr-phone hd-ranks', id: 'main' }, ctx.bar(), h('p', { class: 'fr-label' }, 'Final scores'), h('h1', {}, ctx.winners(g.standings)), ctx.ranks(g.standings, view.me?.id), actions);
    return { el, update(v) {
      const host = v.lobby.players.find((p) => p.host);
      actions.replaceChildren(...(v.me?.host ? [btn('Play again', () => ctx.send({ type: 'start' }), 'primary'), btn('Pick another game', () => ctx.send({ type: 'lobby' }))]
        : [h('p', { class: 'fr-lede' }, `${host?.name || 'The Host'} can start another game.`)]));
    } };
  } };
}

export function phoneScene(view, ctx) {
  const p = view.stage.phase, me = view.game;
  if (me.watching) return ctx.watching(view);
  if (p === 'over') return overScene(view, ctx);
  if (p === 'reveal') return revealScene(view, ctx);
  if (!me.playing) return ctx.watching(view, 'You play from the next statement.');
  return p === 'answer' ? answerScene(view, ctx) : guessScene(view, ctx);
}
