// The Gilded Chamber pop-outs: card draws, enactment slams, the Unrest tracker, executions and the burst at the end.
// Styles live in fx.css. Rules this file keeps: only transform and opacity are animated; will-change is set while an
// element animates and removed after; at most ~20 particles per burst, all removed afterwards; nothing runs while idle
// every overlay is one-shot and <= 0.6 s in total, ignores pointer events and never blocks the game. Nothing is tied to
// scroll or to a press: no tilt, no shake, no effect on the secret hand.
// Only public facts are animated for everyone: a card's face is shown only on its holder's own phone.
import { art } from './art.js';
import { TRACKER_MAX } from './rules.js';

const reduced = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
// No core-count check (iPhones report 4 cores): only reduced motion and the host's switch cut effects. The one device
// downgrade left is blur: phones reporting <=2 GB (navigator.deviceMemory, Android Chrome only) get solid panels.
const NO_BLUR = (navigator.deviceMemory || 99) <= 2;
const PARTS = 14;
const TEAM_COLORS = {
  reform: ['#5B8FD0', '#9CC3F0', '#2F5A8A', '#E2B04A'],
  cabal: ['#E8590C', '#FF7A33', '#C2310F', '#E2B04A'],
};
const rand = (a, b) => a + Math.random() * (b - a);
// Every JS wait tied to a CSS animation goes through dur(), so the motion gate can check it stays within 400ms.
const dur = (ms) => ms;

