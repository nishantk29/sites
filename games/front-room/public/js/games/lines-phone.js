// Line by Line on a phone: the pad you draw on, the six answers while a drawing plays, and what you earned.
// With no TV in the room the phone also plays the drawing back itself, so a group can play on phones alone.
import { h, btn, serverNow, everyFrame, calm, timeLine, sentence } from '../ui.js';
import { sheet, pad, INKS, INK_NAMES } from '../ink.js';
import { worth, LIMIT } from './lines.js';
import { buzz } from '../../rooms/device.js';

const draftKey = (v) => `front-room:draft:${v.lobby.code}:${v.stage.round}`;
const readDraft = (v) => { try { return JSON.parse(sessionStorage.getItem(draftKey(v))); } catch { return null; } };
const writeDraft = (v, d) => { try { sessionStorage.setItem(draftKey(v), JSON.stringify(d)); } catch { /* storage blocked: a reload loses the sketch */ } };

// ---- drawing ----
function padScene(view, ctx) {
  const g = view.stage, me = view.game;
  return { key: `lines:pad:${g.round}:${me.prompt}`, make() {
    let now = view, sent = false, autoTimer = 0;
    const p = pad({ limit: LIMIT, onChange: (d) => { writeDraft(now, d); sync(); } });
    p.set(readDraft(view) || me.drawing || []);
    const line = timeLine('Drawing time left');
    const swap = btn('Swap', () => ctx.send({ type: 'swap' }), 'secondary', { class: 'f-btn f-btn--secondary ln-swap' });
    const inks = h('div', { class: 'ln-inks', role: 'radiogroup', 'aria-label': 'Ink colour' }, INKS.map((c, i) => h('button', { type: 'button', class: 'ln-ink', role: 'radio', 'aria-checked': String(i === 0), 'aria-label': INK_NAMES[i], style: `--ink:${c}`,
      onclick: (e) => { p.setInk(i); for (const b of inks.children) b.setAttribute('aria-checked', String(b === e.currentTarget)); } })));
    const bold = btn('Bold', (e) => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', String(on)); p.setWidth(on ? 1 : 0); }, 'secondary', { 'aria-pressed': 'false' });
    const undo = btn('Undo', () => p.undo());
    const clear = btn('Clear', () => p.clear());
    const done = btn('Hand it in', () => hand(false), 'primary');
    const note = h('p', { class: 'ln-padnote', role: 'status' });
    function sync() { done.disabled = p.empty; undo.disabled = p.empty && !p.full; note.textContent = p.full ? 'That is all the ink there is. Undo a line to draw more.' : ''; }
    function hand(auto) {
      if (sent && !auto) return;
      if (p.empty && !auto) return;
      sent = true;
      ctx.send({ type: 'done', drawing: p.get(), auto });
    }
    const el = h('main', { class: 'fr-phone ln-pad', id: 'main' },
      ctx.bar(),
      h('div', { class: 'ln-ask' }, h('div', {}, h('p', { class: 'fr-label' }, 'Draw'), h('h1', {}, sentence(me.prompt))), swap),
      line.el,
      h('div', { class: 'ln-padwrap' }, p.el),
      note,
      h('div', { class: 'ln-tools' }, inks, h('div', { class: 'ln-toolrow' }, bold, undo, clear, done)));
    const stopFrame = everyFrame(() => line.tick(now.stage.until - now.stage.draw.ms, now.stage.until));
    // Time is nearly up: hand in whatever is on the pad, so a half-finished drawing still gets shown.
    const arm = () => { clearTimeout(autoTimer); autoTimer = setTimeout(() => hand(true), Math.max(0, now.stage.until - serverNow() - 1500)); };
    const hidden = () => { if (document.visibilityState === 'hidden' && !p.empty) hand(true); };
    document.addEventListener('visibilitychange', hidden);
    arm(); sync();
    return { el, stop() { stopFrame(); clearTimeout(autoTimer); document.removeEventListener('visibilitychange', hidden); },
      update(v) { now = v; swap.hidden = !v.game.canSwap; arm(); } };
  } };
}

function handedScene(view, ctx) {
  const g = view.stage;
  return { key: `lines:handed:${g.round}`, make() {
    const sh = sheet('Your drawing');
    const wait = h('p', { class: 'fr-lede', role: 'status' });
    const el = h('main', { class: 'fr-phone ln-handed', id: 'main' }, ctx.bar(),
      h('p', { class: 'fr-label' }, 'Handed in'), h('h1', {}, sentence(view.game.prompt || 'Your drawing')),
      h('div', { class: 'ln-padwrap' }, sh.el), wait,
      h('div', { class: 'fr-actions' }, btn('Change it', () => ctx.send({ type: 'edit' }))));
    return { el, update(v) {
      requestAnimationFrame(() => sh.draw(v.game.drawing || [], 1));
      const left = v.stage.players.length - v.stage.draw.done.length;
      wait.textContent = left > 0 ? `Waiting for ${left} more. ${v.tv ? 'Watch the TV.' : ''}` : 'Everyone is in.';
    } };
  } };
}

// The drawing itself, on a phone, for a room with no TV.
function ownStage(view) {
  const sh = sheet(`${view.stage.show.artistName}'s drawing`);
  let now = view;
  const stop = everyFrame(() => {
    const s = now.stage.show;
    if (!s?.drawing) return;
    let f = now.stage.phase === 'reveal' ? 1 : Math.max(0, Math.min(1, (serverNow() - s.startsAt) / s.replay));
    if (calm()) f = Math.floor(f * 12) / 12;
    sh.draw(s.drawing, f);
  });
  return { el: h('div', { class: 'ln-padwrap ln-own' }, sh.el), stop, update(v) { now = v; } };
}

function guessScene(view, ctx) {
  const g = view.stage, s = g.show;
  return { key: `lines:guess:${g.round}:${s.at}`, make() {
    let now = view;
    const own = view.tv ? null : ownStage(view);
    const value = h('p', { class: 'ln-now', role: 'status' });
    const answers = h('div', { class: 'ln-answers' }, view.game.choices.map((c, i) => h('button', { type: 'button', class: 'f-btn f-btn--secondary ln-answer', 'aria-pressed': 'false',
      onclick: () => { if (now.game.pick == null) { ctx.send({ type: 'guess', pick: i }); buzz(30); } } }, sentence(c))));
    const el = h('main', { class: 'fr-phone ln-guess', id: 'main' }, ctx.bar(),
      h('h1', {}, `What is ${s.artistName} drawing?`), own?.el, value, answers);
    const stopFrame = everyFrame(() => {
      const t = serverNow() - now.stage.show.startsAt;
      const picked = now.game.pick != null;
      for (const b of answers.children) b.disabled = t < 0 || picked;
      value.textContent = picked ? `Locked in. ${now.tv ? 'Watch the TV.' : 'Waiting for the others.'}` : t < 0 ? `Starts in ${Math.ceil(-t / 1000)}` : `Worth ${worth(t)} now`;
    });
    return { el, stop() { stopFrame(); own?.stop(); }, update(v) {
      now = v; own?.update(v);
      [...answers.children].forEach((b, i) => b.setAttribute('aria-pressed', String(v.game.pick === i)));
    } };
  } };
}

function artistScene(view, ctx) {
  const g = view.stage, s = g.show;
  return { key: `lines:artist:${g.round}:${s.at}`, make() {
    const own = view.tv ? null : ownStage(view);
    const count = h('p', { class: 'fr-big', role: 'status' });
    const el = h('main', { class: 'fr-phone ln-artist-wait', id: 'main' }, ctx.bar(),
      h('p', { class: 'fr-label' }, 'This one is yours'), h('h1', {}, sentence(view.game.prompt)), own?.el, count,
      h('p', { class: 'fr-lede' }, 'You earn the average of what everyone else earns.'));
    return { el, stop() { own?.stop(); }, update(v) { own?.update(v); count.textContent = `${v.stage.show.locked.length} of ${v.stage.show.guessers} answered`; } };
  } };
}

function revealScene(view, ctx) {
  const g = view.stage, s = g.show, me = view.game;
  return { key: `lines:reveal:${g.round}:${s.at}`, make() {
    const own = view.tv ? null : ownStage(view);
    const head = me.artist ? `+${me.gain}` : me.right ? `+${me.gain}` : 'Not this time';
    const sub = me.artist ? 'The average of what the room earned.' : `It was ${g.reveal.item}.`;
    if (!me.artist) buzz(me.right ? [30, 60, 30] : 80);
    const el = h('main', { class: `fr-phone ln-reveal${me.artist || me.right ? ' is-good' : ''}`, id: 'main' }, ctx.bar(),
      h('p', { class: 'fr-label' }, me.artist ? 'Your drawing' : `${s.artistName} drew`), own?.el,
      h('p', { class: 'fr-big' }, head), h('p', { class: 'fr-lede' }, sub),
      h('p', { class: 'fr-total' }, `You have ${me.score}.`));
    return { el, stop() { own?.stop(); }, update(v) { own?.update(v); } };
  } };
}

function ranksScene(view, ctx) {
  const g = view.stage, over = g.phase === 'over';
  return { key: `lines:ranks:${g.phase}:${g.round}`, make() {
    const actions = h('div', { class: 'fr-actions' });
    const el = h('main', { class: 'fr-phone ln-ranks', id: 'main' }, ctx.bar(),
      h('p', { class: 'fr-label' }, over ? 'Final scores' : `After round ${g.round} of ${g.rounds}`),
      h('h1', {}, over ? ctx.winners(g.standings) : 'Scores'),
      ctx.ranks(g.standings, view.me?.id), actions);
    return { el, update(v) {
      const host = v.lobby.players.find((p) => p.host);
      if (!over) actions.replaceChildren(h('p', { class: 'fr-lede' }, 'The next round starts by itself.'));
      else if (v.me?.host) actions.replaceChildren(btn('Play again', () => ctx.send({ type: 'start' }), 'primary'), btn('Pick another game', () => ctx.send({ type: 'lobby' })));
      else actions.replaceChildren(h('p', { class: 'fr-lede' }, `${host?.name || 'The Host'} can start another game.`));
    } };
  } };
}

export function phoneScene(view, ctx) {
  const p = view.stage.phase, me = view.game;
  if (me.watching) return ctx.watching(view);
  if (p === 'draw') return me.prompt && !me.done ? padScene(view, ctx) : me.done ? handedScene(view, ctx) : ctx.watching(view, 'You draw from the next round.');
  if (p === 'show') return me.artist ? artistScene(view, ctx) : guessScene(view, ctx);
  if (p === 'reveal') return revealScene(view, ctx);
  return ranksScene(view, ctx);
}
