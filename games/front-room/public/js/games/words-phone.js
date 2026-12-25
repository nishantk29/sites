// Last Word on a phone: type an ending, pick a favorite, see what yours earned. The opener and the results are always
// here too, so a group can play with no TV in the room.
import { h, btn, serverNow, everyFrame, timeLine, points } from '../ui.js';
import { field } from '../../rooms/views.js';
import { cleanEnding, MAX_CHARS } from './words.js';
import { buzz } from '../../rooms/device.js';

const draftKey = (v) => `front-room:words:${v.lobby.code}:${v.stage.round}:${v.stage.opener}`;
const readDraft = (v) => { try { return sessionStorage.getItem(draftKey(v)); } catch { return null; } };
const writeDraft = (v, text) => { try { sessionStorage.setItem(draftKey(v), text); } catch { /* storage blocked: a reload loses the draft */ } };
const names = (list) => (list.length < 2 ? list[0] || 'Someone' : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`);
const votes = (n) => `${n} vote${n === 1 ? '' : 's'}`;

function writeScene(view, ctx) {
  const g = view.stage, before = view.game.ending;
  return { key: `words:write:${g.round}:${g.opener}`, make() {
    let now = view, timer = 0;
    const line = timeLine('Writing time left');
    const count = h('p', { class: 'wd-count' });
    const box = field('Your ending', { type: 'text', maxlength: MAX_CHARS, autocomplete: 'off', autocapitalize: 'sentences', enterkeyhint: 'send', value: readDraft(view) ?? before,
      oninput: () => { writeDraft(now, input.value); sync(); } });
    const input = box.querySelector('input');
    const done = h('button', { type: 'submit', class: 'f-btn f-btn--primary' }, 'Hand it in');
    const form = h('form', { class: 'wd-form', onsubmit: (e) => { e.preventDefault(); hand(); } }, box, count, done,
      before ? h('p', { class: 'fr-lede' }, 'Your last ending counts until you hand in a new one.') : null);
    function sync() { done.disabled = !cleanEnding(input.value); count.textContent = `${input.value.length} of ${MAX_CHARS}`; }
    function hand() { const text = cleanEnding(input.value); if (text) ctx.send({ type: 'done', text }); }
    // Time is nearly up: hand in what is typed, unless an earlier ending already stands.
    const arm = () => { clearTimeout(timer); if (!before) timer = setTimeout(hand, Math.max(0, now.stage.until - serverNow() - 1500)); };
    const el = h('main', { class: 'fr-phone wd-writing', id: 'main' }, ctx.bar(), h('h1', {}, g.opener), line.el, form);
    const stopFrame = everyFrame(() => line.tick(now.stage.until - now.stage.write.ms, now.stage.until));
    arm(); sync();
    return { el, stop() { stopFrame(); clearTimeout(timer); }, update(v) { now = v; arm(); } };
  } };
}

function handedScene(view, ctx) {
  const g = view.stage;
  return { key: `words:handed:${g.round}`, make() {
    const text = h('p', { class: 'wd-yours' });
    const wait = h('p', { class: 'fr-lede', role: 'status' });
    const el = h('main', { class: 'fr-phone', id: 'main' }, ctx.bar(), h('p', { class: 'wd-opener' }, g.opener), text, wait,
      h('div', { class: 'fr-actions' }, btn('Change it', () => ctx.send({ type: 'edit' }))));
    return { el, update(v) {
      const w = v.stage.write, left = w.playing.length - w.done.length;
      text.textContent = v.game.ending;
      wait.textContent = left > 0 ? `Handed in. Waiting for ${left} more.` : 'Everyone is in.';
    } };
  } };
}

function voteScene(view, ctx) {
  const g = view.stage, me = view.game, lines = g.vote.lines;
  return { key: `words:vote:${g.round}`, make() {
    let now = view;
    const line = timeLine('Time left to pick');
    const status = h('p', { class: 'wd-status', role: 'status' });
    const list = h('div', { class: 'wd-choices' }, lines.map((text, i) => h('button', { type: 'button', class: 'f-btn f-btn--secondary wd-choice', 'aria-pressed': 'false', disabled: i === me.mine,
      onclick: () => { ctx.send({ type: 'vote', pick: i }); buzz(30); } }, h('span', {}, text), i === me.mine ? h('span', { class: 'wd-mine' }, 'yours') : null)));
    const many = lines.length > 5; // then every ending has to come before the note, to stay on a small phone's first screen
    const el = h('main', { class: `fr-phone wd-voting${many ? ' is-many' : ''}`, id: 'main' }, ctx.bar(), h('h1', { class: 'wd-opener' }, g.opener), line.el, many ? [list, status] : [status, list]);
    const stop = everyFrame(() => line.tick(now.stage.until - now.stage.vote.ms, now.stage.until));
    return { el, stop, update(v) {
      now = v;
      status.textContent = v.game.pick == null ? 'Tap the one you like best' : 'Picked. Tap another to change it.';
      [...list.children].forEach((b, i) => b.setAttribute('aria-pressed', String(v.game.pick === i)));
    } };
  } };
}

function revealScene(view, ctx) {
  const g = view.stage, me = view.game, gain = me.gain;
  return { key: `words:reveal:${g.round}`, make() {
    const lines = g.reveal.lines;
    const why = !gain ? '' : [gain.votes ? `${votes(gain.votes)} for yours${gain.best ? ', the best this time' : ''}.` : '', gain.taste ? 'Good taste: you picked the best one.' : ''].filter(Boolean).join(' ');
    const none = !lines.length ? 'Nobody finished this one.' : lines.length === 1 ? 'Only one ending came in, so there was no vote.' : 'No points this time.';
    if (gain) buzz(gain.pts ? [30, 60, 30] : 80);
    const el = h('main', { class: `fr-phone wd-reveal${gain?.pts ? ' is-good' : ''}`, id: 'main' }, ctx.bar(),
      gain ? h('div', { class: 'wd-gain' }, gain.pts ? h('p', { class: 'fr-big', 'aria-label': points(gain.pts) }, `+${gain.pts}`) : null, h('p', { class: 'fr-lede' }, why || none)) : null,
      h('h1', { class: 'wd-opener' }, g.opener),
      h('ol', { class: 'wd-results' }, lines.map((l) => h('li', { class: l.best ? 'is-best' : '' }, h('p', {}, l.text), h('p', { class: 'wd-results__by' }, `${names(l.by)}, ${votes(l.votes)}`)))));
    return { el };
  } };
}

function ranksScene(view, ctx) {
  const g = view.stage;
  return { key: 'words:ranks', make() {
    const actions = h('div', { class: 'fr-actions' });
    const el = h('main', { class: 'fr-phone wd-ranks', id: 'main' }, ctx.bar(), h('h1', {}, ctx.winners(g.standings)), ctx.ranks(g.standings, view.me?.id),
      g.best ? h('div', { class: 'wd-bestline' }, h('p', { class: 'fr-label' }, 'Best line of the night'), h('p', {}, `${g.best.opener} `, h('b', {}, g.best.ending)), h('p', {}, `${names(g.best.by)}, ${votes(g.best.votes)}`)) : null,
      actions);
    return { el, update(v) {
      const host = v.lobby.players.find((p) => p.host);
      if (v.me?.host) actions.replaceChildren(btn('Play again', () => ctx.send({ type: 'start' }), 'primary'), btn('Pick another game', () => ctx.send({ type: 'lobby' })));
      else actions.replaceChildren(h('p', { class: 'fr-lede' }, `${host?.name || 'The Host'} can start another game.`));
    } };
  } };
}

// Each new screen starts at its top, wherever the last one (the lobby, a long list) was scrolled to.
const fromTop = (scene) => ({ ...scene, make: () => { scrollTo(0, 0); return scene.make(); } });

export const phoneScene = (view, ctx) => fromTop(sceneFor(view, ctx));
function sceneFor(view, ctx) {
  const p = view.stage.phase, me = view.game;
  if (me.watching) return ctx.watching(view);
  if (p === 'over') return ranksScene(view, ctx);
  if (p === 'reveal') return revealScene(view, ctx);
  if (me.late) return ctx.watching(view, 'You play from the next opener.');
  if (p === 'write') return me.done ? handedScene(view, ctx) : writeScene(view, ctx);
  return voteScene(view, ctx);
}