export function makeFx({ S, send, esc }) {
  const $html = document.documentElement;
  const $app = document.getElementById('app');
  const $fx = Object.assign(document.createElement('div'), { id: 'fx' });
  $fx.setAttribute('aria-hidden', 'true');
  document.body.append($fx);
  if (reduced.matches) $html.dataset.fxlite = '1'; // reduced motion: flat cards and solid panels; the pop-up shows statically
  if (NO_BLUR) $html.dataset.noblur = '1';

  const on = (v = S.view) => v?.anim !== false && !reduced.matches;
  const nameOf = (v, id) => v.players.find((p) => p.id === id)?.name || '?';
  const release = (el, cls) => { el.classList.remove(cls); el.style.animationDelay = ''; el.style.willChange = ''; };

  // ------------------------------------------------------------ effects on the page itself
  // The page re-renders on every update, so an effect on a page element is kept in `live` and re-applied (continuing
  // where it left off) to whatever element now matches, until it ends.
  const live = [];
  function addLive(find, cls, { delay = 0, dur: durMs = 400, stagger = 0 } = {}) {
    live.push({ find, cls, dur: dur(durMs), stagger: dur(stagger), start: performance.now() + dur(delay) });
    applyLive();
  }
  function applyLive() {
    const now = performance.now();
    for (let k = live.length - 1; k >= 0; k--) {
      const L = live[k]; const els = [...L.find()];
      const end = L.start + L.dur + L.stagger * Math.max(0, els.length - 1);
      clearTimeout(L.t);
      if (now >= end) { els.forEach((e) => release(e, L.cls)); live.splice(k, 1); continue; }
      els.forEach((e, i) => {
        if (e.classList.contains(L.cls)) return;
        e.style.animationDelay = `${Math.round(L.start + i * L.stagger - now)}ms`; e.style.willChange = 'transform, opacity'; e.classList.add(L.cls);
      });
      L.t = setTimeout(applyLive, end - now + 30);
    }
  }

  // ------------------------------------------------------------ particles (own tiny helper, no libraries)
  function burst(host, kind, team, { n = PARTS, x = 50, y = 50, delay = 0 } = {}) {
    const colors = TEAM_COLORS[team] || TEAM_COLORS.reform; const made = [];
    for (let i = 0; i < Math.min(n, 20); i++) {
      const p = document.createElement('i'); const a = rand(0, Math.PI * 2); const d = rand(90, 210);
      p.className = `fx-p fx-${kind}`;
      p.style.cssText = kind === 'spark'
        ? `left:${x}%;top:${y}%;--dx:${Math.round(Math.cos(a) * d)}px;--dy:${Math.round(Math.sin(a) * d)}px;--r:${Math.round(rand(-200, 200))}deg;--c:${colors[i % colors.length]};--w:${Math.round(rand(6, 12))}px;--t:${Math.round(rand(190, 250))}ms;--d:${delay + Math.round(rand(0, 50))}ms`
        : `left:${rand(8, 92).toFixed(1)}%;top:-4%;--dx:${Math.round(rand(-70, 70))}px;--dy:${Math.round(rand(300, 520))}px;--r:${Math.round(rand(360, 800))}deg;--c:${colors[i % colors.length]};--w:${Math.round(rand(7, 12))}px;--t:${Math.round(rand(240, 260))}ms;--d:${delay + Math.round(rand(0, 80))}ms`;
      p.style.willChange = 'transform, opacity'; made.push(p);
    }
    host.append(...made);
    setTimeout(() => made.forEach((p) => { p.style.willChange = ''; p.remove(); }), dur(400 + delay));
  }

  // ------------------------------------------------------------ overlay queue (one at a time, each <= 0.4 s)
  const queue = []; let busy = false;
  function play(kind, data) {
    if (!on() || document.hidden) return;
    queue.push([kind, data]); if (queue.length > 3) queue.shift();
    pump();
  }
  function pump() {
    if (busy || !queue.length) return;
    busy = true; const [kind, data] = queue.shift();
    const el = Object.assign(document.createElement('div'), { className: `fx-ov fx-ov-${kind}` });
    el.innerHTML = OVERLAYS[kind](data); $fx.append(el);
    const ms = RUN[kind]?.(el, data) || 400;
    setTimeout(() => { el.remove(); busy = false; pump(); }, dur(ms));
  }
  function clearOverlays() { queue.length = 0; $fx.querySelectorAll('.fx-ov').forEach((e) => e.remove()); busy = false; }

  const lines = '<span class="fx-line fx-line-t"></span><span class="fx-line fx-line-b"></span><span class="fx-diamond"></span>';
  const OVERLAYS = {
    // A policy slams onto the board: Loyalist blue or Syndicate red-orange.
    slam: ({ policy }) => `<div class="fx-3d ${policy === 'R' ? 'is-reform' : 'is-decree'}">${lines}<div class="fx-slam"><span class="fx-slam-face">${art(policy === 'R' ? 'torch' : 'chain')}<b>${policy === 'R' ? 'Reform' : 'Decree'}</b></span><em class="fx-stamp">Enacted</em></div></div>`,
    // Cards drawn from the pile slide out, face down: only that they were drawn is public.
    deal: ({ count }) => `<div class="fx-3d">${lines}<div class="fx-hand">${Array.from({ length: count }, (_, i) => `<span class="fx-back" style="--i:${i};--o:${i - (count - 1) / 2}">${art('ballot')}</span>`).join('')}</div></div>`,
    // Third failed government: the tracker clicks forward.
    unrest: () => `<div class="fx-3d"><div class="fx-pill gl-card"><b>Unrest</b><span class="fx-pips">${[0, 1, 2].map((i) => `<i class="${i < TRACKER_MAX - 1 ? 'on' : 'last'}"></i>`).join('')}</span><b class="fx-3of3">3/3</b></div></div>`,
    // An execution: the table dims and the player's card fades out.
    execute: ({ name, exiled }) => `<div class="fx-scrim"></div><div class="fx-3d"><div class="fx-victim gl-card"><span class="fx-disc">${esc([...name][0] || '?')}</span><b>${esc(name)}</b><small>${exiled ? 'was exiled' : 'was executed'}</small><span class="fx-gone"></span></div></div>`,
  };
  const RUN = {
    slam(el, { policy }) {
      const team = policy === 'R' ? 'reform' : 'cabal';
      burst(el, 'spark', team, { delay: 50 });
      addLive(() => $app.querySelectorAll(policy === 'R' ? `.board.a-reform .slot.is-reform:nth-child(${S.view.game.reform})` : `.board.a-cabal .slot.is-decree:nth-child(${S.view.game.decree})`), 'fx-slot-slam', { delay: 160, dur: 240 });
      return 400;
    },
    deal() { return 400; },
    unrest() { return 400; },
    execute() { return 400; },
  };

  // ------------------------------------------------------------ what changed in the public view
  function onView(prev, v) {
    if (v.phase === 'lobby' || !v.game) { last = {}; }
    if (!prev?.game || !v.game || !on(v)) return;
    const p = prev.game; const g = v.game;
    const enacted = g.reform + g.decree > p.reform + p.decree;
    if (g.tracker > p.tracker && g.tracker < TRACKER_MAX) addLive(() => $app.querySelectorAll(`.rejects i:nth-of-type(${g.tracker})`), 'fx-click', { dur: 200 });
    const third = p.tracker === TRACKER_MAX - 1 && (g.tracker >= TRACKER_MAX || (enacted && g.tracker === 0 && g.lastPolicy && !g.lastPolicy.byGov));
    if (third) play('unrest');
    if (enacted && g.lastPolicy) play('slam', { policy: g.lastPolicy.policy });
    for (const id of g.dead) if (!p.dead.includes(id)) play('execute', { name: nameOf(v, id), exiled: g.exiled.includes(id) });
    if (v.phase === 'legislate' && g.cardsApp && !v.me?.hand && (prev.phase !== 'legislate' || p.leg !== g.leg) && g.leg !== 'veto') play('deal', { count: g.leg === 'speaker' ? 3 : 2 });
  }

  // ------------------------------------------------------------ after every render
  let last = {};
  function after() {
    $html.dataset.fx = on() ? 'on' : 'off';
    if (!on()) return;
    for (const el of $app.querySelectorAll('[data-roll]')) { // numbers that roll when they change
      const k = el.dataset.roll; const val = el.textContent;
      if (k in last && last[k] !== val) addLive(() => $app.querySelectorAll(`[data-roll="${k}"]`), 'fx-roll', { dur: 300 });
      last[k] = val;
    }
    applyLive();
  }

  // ------------------------------------------------------------ the end: one burst over the winners, once per game
  function gameOver(ev) {
    const v = S.view; if (!v || S.ui.overShown === `${S.code}:${ev.over}`) return;
    S.ui.overShown = `${S.code}:${ev.over}`; clearOverlays();
    if (!on()) return;
    const el = Object.assign(document.createElement('div'), { className: 'fx-parts' }); $fx.append(el);
    burst(el, 'conf', ev.winner === 'reform' ? 'reform' : 'cabal'); setTimeout(() => el.remove(), dur(400));
    if (navigator.vibrate) try { navigator.vibrate(ev.you === 'won' ? [40, 40, 60] : 30); } catch { /* ignore */ }
  }

  return {
    onView, after, gameOver,
    reset() { clearOverlays(); last = {}; },
  };
}
