// The Gilded Chamber client: routing, the live WebSocket, and every screen. Each update renders the whole page as markup,
// then morph() patches only what changed into the live page (no full rebuild, so no restyle of every node, no replayed
// animations, no lost scroll inside lists); focus and typed text survive because inputs pause re-renders.
// Table things (chat, log, tools, host dashboard frame) come from table_ui.js.
import { guardLeave, mountMenu } from './play.js';
import { ui } from './ui_icons.js';
import { art, ROLE_ART, POWER_ART } from './art.js';
import { cardArt, ROLE_CARD, PARTY_CARD, POLICY_CARD } from './card_art.js';
import { ROLES, TEAMS, POWERS, POWER_TEXT, roleList, MIN_PLAYERS, MAX_PLAYERS, REFORM_TO_WIN, DECREE_TO_WIN, VETO_AT, PRETENDER_DANGER, TRACKER_MAX, startingDeck } from './rules.js';
import { pruneClosedRooms } from './flair.js';
import { makeTable, askConfirm, faqPage, wireFaqSearch } from './table_ui.js';
import { makeFx } from './fx.js';
import { qrSvg } from './qr.js';
import { hostStep, joinStep, codeCard, playerRows, MSG, ask, h, btn } from '../rooms/views.js';
import { toggleFullscreen, revealAfterRelease, TAP_REVEAL_MS, wantsWake, screenKey, motionOk, makeWake, haptic } from './phone.js';
import { FAQ } from './faq.js';
import { rolesInGame, rolesSeats, rolesSheetBody, rolesChip } from './roles_sheet.js';
import { makeSetup } from './setup_flow.js';
import { openSheet, closeSheets } from './sheets.js';
import { hostNav } from './host-nav.js';
import { errorBody, errorButtons, crashHtml, FATAL, ENDED } from './error-screen.js';
import { wakeReconnect } from './wake.js';
import { backClosesSheets } from './back-sheet.js';
import { morph } from './morph.js';
import { morphFrom, morphBack } from './more-pill.js';
// Back (Android Back, the iOS edge swipe) closes the top sheet or confirm first, the same as Escape. They are <dialog>s on
// <body>, so watching body's children keeps Back in step with them.
const backNav = backClosesSheets(() => {
  const d = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (d) return { key: `${d.className}|${(d.querySelector('h2') || d).textContent.trim().slice(0, 40)}`, close: () => d.dispatchEvent(new Event('cancel', { cancelable: true })) };
  // The Tools sheet lives inside #app (not a <dialog>), so paint() calls sync() too.
  return $app.querySelector('.tools-sheet') ? { key: 'tools-sheet', close: closeTools } : null;
});
new MutationObserver(() => backNav.sync()).observe(document.body, { childList: true });

const $app = document.getElementById('app');
const $toast = document.getElementById('toast');
const $html = document.documentElement;
const KEY = 'council';

const S = { mode: 'home', code: null, view: null, fatal: null, conn: true, transport: null,
  ui: { open: {}, flip: false, draft: {}, fresh: {}, tab: 'game', side: 'chat', tally: {}, rolesSeen: {}, setup: null } };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const initial = (n) => esc(([...String(n || '').trim()][0] || '?').toUpperCase());
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* blocked */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* blocked */ } },
};
const send = (a) => S.transport?.send(a);
// A Host tap is sent once. Until the next view arrives (or 1.5 s, so a lost message cannot freeze the Host) the dock and
// Restart stay off. Every Host message says which view it was tapped on (rev), so a second tap against the old view is
// refused by the room instead of acting on the next step.
const HOST_HOLD_MS = 1500;
let hostHeldUntil = 0;
const hostHeld = () => Date.now() < hostHeldUntil;
function hostSend(a) {
  if (hostHeld()) return;
  hostHeldUntil = Date.now() + HOST_HOLD_MS; send({ ...a, rev: S.view?.rev }); setTimeout(render, HOST_HOLD_MS + 20);
}
let toastT;
function toast(m) { $toast.textContent = String(m); $toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $toast.classList.remove('on'), 3200); }
// Light or dark by hand is the shared sun/moon icon in the kit top bar (packages/foundation/theme.mjs). One-time move of an old
// Gilded choice into the shared one: the three-state "low light" setting (this game's .dim key, or the short-lived gk:theme key)
// becomes the shared cookie, dim -> dark; the old keys go. Nothing is written when the visitor already chose.
(() => {
  try {
    const had = /(?:^|; )theme=(?:light|dark)(?:;|$)/.test(document.cookie) || ['light', 'dark'].includes(localStorage.getItem('theme'));
    const old = localStorage.getItem('gk:theme'); const dim = localStorage.getItem(`${KEY}.dim`);
    const v = old === 'light' || old === 'dark' ? old : dim === '1' ? 'dark' : '';
    if (v && !had) {
      const host = /(^|\.)hatethespurs\.com$/.test(location.hostname) ? '; Domain=.hatethespurs.com' : '';
      document.cookie = `theme=${v}${host}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
      localStorage.setItem('theme', v);
      document.documentElement.dataset.theme = v;
    }
    localStorage.removeItem('gk:theme'); localStorage.removeItem(`${KEY}.dim`);
  } catch { /* storage blocked: nothing to move */ }
})();

// ---------------------------------------------------------------- render
let pending = false; let lastKey = null; let vtBusy = false;
const reducedMq = matchMedia('(prefers-reduced-motion: reduce)');
const wake = makeWake();
// A new screen or step (not every live update) fades in once (opacity only, class removed on animationend).
// Same-screen updates paint directly, so nothing animates twice. Honours reduced motion and the Animations switch.
// A repaint between a tap's pointerdown and the focus it causes would swallow the tap (a text box that "won't focus"),
// so repaints wait while a finger is down on a text field.
let fieldDown = false;
addEventListener('pointerdown', (e) => { if (e.target.closest?.('input,textarea,select,label.field')) fieldDown = true; }, true);
addEventListener('pointerup', () => { if (!fieldDown) return; setTimeout(() => { fieldDown = false; if (pending) render(); }, 350); }, true);
addEventListener('pointercancel', () => { fieldDown = false; }, true);
// A route change is a new screen: a text field still focused from the old one (Enter in "Your name" opens the room) would make
// render() skip painting it, leaving the home screen up with the name still typed. Let go of the field first.
const leaveField = () => { fieldDown = false; const a = document.activeElement; if (a && $app.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) a.blur(); };
let toTop = false;
if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; // hash routes must not restore an old offset
const isFaqKey = (k) => typeof k === 'string' && k.startsWith('faq|');
// A one-shot entrance class, dropped when its own animation ends (a child's animationend bubbles up, so check the target).
function replayIn(el, cls) {
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  const end = (e) => { if (e.target !== el) return; el.classList.remove(cls); el.removeEventListener('animationend', end); };
  el.addEventListener('animationend', end);
}
function render() {
  if (vtBusy) { pending = true; setTimeout(() => { if (pending) render(); }, 60); return; }
  if (fieldDown) { pending = true; return; }
  const a = document.activeElement;
  if (a && $app.contains(a) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== 'checkbox' && a.type !== 'radio') { pending = true; return; }
  pending = false;
  // The room's first view replacing the connecting placeholder is the same screen: no second slide right after the first.
  const settling = lastKey !== null && lastKey === `${S.mode}|||`;
  const key = screenKey(S.mode, S.view); const changed = lastKey !== null && key !== lastKey && !settling;
  // Opening or leaving the FAQ (design review, Oct 30 2026: "janky"): no view transition. Its snapshot groups animate width, height
  // and backdrop-filter; the page fades and slides in on opacity + transform only (.faq-in, 220 ms). Motion only: content untouched.
  const faqHop = isFaqKey(lastKey) || isFaqKey(key); lastKey = key;
  if (changed) toTop = true; // a new screen (the deal, a new phase) opens at the top, so a face-down card is in view
  const animate = changed && !document.hidden && motionOk(S.view, reducedMq.matches);
  // New screens slide in like Mafia Night's: the old one slips left, the new one glides in (transform and opacity only).
  if (animate && faqHop) { paint(); replayIn($app.querySelector(':scope > main') || $app, 'faq-in'); return; }
  if (animate && document.startViewTransition && !vtBusy) {
    vtBusy = true;
    try {
      const vt = document.startViewTransition(() => { paint(); });
      const done = () => { vtBusy = false; };
      vt.finished.then(done, done);
      for (const pr of [vt.ready, vt.updateCallbackDone]) pr.catch(() => {});
      return;
    } catch { vtBusy = false; }
  }
  paint();
  if (animate) {
    $app.classList.add('screen-in');
    $app.addEventListener('animationend', () => $app.classList.remove('screen-in'), { once: true });
  }
}
const TITLES = { home: 'The Gilded Chamber', hostStep: 'Host a game | The Gilded Chamber', joinStep: 'Join a game | The Gilded Chamber', rules: 'How to play | The Gilded Chamber', faq: 'Questions and answers | The Gilded Chamber', screen: 'Table screen | The Gilded Chamber' };
function paint() {
  document.title = S.ended ? 'Game ended | The Gilded Chamber' : S.mode === 'play' && S.code ? `Room ${S.code} | The Gilded Chamber` : TITLES[S.mode] || 'The Gilded Chamber';
  const y = window.scrollY;
  $html.dataset.phase = S.view?.phase || S.mode;
  // No "Install app" pop-up while anyone is setting up, joining or playing (public/pwa-install.js reads this).
  $html.dataset.pwaQuiet = S.mode === 'home' || S.mode === 'faq' || S.mode === 'rules' ? '0' : '1';
  $html.dataset.screen = S.mode === 'screen' ? '1' : '';
  // the wood-and-ballot setup look, in the lobby only. Remove the attribute otherwise: an empty data-gs still matches
  // html[data-gs] and hid the sun and columns (and swapped the page background) on every other screen.
  if (S.mode === 'play' && S.view?.phase === 'lobby' && S.view.kind !== 'screen') $html.dataset.gs = '1'; else delete $html.dataset.gs;
  $html.classList.toggle('fx-off', S.view?.anim === false); // the host's Animations switch: card flips are skipped too
  // Lists that follow the newest line (the chat) stay pinned to the bottom only if the reader was already there.
  const pinned = new Set([...$app.querySelectorAll('[data-scroll]')].filter((el) => el.scrollHeight - el.scrollTop - el.clientHeight < 40).map((el) => el.dataset.scroll));
  const known = new Set([...$app.querySelectorAll('[data-scroll]')].map((el) => el.dataset.scroll));
  const oldSheet = $app.querySelector('.tools-sheet'); const oldScrim = $app.querySelector('.tools-scrim');
  try { morph($app, screen()); } catch (e) { console.error(e); crash(); return; }
  toolsMorph(oldSheet, oldScrim);
  mountSlots();
  mountHostMenu();
  S.ui.fresh = {};
  // Same screen: keep the reader's place. New screen: start at the top (design review, 2026-10-28: "open to the top", card still hidden).
  if (toTop) window.scrollTo(0, 0); else if (window.scrollY !== y) window.scrollTo(0, y);
  toTop = false;
  for (const el of $app.querySelectorAll('[data-scroll]')) if (pinned.has(el.dataset.scroll) || !known.has(el.dataset.scroll)) el.scrollTop = el.scrollHeight;
  fx.after();
  setup.afterPaint(reducedMq.matches);
  wake(S.mode !== 'home' && wantsWake(S.view));
  if (S.mode === 'home' && !S.pruned) { S.pruned = true; pruneClosedRooms($app, (c) => { store.del(`${KEY}.player.${c}`); store.del(`${KEY}.host.${c}`); }); }
  backNav.sync();
}
// The Tools sheet grows out of the pill and shrinks back into it (more-pill.js). That is its only motion: the sheet has no
// CSS entrance, so a live update never replays anything. Animations off (html.fx-off): no movement, focus moves by hand.
function toolsMorph(oldSheet, oldScrim) {
  const sheet = $app.querySelector('.tools-sheet'); const pill = $app.querySelector('.tabbar .more-pill');
  const still = $html.classList.contains('fx-off');
  if (sheet && !oldSheet) {
    if (still) (sheet.querySelector('button:not([disabled])') || sheet).focus({ preventScroll: true }); else morphFrom(pill, sheet);
  } else if (!sheet && oldSheet && pill) {
    if (still || !pill.getClientRects().length) pill.focus({ preventScroll: true }); else morphBack(pill, oldSheet, oldScrim);
  }
}
function closeTools() { S.ui.toolsOpen = false; render(); }
// Escape closes the Tools sheet; a confirm or the roles sheet on top of it closes first (native dialogs handle their own Escape).
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && S.ui.toolsOpen && !document.querySelector('dialog[open]')) closeTools(); });
// Wide screens show Tools as a side tab: a sheet open while the screen widens (a rotated tablet) becomes that tab.
matchMedia('(min-width:1100px)').addEventListener?.('change', (e) => { if (e.matches && S.ui.toolsOpen) { S.ui.toolsOpen = false; S.ui.side = 'tools'; render(); } });
document.addEventListener('focusout', () => { if (pending) setTimeout(render, 50); });
const T = makeTable({ S, send, esc, ui, toast, render });
const fx = makeFx({ S, send, esc });
// The three play modes, named as the printed guide and the Seating step name them (Own phones = Phones mode, Mixed = Hybrid, One phone = Host-only mode).
const MODE_NAMES = { phone: 'Phones mode', hybrid: 'Hybrid', physical: 'Host-only mode' };
const setup = makeSetup({ S, send, store, render, esc, ui, art, toast, openSheet, askConfirm, modeNames: MODE_NAMES });

// The one client error screen: title + short line + the two home buttons. Fixed words only, never raw error text.
const errorScreen = ({ title, line, icon = 'warning' }) => errorBody({ title, line, icon: icon === 'ballot' ? art('ballot') : ui(icon, 'is-big') });
function crash() {
  try { $html.dataset.phase = 'home'; $app.innerHTML = crashHtml(); } catch { /* nothing more to do */ }
}
const nothingShown = () => !$app.querySelector('main,.layout');
addEventListener('error', () => { if (nothingShown()) crash(); });
addEventListener('unhandledrejection', () => { if (nothingShown()) crash(); });

function screen() {
  if (S.ended) return errorScreen({ ...ENDED.host, icon: 'ballot' });
  if (S.fatal) return errorScreen(S.fatal);
  if (S.mode === 'home') return home();
  if (S.mode === 'hostStep') return entryPage('Host a game');
  if (S.mode === 'joinStep') return entryPage('Join a game');
  if (S.mode === 'rules') return rulesPage();
  if (S.mode === 'faq') return faqPage(FAQ, esc, ui, 'Questions and answers', '', '');
  const banner = !S.conn ? `<div class="banner${S.connLong ? ' banner-lost' : ''}" role="status">${ui('wifi-off')} ${MSG.lost}${S.connLong ? errorButtons() : ''}</div>` : '';
  const v = S.view;
  if (!v) {
    if (S.mode === 'screen' || store.get(`${KEY}.player.${S.code}`) || S.pendingJoin || S.joining) return banner + `<main id="main" class="wrap"><div class="empty">${art('table')}<p>Opening the room…</p></div></main>`;
    return banner + joinForm();
  }
  if (v.kind === 'screen') return banner + tableScreen(v);
  return banner + appbar(v) + layout(v);
}

// Swipeable scroll-snap row with a peek of the next slide and tappable dots (dots follow the scroll, see the scroll listener).
const carousel = (cls, label, slides) => `<div class="car" role="group" aria-roledescription="carousel" aria-label="${label}">
  <ol class="${cls} car-track" tabindex="0">${slides.map((x, i) => `<li class="car-slide" aria-label="${i + 1} of ${slides.length}">${x}</li>`).join('')}</ol>
  <div class="car-dots">${slides.map((_, i) => `<button type="button" class="car-dot${i ? '' : ' on'}" data-a="slide" data-i="${i}" aria-label="Go to ${i + 1} of ${slides.length}"></button>`).join('')}</div></div>`;
// Boss, the gilded mask on the home screen: the Boss hides behind it. A tap tilts it; the blink is one-shot, so nothing loops.
function bossMask() {
  return `<svg class="gc-mask" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
    <path class="gm-face" d="M18 46Q60 18 102 46Q102 84 60 108Q18 84 18 46Z"/>
    <path class="gm-eye" d="M32 58Q42 50 52 58Q42 66 32 58Z"/><path class="gm-eye" d="M68 58Q78 50 88 58Q78 66 68 58Z"/>
    <path class="gm-smile" d="M46 84Q60 92 74 84" fill="none" stroke-linecap="round"/></svg>`;
}
const maskPulse = (el, cls) => {
  el.classList.remove(cls); void el.getBoundingClientRect(); el.classList.add(cls);
  el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
};
setInterval(() => document.querySelectorAll('.gc-mask:not(.blink)').forEach((m) => maskPulse(m, 'blink')), 5600);
document.addEventListener('click', (e) => { const m = e.target.closest?.('.gc-mask'); if (m) maskPulse(m, 'tilt'); });

function home() {
  const mine = Object.keys(localStorage).filter((k) => k.startsWith(`${KEY}.player.`)).map((k) => k.slice(KEY.length + 8));
  return `<main id="main" class="f-wrap home">
    <div class="f-pane f-pane--lead"><section class="f-hero home-hero">${bossMask()}
      <p class="home-meta">5 to 10 players, one phone each</p><h1 class="f-h1">The Gilded Chamber</h1>
      <p class="f-lede">Most players are Loyalists. The Syndicate hide among them, and one of them is the Boss.</p>
      <p class="f-text">Vote in governments and pass policies. Find the Boss before they take over.</p>
      <div class="pile" role="img" aria-label="The policy pile holds 6 Reforms and 11 Decrees"><span class="pile-r"><b>6</b>Reforms</span><span class="pile-d"><b>11</b>Decrees</span></div>
    </section></div>
    <div class="f-pane f-pane--side">
      <section class="f-box f-card home-actions">
        <button type="button" class="f-btn f-btn--primary" data-a="goHost">Host a game</button>
        <button type="button" class="f-btn f-btn--secondary" data-a="goJoinStep">Join a game</button>
        ${mine.map((c) => `<p class="resume-row" data-room="${esc(c)}"><a class="resume" href="#/play/${esc(c)}">Rejoin <b class="code">${esc(c)}</b></a><button type="button" class="f-btn f-btn--secondary resume-x" data-a="forgetRoom" data-v="${esc(c)}" aria-label="Forget room ${esc(c)} on this phone">${ui('x')}</button></p>`).join('')}</section>
      <ul class="f-list home-links"><li><a class="f-row" href="#/rules"><span class="f-row__main"><b>How to play</b><br><span class="f-row__meta">Roles, voting, policies and how to win.</span></span></a></li></ul>
    </div>
  </main>`;
}

const powerRow = (n) => POWERS[n].map((p) => (p ? POWER_TEXT[p][0] : 'No power')).join(', ');
const CARD_GALLERY = [['loyalistRole', 'Loyalist', 'Most of the table. Knows nothing.'], ['syndicateRole', 'Syndicate', 'Knows the team and the Boss.'], ['bossRole', 'The Boss', 'Wins if elected after three Decrees.'],
  ['reform', 'Reform', 'Five win it for the Loyalists.'], ['decree', 'Decree', 'Six win it for the Syndicate.'], ['loyalistParty', 'Loyalist party', 'What an Inquiry shows.'], ['syndicateParty', 'Syndicate party', 'The Boss shows this too.']];
function rulesPage() {
  const rows = Object.keys(TEAMS).map((n) => `<tr><td>${n}</td><td>${TEAMS[n][0]}</td><td>${TEAMS[n][1]} + the Boss</td><td>${powerRow(n)}</td></tr>`).join('');
  return `<main id="main" class="f-wrap rules">
    <div class="f-pane f-pane--lead"><section class="f-hero"><h1 class="f-h1" tabindex="-1">How to play</h1>
      <p class="f-lede">Pass your side’s policies: five Reforms for the Loyalists, six Decrees for the Syndicate.</p></section>
      <div class="f-btn-row"><a class="f-btn f-btn--secondary" href="#/">${ui('back')} Gilded Chamber home</a><a class="f-btn f-btn--secondary" href="#/faq">Questions and answers</a></div></div>
    <div class="f-pane f-pane--side">
    <section class="f-box f-card"><h2 class="f-card__title">Who plays</h2>
      <p>Everyone gets a secret role. Most of you are <b class="t-reform">Loyalists</b>. The rest are <b class="t-cabal">the Syndicate</b>, and one of them is <b class="t-cabal">the Boss</b>. The Syndicate know each other and who the Boss is. The Boss only knows the Syndicate in 5 and 6 player games. Loyalists know nothing, so they have to work out who to trust.</p>
      <p>One person taps <b>Host a game</b> and shares the 6-letter code. Everyone else enters the code on their own phone and taps <b>Join</b>. The host can play too, or just run the table.</p>
      <h2 class="f-card__title">One round</h2>
      <ol class="f-rules" aria-label="One round">${[
        'Tap <b>See my role</b>, then press and hold your card to look. Tap <b>I’m ready</b>. The first round starts when everyone is ready.',
        'Each round one player is the Speaker. The Speaker taps another player to nominate them as Steward. The two players from the last elected government can’t be nominated (once five or fewer players are left, only the last Steward is barred).',
        'Everyone still in the game votes <b>Aye</b> or <b>Nay</b>. If there are more Ayes than Nays, the government is elected. A tie fails.',
        'If the vote fails, Unrest moves one step and the next player becomes Speaker. After three failed votes in a row, the top policy is enacted, with no power.',
        'If the government is elected, three policies are drawn and the Speaker sees only two of them, taps one and taps <b>Discard this policy</b>. The Steward gets the other one plus the third, which the Speaker never saw, taps one and taps <b>Enact this policy</b>. No talking while you do this. The pile holds 6 Reforms and 11 Decrees.',
        'Some Decrees give the Speaker a power, shown on the board. Once five Decrees are down, the Steward can tap <b>Propose veto</b>. If the Speaker agrees, both policies are thrown out and Unrest moves one step.',
        'Then the next player in seat order becomes Speaker, and a new round starts.'].map((x) => `<li><p>${x}</p></li>`).join('')}</ol>
      <p class="f-muted">For example, Priya is the Speaker and nominates Sam. The vote is 4 Aye, 3 Nay, so they are elected. Priya is shown a Decree and a Reform and discards the Reform. Sam gets the Decree and the sealed third, another Decree, and enacts one. Priya says they passed a Reform. Sam says they got a Decree. Now the table has to decide who is lying.</p>
      <h2 class="f-card__title">How it ends</h2>
      <p>The game ends the moment one side wins. The Loyalists win with five Reforms, or by executing the Boss. The Syndicate win with six Decrees, or if the Boss is elected Steward once three Decrees are on the board.</p>
      <p>Playing with real cards? In setup, pick <b>One phone</b>. Everyone votes and passes tiles at the table, and the host enters each result, so the host’s phone keeps the board.</p>
    </section>
    <section class="f-box f-card cards-gallery"><h2 class="f-card__title">The cards</h2>
      <p class="f-muted">Swipe to see every card the app shows.</p>
      ${carousel('cards', 'The cards, swipe to browse', CARD_GALLERY.map(([k, t, d]) => `<figure class="gal-card">${cardArt(k)}<figcaption><b>${t}</b>${d}</figcaption></figure>`))}</section>
    <section class="f-box f-card"><h2 class="f-card__title">Table sizes and powers</h2>
      <div class="f-table-wrap"><table class="f-table sizes"><thead><tr><th>Players</th><th>Loyalists</th><th>Syndicate</th><th>Decrees 1 to 5</th></tr></thead><tbody>${rows}</tbody></table></div>
      <ul class="tips">${Object.entries(POWER_TEXT).map(([k, [t, d]]) => `<li>${art(POWER_ART[k])} <b>${t}.</b> ${esc(d)}</li>`).join('')}</ul></section>
    </div>
  </main>`;
}

// Host a game and Join a game are the shared views (rooms/views.js), mounted into a slot (see "slots" below).
const entryPage = (title) => `<main id="main" class="f-wrap rm-entrypage"><div class="f-pane f-pane--lead"><h1 class="sr-only">${esc(title)}</h1><div class="rm-slot" data-slot="entry"></div></div></main>`;
function joinForm() { return entryPage(S.code ? `Join room ${S.code}` : 'Join a game'); }

const PHASE = { lobby: ['Gathering', 'table'], reveal: ['Secret roles', 'cards'], nominate: ['Nomination', 'gavel'], vote: ['Election', 'hand'],
  check: ['A question', 'question'], legislate: ['Session', 'rules'], chaos: ['Unrest', 'warning'], power: ['Power', 'sparkle'], over: ['Game over', 'trophy'] };
const rolesChipBtn = (v) => { const c = rolesChip(v); return `<button type="button" class="f-btn f-btn--secondary roles-chip" data-a="roles" aria-label="${esc(c.label)}">${esc(c.text)}</button>`; };
function appbar(v) {
  const [label, icon] = PHASE[v.phase] || ['', 'game'];
  return playBar(`<span class="ab-word">Room </span><span class="code">${esc(v.code)}</span>`,
    `${T.timerChip(v)}${rolesChipBtn(v)}<span class="phase-badge">${ui(icon)}<span class="pb-t">${label}</span></span>${v.me?.host ? '<span class="menu-mount"></span>' : ''}`);
}
// The play bar: the room and its status chips in one row at the top of the page (the kit header holds only the name, the home link and Help).
const playBar = (title, actions) => `<div class="f-playbar play-bar"><p class="play-room">${title}</p>${actions}</div>`;

const nameOf = (v, id) => v.players.find((p) => p.id === id)?.name || '?';
const names = (v, ids) => ids.map((id) => esc(nameOf(v, id))).join(', ');
const isPhys = (v, id) => v.mode.play === 'physical' || !!v.players.find((p) => p.id === id)?.phoneless;

function layout(v) {
  const tab = S.ui.tab;
  const main = v.phase === 'lobby' ? lobby(v) : gameMain(v);
  const sideTabs = [['chat', 'Chat'], ['tools', 'Tools'], ...(v.me?.host ? [['host', 'Host']] : [])];
  const sideKey = ['chat', 'host'].includes(tab) ? tab : S.ui.side;
  const open = !!S.ui.toolsOpen;
  const side = sideKey === 'tools' ? T.toolsPane(v) : sideKey === 'host' ? hostPane(v) : T.chatPane(v);
  return `<div class="layout" data-tab="${tab}"${open ? ' inert' : ''}>
    <main id="main" class="col col-main wrap game" data-pane="game">${takeoverNote(v)}${v.paused ? `<p class="note is-warn">${ui('pause')} The host paused the game.</p>` : ''}${main}</main>
    <aside class="col col-log" data-pane="log">${T.logPane(v, v.game ? chronicle(v) : '')}</aside>
    <aside class="col col-side" data-pane="side"><div class="seg side-seg" role="tablist">${sideTabs.map(([k, l]) => `<button type="button" role="tab" data-a="side" data-v="${k}" aria-selected="${sideKey === k}">${l}</button>`).join('')}</div>${side}</aside>
  </div>${T.tabbar(v)}${open ? toolsSheet(v) : ''}`;
}
// The host's phone is away (battery, closed tab, cleared storage): anyone at the table can take over, as in every
// rooms game. The server waits 15 seconds from when the host's phone left before it allows it.
function takeoverNote(v) {
  const h = v.players?.find((p) => p.host);
  if (!v.me || v.me.host || !h || h.online) return '';
  return `<div class="note is-warn takeover"><p>${esc(h.name)}’s phone is away, so nobody can run the host’s steps. If they don’t come back, take over as host.</p><button type="button" class="f-btn f-btn--secondary" data-a="claimHost">Take over as host</button></div>`;
}

// Phones: Table Tools in a sheet, after the tab bar and inside #app, so .layout and the tab bar stay the same nodes, every
// button reaches the click handler and morph() keeps it live (data-mk matches the two nodes by key).
const toolsSheet = (v) => `<div class="tools-scrim" data-mk="tools-scrim" data-a="toolsClose"></div><section class="tools-sheet" data-mk="tools-sheet" role="dialog" aria-modal="true" aria-label="Table tools" tabindex="-1">
    <div class="tools-sheet-top"><button type="button" class="f-btn f-btn--secondary" data-a="toolsClose">Close</button></div>${T.toolsPane(v)}</section>`;

// Two panes, like every page: the board and the table lead, the phase and its action sit beside them.
// Phones get one column. When it's this player's move the action pane comes first in the DOM, so it's on screen without
// scrolling; side by side the grid areas keep the board on the left either way.
function gameMain(v) {
  const table = roundTable(v);
  // Choosing a player happens on the round table, so then the table leads the action pane and is not below the boards.
  const picking = table.includes('can-pick') && !(v.me?.watch && !v.me.host);
  const lead = `<div class="pane lead">${v.phase === 'over' ? overHero(v) : ''}${board(v)}${picking ? '' : table}</div>`;
  if (v.me?.watch && !v.me.host) return `<div class="duo">${lead}<div class="pane side"><section class="stage"><p class="say">You are watching this game. You’ll see what the whole table sees.</p></section>${lastReveals(v)}</div></div>`;
  const side = `<div class="pane side">${picking ? table : ''}${stage(v)}${lastReveals(v)}${myCardBlock(v)}${dock(v)}</div>`;
  const first = picking || myMove(v);
  return `<div class="duo${first ? ' act-first' : ''}">${first ? side + lead : lead + side}</div>`;
}
function myMove(v) {
  const g = v.game; const me = v.me; if (!g || !me) return false;
  if (v.phase === 'reveal') return !!me.role && !g.ready.includes(me.id);
  if (v.phase === 'vote') return v.mode.votes === 'app' && !('vote' in me) && (g.alive.includes(me.id) || g.exiled.includes(me.id));
  if (v.phase === 'legislate') return !!me.hand || (g.leg === 'veto' && g.speaker === me.id) || (!g.cardsApp && me.host);
  if (v.phase === 'power') return g.power === 'peek' && g.speaker === me.id;
  return ['check', 'chaos'].includes(v.phase) && me.host;
}

// ---- the shared host, join and lobby views (rooms/views.js, the one standard) ----------------------------------------------
// The views are DOM nodes; this page is markup that morph() patches. A page leaves an empty <div class="rm-slot" data-slot="x">
// and paint() fills it after morph, with a cached node when nothing it shows has changed (so a form keeps what is typed).
const nodeCache = new Map();
const cachedNode = (name, key, build) => { const c = nodeCache.get(name); if (c && c.key === key) return c.node; const node = build(); nodeCache.set(name, { key, node }); return node; };
const joinLink = (code) => `${location.origin}/#/play/${code}`;
const lobbyRows = (v) => v.players.map((p) => ({ id: p.id, name: p.name, host: p.host, me: p.id === v.me?.id, away: !p.online && !p.phoneless,
  tag: p.watch ? (p.host ? 'sits out' : 'watching') : p.phoneless ? 'no phone' : null }));
function entryNode() {
  const draft = S.ui.draft; const err = S.entryErr || '';
  if (S.mode === 'hostStep') {
    return cachedNode('entry', `host|${S.busy}|${err}`, () => {
      const node = hostStep({ name: draft.hostName ?? store.get(`${KEY}.name`) ?? '', busy: S.busy, error: err, onSubmit: createRoom, onBack: () => { location.hash = '#/'; },
        note: 'You can play too, or just run the table. Everyone else joins on their own phone with a 6-letter code.' });
      node.querySelector('#rm-host-name').dataset.i = 'hostName';
      return node;
    });
  }
  const code = S.mode === 'play' ? S.code : null;
  return cachedNode('entry', `join|${code}|${S.busy}|${err}`, () => {
    const node = joinStep({ code, codeValue: draft.joinCode || '', name: draft.joinName ?? store.get(`${KEY}.name`) ?? '', busy: S.busy, error: err, onSubmit: submitJoin, onBack: () => { location.hash = '#/'; } });
    node.querySelector('#rm-join-name').dataset.i = 'joinName';
    const c = node.querySelector('#rm-join-code'); if (c) c.dataset.i = 'joinCode';
    node.querySelector('form').insertBefore(h('p', { class: 'rm-note' }, 'If the game has started, you’ll watch unless the Host opens a seat for you.'), node.querySelector('button[type=submit]'));
    return node;
  });
}
const SLOTS = {
  entry: entryNode,
  code: () => { const v = S.view; if (!v) return null; return cachedNode('code', v.code, () => codeCard({ code: v.code, url: joinLink(v.code), gameName: 'The Gilded Chamber' })); },
  players: () => { const v = S.view; if (!v) return null; const host = !!v.me?.host; const rows = lobbyRows(v);
    return cachedNode('players', JSON.stringify([rows, host]), () => playerRows(rows, { onRemove: host ? (p) => send({ type: 'kick', id: p.id }) : null })); },
  leave: () => { const v = S.view; if (!v) return null;
    return cachedNode('leave', `${v.code}|${v.me?.host}`, () => btn('Leave game', async () => {
      const host = !!S.view?.me?.host;
      if (!(await ask({ title: 'Leave this game?', body: host ? 'The room stays open. Come back from the home screen with Rejoin.' : 'Your seat is given up.', ok: 'Leave', danger: true }))) return;
      if (!host) { send({ type: 'leave' }); store.del(`${KEY}.player.${S.code}`); }
      setTimeout(() => { location.hash = '#/'; }, host ? 0 : 150);
    })); },
};
function mountSlots() { for (const el of $app.querySelectorAll('[data-slot]')) { const node = SLOTS[el.dataset.slot]?.(); if (node && el.firstChild !== node) el.replaceChildren(node); } }

// Host: make the room, then the room's own page opens (the hash changes, so the focused field is let go first).
async function createRoom(name) {
  leaveField(); store.set(`${KEY}.name`, name); S.ui.draft.hostName = name; S.busy = true; S.entryErr = ''; render();
  const r = await fetch('/api/create', { method: 'POST' }).then((x) => x.json()).catch(() => ({ error: MSG.offline }));
  S.busy = false;
  if (r.error || !r.code) { S.entryErr = r.error === MSG.offline ? MSG.offline : MSG.noRoom; render(); return; }
  store.set(`${KEY}.host.${r.code}`, r.hostKey);
  sessionStorage.setItem(`${KEY}.pendingJoin`, name);
  location.hash = `#/play/${r.code}`;
}
// Join: the code field (or the code from the link) and the name. A code with no room says so here, in the form.
async function submitJoin(code, name) {
  leaveField(); store.set(`${KEY}.name`, name); S.ui.draft.joinName = name; S.ui.draft.joinCode = code; S.entryErr = '';
  if (S.mode === 'play' && S.code === code) { S.joining = true; render(); rawSend({ type: 'hello', join: name, hostKey: store.get(`${KEY}.host.${code}`) || undefined }); return; } // from a link: the room is already open
  S.busy = true; render();
  const ex = await fetch(`/api/room/${code}`).then((r) => (r.ok ? r.json() : null)).then((j) => (j ? j.exists === true : false), () => null).catch(() => null);
  S.busy = false;
  if (ex !== true) { S.entryErr = ex === null ? MSG.offline : MSG.notFound(code); render(); return; }
  sessionStorage.setItem(`${KEY}.pendingJoin`, name);
  location.hash = `#/play/${code}`;
}

// ---------------------------------------------------------------- lobby (the host's four-step setup lives in setup_flow.js / setup_ui.js)
const lobby = (v) => setup.html(v);

// ---------------------------------------------------------------- the board
function board(v) {
  const g = v.game;
  const rs = Array.from({ length: REFORM_TO_WIN }, (_, i) => `<div class="slot ${i < g.reform ? 'is-reform' : ''}" aria-label="Reform ${i + 1}${i < g.reform ? ', passed' : ''}">${i < g.reform ? art('torch') : i === REFORM_TO_WIN - 1 ? `<small>Win</small>` : ''}</div>`).join('');
  const ds = Array.from({ length: DECREE_TO_WIN }, (_, i) => {
    const p = g.powers[i]; const on = i < g.decree;
    const mark = on ? art('chain') : i === DECREE_TO_WIN - 1 ? '<small>Win</small>' : p ? `<span class="slot-power" title="${esc(POWER_TEXT[p][0])}">${art(POWER_ART[p])}<small>${esc(POWER_TEXT[p][0])}</small></span>` : '';
    return `<div class="slot ${on ? 'is-decree' : ''} ${i === PRETENDER_DANGER - 1 && !on ? 'is-danger' : ''}" aria-label="Decree ${i + 1}${on ? ', passed' : p ? `, ${POWER_TEXT[p][0]}` : ''}">${mark}</div>`;
  }).join('');
  const pips = Array.from({ length: TRACKER_MAX }, (_, i) => `<i class="${i < g.tracker ? 'on' : ''} ${i === TRACKER_MAX - 1 ? 'last' : ''}"></i>`).join('');
  return `<section class="boards" aria-label="The board">
    <div class="board a-reform"><h2 class="board-h">${art('torch')} Reforms <b data-roll="reform">${g.reform}/${REFORM_TO_WIN}</b></h2><div class="slots five">${rs}</div></div>
    <div class="board a-cabal"><h2 class="board-h">${art('chain')} Decrees <b data-roll="decree">${g.decree}/${DECREE_TO_WIN}</b></h2><div class="slots six">${ds}</div>
      <p class="board-note">${g.decree >= PRETENDER_DANGER ? 'With three Decrees on the board, electing the Boss as Steward wins for the Syndicate.' : 'From the third Decree, the Boss must not be elected Steward.'}${g.vetoOn ? ' Veto is unlocked.' : ''}</p></div>
    <ul class="board-foot board-counts" aria-label="Board counts"><li><span class="lbl" title="Unrest">${art('unrest')} Unrest</span> <b class="num" data-roll="tracker">${g.tracker}/${TRACKER_MAX}</b> <span class="rejects">${pips}</span></li>
      <li><span class="lbl">Draw pile</span> <b class="num" data-roll="pile">${g.pile}</b></li>
      <li><span class="lbl">Discards</span> <b class="num" data-roll="discards">${g.discards}</b></li></ul>
    ${g.reshuffleNow && !g.cardsApp ? `<p class="note is-warn">${ui('shuffle')} Fewer than three policies are left. Shuffle the discards into the draw pile.</p>` : ''}
  </section>`;
}

function marksFor(v) {
  const g = v.game; const m = {};
  const looking = isOpen('role'); // what you know shows only while the role card is open, like the role itself
  for (const k of looking ? v.me?.sees || [] : []) m[k.id] = k.tag === 'pretender' ? ['is-cabal', art('mask'), 'The Boss'] : ['is-cabal', art('chain'), 'Syndicate'];
  for (const k of looking ? v.me?.inquiries || [] : []) m[k.id] = k.party === 'cabal' ? ['is-cabal', art('lens'), 'Inquiry: Syndicate'] : ['is-reform', art('lens'), 'Inquiry: Loyalist'];
  if (v.moderator) for (const [id, r] of Object.entries(v.moderator.roles)) m[id] = [r.side === 'cabal' ? 'is-cabal' : 'is-reform', art(ROLE_ART[r.id]), r.name];
  for (const id of g.confirmedNot) if (!m[id]) m[id] = ['is-done', ui('check'), 'Not the Boss'];
  if (v.phase === 'vote') for (const id of g.voted) m[id] = ['is-done', ui('check'), 'Has voted'];
  if (v.phase === 'reveal') for (const id of g.ready) m[id] = ['is-done', ui('check'), 'Ready'];
  if (v.phase === 'over' && g.roles) for (const [id, r] of Object.entries(g.roles)) m[id] = [r.side === 'cabal' ? 'is-cabal' : 'is-reform', art(ROLE_ART[r.id]), r.name];
  return m;
}

function targeting(v) {
  const g = v.game; const me = v.me; if (!me) return null;
  const host = me.host;
  const forSpeaker = g.speaker === me.id || (host && isPhys(v, g.speaker));
  if (v.phase === 'nominate' && forSpeaker) return { act: 'nominate', ok: (id) => g.alive.includes(id) && id !== g.speaker && !g.ineligible.includes(id) };
  if (v.phase === 'power' && forSpeaker && g.power !== 'peek') return { act: 'power', ok: (id) => g.alive.includes(id) && id !== g.speaker && !(g.power === 'investigate' && g.investigated.includes(id)) && !(g.power === 'special' && g.exiled.includes(id)) };
  if (v.phase === 'vote' && v.mode.votes === 'physical' && host) return { act: 'tallyToggle', ok: (id) => g.alive.includes(id) || g.exiled.includes(id) };
  return null;
}

function roundTable(v) {
  const g = v.game; const seats = v.players.filter((p) => g.order.includes(p.id)); const n = seats.length;
  const meIdx = Math.max(0, seats.findIndex((p) => p.id === v.me?.id));
  const marks = marksFor(v); const tgt = targeting(v);
  const seatEls = seats.map((p, i) => {
    const ang = Math.PI / 2 + ((i - meIdx) * 2 * Math.PI) / n;
    const x = 50 + 41 * Math.cos(ang); const y = 50 + 41 * Math.sin(ang);
    const out = g.dead.includes(p.id); const exiled = g.exiled.includes(p.id);
    const can = tgt && tgt.ok(p.id);
    const yes = tgt?.act === 'tallyToggle' && S.ui.tally[p.id];
    const picked = (tgt?.act === 'nominate' && S.ui.nominee === p.id) || (tgt?.act === 'power' && S.ui.target === p.id);
    const mk = tgt?.act === 'tallyToggle' && can ? (yes ? ['is-reform', art('aye'), 'Aye'] : ['is-cabal', art('nay'), 'Nay']) : marks[p.id];
    const sp = g.speaker === p.id && v.phase !== 'over'; const ch = g.nominee === p.id && ['vote', 'legislate', 'check'].includes(v.phase);
    const limited = g.ineligible.includes(p.id) && p.id !== g.speaker && !out;
    const tag = can ? 'button' : 'div';
    const label = `${p.name}${sp ? ', Speaker' : ''}${ch ? ', Steward nominee' : ''}${out ? (exiled ? ', exiled' : ', executed') : ''}${limited ? ', term-limited' : ''}${mk ? `, ${mk[2]}` : ''}`;
    return `<${tag} class="knight ${p.id === v.me?.id ? 'is-me' : ''} ${ch ? 'on-team' : ''} ${can ? 'can-pick' : ''} ${picked ? 'is-picked' : ''} ${out ? 'is-out' : ''} ${p.online || p.phoneless ? '' : 'is-off'}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%"
      ${can ? `type="button" data-a="${tgt.act}" data-id="${p.id}" aria-pressed="${!!(yes || picked)}"` : ''} aria-label="${esc(label)}">
      <span class="knight-disc">${out ? art(exiled ? 'nay' : 'dagger') : initial(p.name)}${sp ? `<span class="knight-crown" title="Speaker">${art('speaker')}</span>` : ''}${ch ? `<span class="knight-lantern" title="Steward">${art('seal')}</span>` : ''}${mk ? `<span class="knight-mark ${mk[0]}" title="${esc(mk[2])}">${mk[1]}</span>` : ''}</span>
      <span class="knight-name">${esc(p.name)}${limited ? ' <small class="term">term limit</small>' : ''}</span></${tag}>`;
  }).join('');
  let felt = '';
  if (v.phase === 'nominate') felt = `<b>${esc(nameOf(v, g.speaker))}</b> holds the gavel${g.special ? ' (snap election)' : ''}.<br>Nominate a Steward.`;
  else if (v.phase === 'vote') felt = `<b>${esc(nameOf(v, g.speaker))}</b> and <b>${esc(nameOf(v, g.nominee))}</b>?<br>${v.mode.votes === 'app' ? `${g.voted.length} of ${g.alive.length + g.exiled.length} have voted` : 'Vote at the table'}`;
  else if (v.phase === 'legislate') felt = g.leg === 'speaker' ? `The Speaker reads the policies…` : g.leg === 'veto' ? 'A veto is proposed.' : 'The Steward chooses…';
  else if (v.phase === 'reveal') felt = g.appRoles ? `${g.ready.length} of ${n} have read their role` : 'Look at your role';
  else if (v.phase === 'power') felt = `<b>${esc(nameOf(v, g.speaker))}</b>: ${esc(POWER_TEXT[g.power][0])}`;
  else if (v.phase === 'check') felt = 'Waiting for the answer.';
  else if (v.phase === 'chaos') felt = 'Unrest. Turn over the top policy.';
  else if (v.phase === 'over') felt = g.winner === 'reform' ? 'The Loyalists hold the chamber.' : 'The Syndicate take the chamber.';
  return `<section class="round" aria-label="The table"><div class="round-felt">${art('table')}<p>${felt}</p></div>${seatEls}</section>`;
}

// ---- Phones mode privacy: a secret (role, hand, docket) is drawn only while it is open. Closed, every player sees the
// same blurred card back, so a glance at someone's phone shows nothing. Press and hold to look; a quick tap peeks for a few seconds.
const isOpen = (k) => !!S.ui.open[k];
const holdChip = '<span class="hold-chip">Hold to reveal</span>';
const hiddenCards = (n) => Array.from({ length: n }, () => `<span class="dc">${cardArt('back')}</span>`).join('');
// Policy cards the player may choose from: real cards while open, blurred backs while closed.
const secretTiles = (k, items, build) => isOpen(k)
  ? `<div class="tiles">${items.map(build).join('')}</div><button type="button" class="f-btn f-btn--secondary hold" data-a="reveal" data-k="${k}">Hide</button>`
  : `<button type="button" class="tiles hold is-hidden" data-a="reveal" data-k="${k}" aria-label="Reveal your cards. Press and hold, or tap to peek.">${hiddenCards(items.length)}${holdChip}</button><p class="muted center">Hold to look. A quick tap shows them for ${TAP_REVEAL_MS / 1000} seconds.</p>`;
const holdState = { key: null, t0: 0 }; const hideT = {};
function setOpen(k, on) {
  if (isOpen(k) === on) return;
  S.ui.open[k] = on; clearTimeout(hideT[k]); render();
}
function closeAll() { for (const k of Object.keys(S.ui.open)) { clearTimeout(hideT[k]); S.ui.open[k] = false; } if (S.view) render(); }
function holdEnd(cancelled) {
  const k = holdState.key; if (!k) return;
  holdState.key = null; S.ui.noClickUntil = Date.now() + 450;
  const ms = cancelled ? 0 : revealAfterRelease(performance.now() - holdState.t0);
  if (ms === 0) setOpen(k, false); else hideT[k] = setTimeout(() => setOpen(k, false), ms);
}
addEventListener('pointerup', () => holdEnd(false)); addEventListener('pointercancel', () => holdEnd(true));
document.addEventListener('visibilitychange', () => { if (document.hidden) closeAll(); });
addEventListener('pagehide', () => { for (const k of Object.keys(S.ui.open)) S.ui.open[k] = false; });
document.addEventListener('contextmenu', (e) => { if (e.target.closest?.('.hold')) e.preventDefault(); });

// Designed policy card (app mode). `extra` 'flip' gives the short 3D turn-over (off for reduced motion / the fx-off switch); only given to cards that are public, never to a secret hand.
const tile = (p, extra = '') => `<span class="dc ${extra}">${cardArt(POLICY_CARD[p])}</span>`;
const mini = (kind, extra = '') => `<span class="mini ${extra}">${cardArt(kind)}</span>`;
const placards = (sp, ch) => `<div class="placards"><figure>${mini('speaker')}<figcaption>${sp}</figcaption></figure><figure>${mini('chancellor')}<figcaption>${ch}</figcaption></figure></div>`;
// The big button at the bottom of a phone that has to choose for the table: greyed while a choice is missing (the label
// names it), and for the Host a skip chip that takes the neutral way on. All of it comes from host-nav.js.
const pickUi = () => ({ nominee: S.ui.nominee, target: S.ui.target, tally: S.ui.tally, card: S.ui.card, policy: S.ui.policy, answer: S.ui.answer, veto: S.ui.veto });
const clearPicks = () => { for (const k of ['nominee', 'target', 'card', 'policy', 'answer', 'veto']) S.ui[k] = null; S.ui.tally = {}; };
function dock(v) {
  if (v.phase === 'reveal' || !v.game || !v.me) return '';
  const nav = hostNav(v, pickUi()); if (!nav) return '';
  const held = hostHeld();
  return `<div class="sticky-act dock"><button type="button" class="f-btn f-btn--primary" data-a="dockSend" ${nav.disabled ? 'aria-disabled="true"' : ''} ${held ? 'disabled' : ''}>${esc(nav.label)}</button>
    ${nav.skip ? `<button type="button" class="f-btn f-btn--secondary dock-skip" data-a="dockSkip" ${held ? 'disabled' : ''}>${esc(nav.skip.label)}</button>` : ''}</div>`;
}
// "Roles in this game": the same list on every phone, before anyone sees their own role. Static setup only, never who holds what.
function rolesPanel(v, withButton = true) {
  const info = rolesInGame(rolesSeats(v), v.house);
  return `<section class="stage roles-panel"><h1 class="phase-title" tabindex="-1">Roles in this game</h1><p class="say">${info.seats} players. Every phone shows this same list.</p>${rolesSheetBody(info, esc, art)}
    <p class="muted">This is what’s in the game, not who has what.</p></section>${withButton ? '<div class="sticky-act roles-dock"><button type="button" class="f-btn f-btn--primary gs-pri" data-a="rolesSeen">See my role</button></div>' : ''}`;
}
function stage(v) {
  const g = v.game; const me = v.me; const host = me.host;
  const say = (t) => `<p class="say">${t}</p>`;
  const S2 = esc(nameOf(v, g.speaker)); const C2 = esc(nameOf(v, g.nominee));
  const unrestWarn = g.tracker === TRACKER_MAX - 1 ? `<p class="note is-out">${ui('warning')} Two failed governments in a row. If this one fails too, the top policy is enacted.</p>` : '';
  if (v.phase === 'reveal') {
    if (g.appRoles && me.role && !S.ui.rolesSeen[v.gameNo || 1]) return rolesPanel(v);
    if (!g.appRoles || !me.role) return `<section class="stage"><h1 class="phase-title">Secret roles</h1>${say(g.appRoles ? 'The players are reading their roles.' : 'Everyone checks their own role. The host reads the eyes-closed script from the Host tab.')}</section>${rolesPanel(v, false)}
      ${host ? '<div class="sticky-act"><button class="f-btn f-btn--primary" data-a="skipReveal">Start game</button></div>' : ''}`;
    const ready = g.ready.includes(me.id);
    return `<section class="stage reveal-stage"><h1 class="phase-title">Your secret role</h1>
      ${say('Shield your screen. Hold the card to look, then let go to hide it again.')}
      ${cardView(v)}
      ${ready ? '<p class="muted center">Waiting for the others…</p>' : ''}
      ${host && ready ? '<button class="f-btn f-btn--secondary" data-a="skipReveal">Start game</button>' : ''}</section>
      ${ready ? '' : '<div class="sticky-act"><button class="f-btn f-btn--primary" data-a="ready">I’m ready</button></div>'}`;
  }
  if (v.phase === 'nominate') {
    const mine = g.speaker === me.id; const forS = !mine && host && isPhys(v, g.speaker);
    if (!mine && !forS) return `<section class="stage"><h1 class="phase-title">${S2} is nominating</h1>${say('Make your case out loud. Term-limited players are marked at the table.')}${unrestWarn}</section>`;
    return `<section class="stage"><h1 class="phase-title">${forS ? `Enter ${S2}’s nominee` : 'You hold the gavel'}</h1>
      ${say(forS ? `Tap the player ${S2} nominates as Steward.` : 'Tap a player at the table to nominate them as Steward. Term-limited players can’t be chosen.')}${unrestWarn}
      ${g.decree >= PRETENDER_DANGER ? `<p class="note is-out">${art('mask')} Three Decrees are down. If the Boss is elected Steward, the Syndicate win.</p>` : ''}</section>`;
  }
  if (v.phase === 'vote') {
    const head = `<h1 class="phase-title">Elect this government?</h1>${say(`Speaker <b>${S2}</b>, Steward <b>${C2}</b>.`)}${placards(S2, C2)}${unrestWarn}`;
    const nVoters = g.alive.length + g.exiled.length;
    if (v.mode.votes === 'physical') {
      if (!host) return `<section class="stage">${head}<p class="note">${ui('hand')} Vote at the table. On three, everyone shows Aye or Nay.</p></section>`;
      return `<section class="stage">${head}<p class="note">${ui('hand')} <span>Tap everyone who voted <b>Aye</b> on the round table, then tap <b>Record</b>.</span></p></section>`;
    }
    if (me.watch || me.out && !g.exiled.includes(me.id)) return `<section class="stage">${head}</section>`;
    const voted = 'vote' in me;
    return `<section class="stage">${head}
      ${voted ? `<p class="note">${ui('check')} You voted ${me.vote ? 'Aye' : 'Nay'}. Votes are shown when everyone is in.</p>`
    : `<div class="choice-pair"><button class="choice ballot yes" data-a="vote" data-v="1" aria-label="Vote Aye">${cardArt('aye')}</button><button class="choice ballot no" data-a="vote" data-v="0" aria-label="Vote Nay">${cardArt('nay')}</button></div>`}</section>`;
  }
  if (v.phase === 'check') {
    const c = g.check;
    const q = c.kind === 'chancellor' ? `Three Decrees are down. ${esc(nameOf(v, c.id))}, are you the Boss? Answer out loud, and tell the truth: yes or no.` : `${esc(nameOf(v, c.id))} is ${v.house.exile ? 'exiled' : 'executed'}. Were they the Boss? Say only yes or no.`;
    return `<section class="stage"><h1 class="phase-title">The question</h1>${say(q)}
      ${host ? `<div class="choice-pair"><button class="choice no ${S.ui.answer === true ? 'is-picked' : ''}" data-a="pickAnswer" data-v="1" aria-pressed="${S.ui.answer === true}">It was the Boss</button><button class="choice yes ${S.ui.answer === false ? 'is-picked' : ''}" data-a="pickAnswer" data-v="0" aria-pressed="${S.ui.answer === false}">Not the Boss</button></div>` : ''}</section>`;
  }
  if (v.phase === 'legislate') {
    if (!g.cardsApp) {
      const head = `<h1 class="phase-title">The session</h1>${say(v.rulesVersion >= 3 ? `${S2} draws the top three policies, looks at only two, discards one of those face down and passes the other to ${C2} with the third, still unseen. ${C2} enacts one. No talking.` : `${S2} draws the top three policies, discards one face down and passes two to ${C2}, who enacts one. No talking.`)}`;
      if (!host) return `<section class="stage">${head}</section>`;
      return `<section class="stage">${head}<p class="note">Which policy did ${C2} turn face up?</p>
        <div class="choice-pair"><button class="choice ballot reform ${S.ui.policy === 'R' ? 'is-picked' : ''}" data-a="pickPolicy" data-v="R" aria-pressed="${S.ui.policy === 'R'}" aria-label="Reform">${cardArt('reform')}</button><button class="choice ballot decree ${S.ui.policy === 'D' ? 'is-picked' : ''}" data-a="pickPolicy" data-v="D" aria-pressed="${S.ui.policy === 'D'}" aria-label="Decree">${cardArt('decree')}</button></div>
        ${g.vetoOn ? '<button class="f-btn f-btn--secondary" data-a="hostVeto">Veto</button>' : ''}</section>`;
    }
    const hand = me.hand || [];
    if (g.leg === 'speaker' && g.speaker === me.id) return `<section class="stage"><h1 class="phase-title">Discard one</h1>${say(v.rulesVersion >= 3 ? `Tap the policy to <b>discard</b>. The other goes to ${C2}, with a third you never see.` : `Tap the policy to <b>discard</b>. The other two go to ${C2}. Nobody else sees these.`)}
      ${secretTiles('hand', hand, (p, i) => `<button type="button" class="tile-pick ${S.ui.card === i ? 'is-picked' : ''}" data-a="pickCard" data-v="${i}" aria-pressed="${S.ui.card === i}" aria-label="Discard this ${p === 'R' ? 'Reform' : 'Decree'}">${tile(p)}</button>`)}</section>`;
    if (g.leg === 'chancellor' && g.nominee === me.id) return `<section class="stage"><h1 class="phase-title">Enact one</h1>${say(v.rulesVersion >= 3 ? `The first came from ${S2}. The second was sealed: ${S2} never saw it. Tap one to <b>enact</b>.` : 'Tap the policy to <b>enact</b>. The other is discarded face down.')}
      ${secretTiles('hand', hand, (p, i) => `<button type="button" class="tile-pick ${S.ui.card === i ? 'is-picked' : ''}" data-a="pickCard" data-v="${i}" aria-pressed="${S.ui.card === i}" aria-label="Enact this ${p === 'R' ? 'Reform' : 'Decree'}">${tile(p)}</button>`)}
      ${g.vetoOn && !g.vetoRefused ? '<button class="f-btn f-btn--secondary" data-a="veto">Propose veto</button>' : g.vetoRefused ? '<p class="muted">The Speaker refused the veto. You must enact one.</p>' : ''}</section>`;
    if (g.leg === 'veto' && g.speaker === me.id) return `<section class="stage"><h1 class="phase-title">Veto?</h1>${say(`${C2} wants to veto both policies. If you agree, both are discarded and Unrest moves one step.`)}
      <div class="choice-pair"><button class="choice yes ${S.ui.veto === true ? 'is-picked' : ''}" data-a="pickVeto" data-v="1" aria-pressed="${S.ui.veto === true}">${art('aye')}Agree</button><button class="choice no ${S.ui.veto === false ? 'is-picked' : ''}" data-a="pickVeto" data-v="0" aria-pressed="${S.ui.veto === false}">${art('nay')}Refuse</button></div></section>`;
    return `<section class="stage"><h1 class="phase-title">In session</h1>${say(g.leg === 'speaker' ? `${S2} is choosing a policy to discard.` : g.leg === 'veto' ? `${C2} proposed a veto. ${S2} decides.` : `${C2} is choosing a policy to enact.`)}</section>`;
  }
  if (v.phase === 'chaos') return `<section class="stage"><h1 class="phase-title">Unrest</h1>${say('Three failed governments. Turn over the top policy of the draw pile and place it on the board. It gives no power.')}
    ${host ? `<div class="choice-pair"><button class="choice ballot reform ${S.ui.policy === 'R' ? 'is-picked' : ''}" data-a="pickPolicy" data-v="R" aria-pressed="${S.ui.policy === 'R'}" aria-label="Reform">${cardArt('reform')}</button><button class="choice ballot decree ${S.ui.policy === 'D' ? 'is-picked' : ''}" data-a="pickPolicy" data-v="D" aria-pressed="${S.ui.policy === 'D'}" aria-label="Decree">${cardArt('decree')}</button></div>` : ''}</section>`;
  if (v.phase === 'power') {
    const pw = g.power; const [t, d] = POWER_TEXT[pw];
    const mine = g.speaker === me.id; const forS = !mine && host && isPhys(v, g.speaker);
    if (pw === 'peek') {
      if (mine && me.docket) return `<section class="stage"><h1 class="phase-title">${art('eye')} The docket</h1>${say('The top three policies, in order. Only you see this. Tell the table whatever you like.')}${secretTiles('docket', me.docket, (p) => tile(p))}</section>`;
      if (mine || forS) return `<section class="stage"><h1 class="phase-title">${art('eye')} The docket</h1>${say(`${mine ? 'Look' : `${S2}, look`} at the top three policies of the draw pile without changing their order, then put them back.`)}</section>`;
      return `<section class="stage"><h1 class="phase-title">${art('eye')} The docket</h1>${say(`${S2} looks at the top three policies.`)}</section>`;
    }
    if (mine || forS) return `<section class="stage"><h1 class="phase-title">${art(POWER_ART[pw])} ${esc(t)}</h1>${say(`${esc(d)} Tap a player at the table.${pw === 'investigate' && !g.appRoles ? ' They hand you their party card face down.' : ''}`)}</section>`;
    return `<section class="stage"><h1 class="phase-title">${art(POWER_ART[pw])} ${esc(t)}</h1>${say(`${S2}: ${esc(d)}`)}</section>`;
  }
  if (v.phase === 'over') return overSide(v);
  return '';
}

// The end: the winner leads (it heads the board pane), who was who and Play again sit beside it.
function overHero(v) {
  const g = v.game; const me = v.me; const side = g.winner;
  const pre = g.roles ? Object.keys(g.roles).find((id) => g.roles[id].id === 'pretender') : null;
  const why = { reforms: 'Five Reforms passed.', decrees: 'Six Decrees passed.', pretender: `The Boss${pre ? `, ${esc(nameOf(v, pre))},` : ''} was elected Steward after three Decrees.`, executed: `The Boss${pre ? `, ${esc(nameOf(v, pre))},` : ''} was removed.` }[g.reason];
  const won = me?.role ? (me.role.side === side ? '<p><b>You won.</b></p>' : '<p><b>You lost.</b></p>') : '';
  return `<section class="winner a-${side}">${art(side === 'reform' ? 'torch' : g.reason === 'pretender' ? 'mask' : 'chain')}<h1 tabindex="-1">${side === 'reform' ? 'The Loyalists win' : 'The Syndicate win'}</h1>
      <p class="say">${why}</p>${won}</section>`;
}
function overSide(v) {
  const g = v.game; const me = v.me;
  const roles = g.roles ? v.players.filter((p) => g.roles[p.id]).map((p) => { const r = g.roles[p.id]; return `<li class="a-${r.side}">${art(ROLE_ART[r.id])}<span><b>${esc(p.name)}</b><small>${esc(r.name)}</small></span></li>`; }).join('') : '';
  return `${roles ? `<section class="stage"><h2 class="block-title">Who was who</h2><ul class="roles-list">${roles}</ul></section>` : '<section class="stage"><p class="say">Everyone, reveal your roles.</p></section>'}
    ${me?.host ? '<div class="sticky-act dock"><button class="f-btn f-btn--primary" data-a="restart">Play again</button><button class="f-btn f-btn--secondary" data-a="again">Change setup first</button></div>' : v.kind === 'screen' ? '' : '<p class="muted center">Waiting for the host to start another game.</p>'}`;
}

function lastReveals(v) {
  const g = v.game; const out = [];
  const lv = g.lastVote; const lp = g.lastPolicy;
  if (lp && ['nominate', 'power', 'over'].includes(v.phase) && !(lv && !lv.passed && g.history.length && g.history.at(-1) === lv && v.phase === 'nominate' && g.tracker)) {
    out.push(`<section class="reveal ${lp.policy === 'R' ? 'a-reform' : 'a-cabal'} ${S.ui.fresh.policy ? 'is-new' : ''}"><h2 class="reveal-h ${lp.policy === 'R' ? 'ok' : 'bad'}">${lp.policy === 'R' ? 'A Reform' : 'A Decree'} is enacted</h2>
      <div class="flips">${tile(lp.policy, S.ui.fresh.policy ? 'flip' : '')}</div><p class="muted center">${lp.byGov ? `By ${esc(nameOf(v, lp.speaker))} and ${esc(nameOf(v, lp.chancellor))}.` : 'Turned over by Unrest.'}</p></section>`);
  }
  if (lv && ['nominate', 'legislate', 'check', 'over', 'chaos'].includes(v.phase) && (v.phase !== 'nominate' || !lv.passed)) {
    const delay = v.house.revealDelay && S.ui.fresh.vote ? v.house.revealDelay : 0;
    if (delay) { S.ui.holdVote = Date.now() + delay * 1000; setTimeout(render, delay * 1000 + 30); }
    if (S.ui.holdVote && Date.now() < S.ui.holdVote) out.unshift(`<section class="reveal"><h2 class="reveal-h">The votes are in…</h2><p class="say center">Revealing in a moment.</p></section>`);
    else out.unshift(`<section class="reveal ${S.ui.fresh.vote || S.ui.holdVote ? 'is-new' : ''}"><h2 class="reveal-h ${lv.passed ? 'ok' : 'bad'}">Government ${lv.passed ? 'elected' : 'turned down'}, ${lv.yes} to ${lv.no}</h2>
      <p class="muted">Speaker ${esc(nameOf(v, lv.speaker))}, Steward ${esc(nameOf(v, lv.chancellor))}.</p>
      ${v.house.anonVotes ? '<p class="muted">Votes are anonymous. Only the count is shown.</p>' : `<div class="vote-cols"><div class="yes"><h4>Aye</h4><ul>${lv.ayes.map((id) => `<li>${esc(nameOf(v, id))}</li>`).join('') || '<li>No one</li>'}</ul></div>
      <div class="no"><h4>Nay</h4><ul>${lv.nays.map((id) => `<li>${esc(nameOf(v, id))}</li>`).join('') || '<li>No one</li>'}</ul></div></div>`}</section>`);
    if (S.ui.holdVote && Date.now() >= S.ui.holdVote) S.ui.holdVote = 0;
  }
  return out.join('');
}

function cardView(v) {
  const r = v.me.role; const open = isOpen('role');
  const sees = (v.me.sees || []).map((k) => `<li class="is-cabal">${mini(k.tag === 'pretender' ? 'bossRole' : 'syndicateRole')}<span><b>${esc(nameOf(v, k.id))}</b> ${k.tag === 'pretender' ? 'is the Boss' : 'is in the Syndicate'}</span></li>`).join('');
  const inq = (v.me.inquiries || []).map((k) => `<li class="${k.party === 'cabal' ? 'is-cabal' : 'is-reform'}">${mini(PARTY_CARD[k.party === 'cabal' ? 'cabal' : 'reform'])}<span>Inquiry: <b>${esc(nameOf(v, k.id))}</b> is ${k.party === 'cabal' ? 'Syndicate' : 'a Loyalist'}</span></li>`).join('');
  const peek = v.me.peeked ? `<li>${art('eye')}<span>You saw the docket: ${v.me.peeked.map((p) => (p === 'R' ? 'Reform' : 'Decree')).join(', ')}</span></li>` : '';
  const hint = { pretender: v.game.n <= 6 ? '' : 'You don’t know who the Syndicate are. They know you.', reformer: 'You know nothing. Watch the votes and the policies.' }[r.id] || '';
  // Closed: no role-specific markup at all (same neutral class, same back face), so the screen is identical for every player.
  const card = `<button type="button" class="rcard-tap hold ${open ? '' : 'is-hidden'}" data-a="reveal" data-k="role" aria-pressed="${open}" aria-label="${open ? 'Hide your role' : 'Reveal your role. Press and hold, or tap to peek.'}">
    <div class="rcard ${open ? `a-${r.side}` : 'a-hidden'}" data-face="${open ? 'front' : 'back'}"><div class="rcard-inner">
      <div class="rcard-face rcard-front dface">${cardArt(open ? ROLE_CARD[r.id] : 'back')}</div>
      <div class="rcard-face rcard-back dface">${cardArt('back')}</div></div></div>${open ? '' : holdChip}</button>`;
  return `<div class="hand">${card}${open ? `<p class="rcard-blurb center">${esc(r.blurb)}</p>` : ''}${open && (sees || hint || inq || peek) ? `<ul class="sees">${sees}${inq}${peek}</ul>${hint ? `<p class="muted">${hint}</p>` : ''}` : ''}${open ? '' : `<p class="muted center">Hold to look. A quick tap shows it for ${TAP_REVEAL_MS / 1000} seconds.</p>`}</div>`;
}

function myCardBlock(v) {
  if (v.phase === 'reveal' || v.phase === 'over' || !v.me?.role) return '';
  return `<section class="stage"><h2 class="block-title">Your role${v.me.out ? ' (you are out)' : ''}</h2>${cardView(v)}</section>`;
}

function chronicle(v) {
  const g = v.game;
  if (!g.history.length) return '';
  const items = [...g.history].reverse().map((h) => `<li class="${h.passed ? 'ok' : 'bad'}"><b>${esc(nameOf(v, h.speaker))}</b> and <b>${esc(nameOf(v, h.chancellor))}</b>: ${h.passed ? 'elected' : 'turned down'}, ${h.yes} to ${h.no}${h.nays.length ? ` (Nay: ${names(v, h.nays)})` : ''}.</li>`).join('');
  return `<h3 class="sub">Governments</h3><ul class="history">${items}</ul>`;
}

// ---------------------------------------------------------------- host script (read aloud)
function openingScript(n, physRoles) {
  const L = [];
  if (physRoles) L.push('Everyone, look at your role and keep it hidden.');
  L.push('Everyone, close your eyes and put your fist on the table.');
  if (n <= 6) L.push('Syndicate and the Boss, open your eyes and look around. These are your allies.', 'Boss, raise your thumb so the Syndicate know you.', '(Pause.) Everyone, close your eyes. Thumbs down.');
  else L.push('Syndicate, open your eyes. Do not open them, Boss.', 'Boss, keep your eyes closed and raise your thumb, so the Syndicate know who you are.', '(Pause.) Syndicate, close your eyes. Boss, thumb down.');
  L.push('Everyone, open your eyes.');
  return L;
}
function phaseScript(v) {
  const g = v.game; if (!g) return [];
  const sp = nameOf(v, g.speaker); const ch = nameOf(v, g.nominee);
  switch (v.phase) {
    case 'reveal': return openingScript(g.n, !g.appRoles);
    case 'nominate': return [`${sp}, you are the Speaker${g.special ? ' by snap election' : ''}.`, `${sp}, nominate a Steward.`, ...(g.tracker === 2 ? ['Two governments have failed. If this one fails, the top policy is enacted.'] : []), ...(g.decree >= 3 ? ['Remember: if the Boss becomes Steward now, the Syndicate win.'] : [])];
    case 'vote': return [`Speaker ${sp}, Steward ${ch}.`, v.mode.votes === 'physical' ? 'Everyone, decide. On three, show your vote. One, two, three.' : 'Vote Aye or Nay on your phones. The votes appear together.'];
    case 'check': return g.check.kind === 'chancellor' ? [`${ch}, are you the Boss?`] : [`${nameOf(v, g.check.id)}, were you the Boss? Say only yes or no.`];
    case 'legislate': return g.cardsApp ? [`${sp}, discard one policy. ${ch}, enact one of the two you receive.`, 'No talking during the session.'] : [...(v.rulesVersion >= 3 ? [`${sp}, draw three policies and look at only two.`, `Discard one of those face down, and pass the other to ${ch} with the third.`] : [`${sp}, draw three policies, discard one face down, and pass two to ${ch}.`]), `${ch}, discard one face down and enact the other face up.`, 'No talking during the session.'];
    case 'chaos': return ['Unrest. Turn over the top policy and place it on the board. Its power is ignored.'];
    case 'power': return [`${sp}, you have a power: ${POWER_TEXT[g.power][0]}.`, POWER_TEXT[g.power][1]];
    case 'over': return ['The game is over. Everyone, reveal your roles.'];
    default: return [];
  }
}
const scriptHtml = (lines) => `<ol class="narration">${lines.map((l) => `<li>${esc(l)}</li>`).join('')}</ol>`;

function hostControls(v) {
  const g = v.game; if (!g || v.phase === 'over') return '';
  const seats = v.players.filter((p) => g.order.includes(p.id));
  let idle = [];
  if (v.phase === 'reveal') idle = seats.filter((p) => !g.ready.includes(p.id) && !p.phoneless);
  if (v.phase === 'vote' && v.mode.votes === 'app') idle = seats.filter((p) => (g.alive.includes(p.id) || g.exiled.includes(p.id)) && !g.voted.includes(p.id));
  const skipText = { reveal: 'Mark ready', vote: 'Skip vote' }[v.phase];
  const who = v.phase === 'legislate' ? (g.leg === 'chancellor' ? g.nominee : g.speaker) : g.speaker;
  const phaseSkip = { nominate: 'Pass the gavel', legislate: g.cardsApp ? (g.leg === 'veto' ? 'Refuse the veto' : g.leg === 'speaker' ? 'Discard at random' : 'Enact at random') : '', power: 'Skip the power' }[v.phase];
  return `<h3 class="sub">This phase</h3>
    ${idle.length ? `<ul class="dash-list">${idle.map((p) => `<li><span class="who">${esc(p.name)} <small class="muted">waiting</small></span><span class="f-btn-row"><button class="f-btn f-btn--secondary" data-a="nudge" data-id="${p.id}">Nudge</button><button class="f-btn f-btn--secondary" data-a="skip" data-id="${p.id}">${skipText}</button></span></li>`).join('')}</ul>` : ''}
    <div class="f-btn-row">${v.phase === 'reveal' ? '<button class="f-btn f-btn--secondary" data-a="skipReveal">Skip to nomination</button>' : ''}
    ${['nominate', 'legislate', 'power'].includes(v.phase) && phaseSkip ? `<button class="f-btn f-btn--secondary" data-a="nudge" data-id="${who}">Nudge ${esc(nameOf(v, who))}</button><button class="f-btn f-btn--secondary" data-a="skip">${phaseSkip}</button>` : ''}</div>
    <p class="muted">Every skip goes in the log, and every phone is told when you undo. Undo can’t go back past a secret look (a hand, the docket or an Inquiry). A random discard or enact is drawn by the server, so no one sees the policies, not even you.</p>
    ${v.moderator ? `<h3 class="sub">The deal (only you see this)</h3><ul class="roles-list">${seats.map((p) => { const r = v.moderator.roles[p.id]; return r ? `<li class="a-${r.side}">${art(ROLE_ART[r.id])}<span><b>${esc(p.name)}</b><small>${esc(r.name)}</small></span></li>` : ''; }).join('')}</ul>` : ''}`;
}

function hostPane(v) {
  const g = v.game;
  const script = g ? `${scriptHtml(phaseScript(v))}<details class="faq-q"><summary>Opening script (eyes closed)</summary>${scriptHtml(openingScript(g.n, !g.appRoles))}</details>`
    : `<p class="muted">Once you start, the lines to read aloud for each phase appear here.</p>`;
  const animOn = v.anim !== false;
  const animToggle = `<label class="toggle ${animOn ? 'is-on' : ''}"><input type="checkbox" data-a="anim" ${animOn ? 'checked' : ''}><span><b>Animations</b><span class="muted">Pop-out effects on every phone and the table screen. Anyone whose device asks for reduced motion never sees them.</span></span></label>`;
  return T.hostPane(v, hostControls(v) + animToggle, script);
}

// ---------------------------------------------------------------- shared table screen (TV / laptop)
function tableScreen(v) {
  const g = v.game;
  const head = playBar(`<span class="play-title">The Gilded Chamber</span> <span class="code">${esc(v.code)}</span>`, `${T.timerChip(v)}<span class="phase-badge">${ui(PHASE[v.phase]?.[1] || 'game')}${PHASE[v.phase]?.[0] || ''}</span>`);
  if (!g) return `${head}<main id="main" class="wrap screen-lobby"><h1 class="phase-title">Join at ${esc(location.host)}</h1><p class="room-code">${esc(v.code)}</p><div class="qr-tap is-static">${qrSvg(`${location.origin}/#/play/${v.code}`, `QR code to join room ${v.code}`)}</div><p class="say">${v.players.filter((p) => !p.watch).map((p) => esc(p.name)).join(', ') || 'No one has joined yet.'}</p></main>`;
  const lines = phaseScript(v).slice(0, 2);
  return `${head}<div class="layout is-screen"><main id="main" class="col col-main wrap game">${board(v)}${roundTable({ ...v, me: null })}${v.phase === 'over' ? overHero(v) + overSide(v) : `<section class="stage"><p class="say">${esc(lines.join(' '))}</p><div class="f-btn-row"><button type="button" class="f-btn f-btn--secondary" data-a="roles">Roles in this game</button></div></section>`}${lastReveals(v)}</main>
    <aside class="col col-log">${T.logPane(v, chronicle(v))}</aside><aside class="col col-side">${T.chatPane(v, true)}</aside></div>`;
}

// The full-screen QR lives outside #app so a live update (someone joins) can't tear it down and exit fullscreen.
function showQr(link, code) {
  let el = document.getElementById('qrfs');
  if (!el) {
    el = Object.assign(document.createElement('div'), { id: 'qrfs', role: 'dialog', tabIndex: 0 });
    el.setAttribute('aria-label', 'Join QR code. Tap to close.');
    el.addEventListener('click', () => { toggleFullscreen(el); el.classList.remove('is-full'); if (document.fullscreenElement !== el) el.hidden = true; });
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) el.hidden = true; });
    document.body.append(el);
  }
  el.innerHTML = `${qrSvg(link, `QR code to join room ${code}`)}<p class="qr-code">${esc(code)}</p><p class="qr-hint">Tap to close</p>`;
  el.hidden = false; el.classList.remove('is-full'); toggleFullscreen(el);
}

// ---------------------------------------------------------------- transport
function wsTransport(code, asScreen) {
  let ws; let closed = false; let tries = 0; let timer; let longTimer;
  const creds = () => { try { return JSON.parse(store.get(`${KEY}.player.${code}`) || 'null'); } catch { return null; } };
  const open = () => {
    // Each socket's handlers check s === ws, so a socket abandoned by a wake-up reconnect can't schedule another one.
    const s = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${code}`);
    ws.onopen = () => { if (s !== ws) return s.close(); tries = 0; S.conn = true; S.connLong = false; clearTimeout(longTimer); longTimer = null; const c = creds();
      if (asScreen) ws.send(JSON.stringify({ type: 'hello', screen: true }));
      else if (c) ws.send(JSON.stringify({ type: 'hello', ...c }));
      else if (S.pendingJoin) { ws.send(JSON.stringify({ type: 'hello', join: S.pendingJoin, hostKey: store.get(`${KEY}.host.${code}`) || undefined })); S.pendingJoin = null; S.joining = true; }
      render(); };
    ws.onmessage = (ev) => {
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (m.type === 'view') onView(m.view);
      else if (m.type === 'gameover') fx.gameOver(m);
      else if (m.type === 'error') { if (S.view) toast(m.error); else { S.joining = false; S.entryErr = m.error; S.ui.draft.joinCode = code; render(); } }
      else if (m.type === 'stepped') toast(m.host ? `${m.dir === 'undo' ? 'Undone' : 'Redone'}: ${m.label}` : m.dir === 'undo' ? 'The host went back a step.' : 'The host redid a step.');
      else if (m.type === 'joined') { S.joining = false; S.entryErr = ''; store.set(`${KEY}.player.${code}`, JSON.stringify({ playerId: m.playerId, token: m.token })); }
      else if (m.type === 'closed') { closed = true; store.del(`${KEY}.player.${code}`); store.del(`${KEY}.host.${code}`); S.ended = true; S.view = null; render(); }
      else if (m.type === 'fatal') { if (m.clear) { store.del(`${KEY}.player.${code}`); S.view = null; toast(m.error); render(); } else { closed = true; S.fatal = /expired/i.test(m.error) ? FATAL.gone : FATAL.closed; render(); } }
    };
    ws.onclose = () => { if (closed || s !== ws) return; S.conn = false; if (!longTimer) longTimer = setTimeout(() => { if (!S.conn && !closed) { S.connLong = true; render(); } }, 20000); render(); timer = setTimeout(open, Math.min(8000, 400 * 2 ** tries++)); };
  };
  open();
  // Phone back (screen on, app switched back, signal back): reconnect now instead of waiting up to 8 s for the timer.
  const stopWake = wakeReconnect({ getSocket: () => ws, isStopped: () => closed, reconnect: () => { clearTimeout(timer); tries = 0; open(); } });
  return {
    send: (a) => { if (ws?.readyState === 1) ws.send(JSON.stringify(a)); else toast('Not connected to the room yet. Wait a moment and try again.'); },
    close: () => { closed = true; stopWake(); clearTimeout(timer); clearTimeout(longTimer); ws?.close(); },
  };
}

// A restarted game (same code, new gameNo): drop everything tied to the old one. The stored player token still works.
function newGameReset() {
  closeSheets(); S.ui.setup = null; fx.reset(); S.ui.overShown = null;
  Object.assign(S.ui, { open: {}, flip: false, fresh: {}, tab: 'game', side: 'chat', tally: {}, enactIdx: null, draft: { ...S.ui.draft, chat: '' } });
}

function showRoles() {
  const v = S.view; if (!v) return;
  const info = rolesInGame(rolesSeats(v), v.house);
  openSheet({ title: 'Roles in this game', cls: 'roles-sheet',
    bodyHtml: `<p class="muted">${v.game ? 'The roles dealt this game' : 'The roles planned for this table'}, ${info.seats} players. Who holds which is secret.</p>${rolesSheetBody(info, esc, art)}`,
    buttons: [{ label: 'Close', cls: 'ghost' }] });
}
function restartAsk() {
  openSheet({ title: 'Restart the game?', cls: 'restart-sheet',
    bodyHtml: '<p>Everyone stays seated and gets a fresh deal with the same setup, straight to the secret cards. The chat, log, board and policies so far are cleared.</p>',
    buttons: [{ label: 'Keep playing', cls: 'ghost' }, { label: 'Change setup first', cls: 'ghost', onClick: () => send({ type: 'again' }) }, { label: 'Restart game', onClick: () => hostSend({ type: 'restart' }) }] });
}

function onView(v) {
  hostHeldUntil = 0; // a new view is the answer to the last Host tap: the dock is live again
  const p = S.view;
  if (p && v.code === p.code && (p.gameNo || 1) !== (v.gameNo || 1)) newGameReset();
  if (p?.game && v.game) {
    if (v.game.reform + v.game.decree > p.game.reform + p.game.decree) S.ui.fresh.policy = true;
    if (v.game.history.length > p.game.history.length) S.ui.fresh.vote = true;
  }
  if (v.phase !== p?.phase) { S.ui.open = {}; S.ui.enactIdx = null; clearPicks(); }
  else if (v.game && p?.game && [v.game.speaker, v.game.leg, v.game.power, v.game.nominee].join() !== [p.game.speaker, p.game.leg, p.game.power, p.game.nominee].join()) clearPicks();
  else if (JSON.stringify(p?.me?.hand) !== JSON.stringify(v.me?.hand) || JSON.stringify(p?.me?.docket) !== JSON.stringify(v.me?.docket)) { S.ui.open.hand = false; S.ui.open.docket = false; S.ui.enactIdx = null; }
  if (p?.phase !== v.phase && v.anim !== false && ['vote', 'legislate', 'power', 'over'].includes(v.phase)) haptic(30);
  T.onView(p, v);
  setup.onView(v);
  fx.onView(p, v);
  S.view = v; render();
}

// ---- Host menu: the kit's standard sheet (Game home, Settings, Play again, How to play, End game), in the play bar for the Host ----
const HOST_MENU = {
  items: ['home', 'settings', 'newRound', 'help', 'end'], room: true,
  labels: { newRound: 'Play again', settings: 'Host tools and roles' },
  hints: { settings: 'Pause, undo, roles and players', newRound: 'Same players, new deal', home: 'Leave the table; the room stays open' },
  confirm: { end: { title: 'End the game for everyone?', body: 'Closes the room. Everyone playing is taken out of the game. This can’t be undone.', ok: 'End game', cancel: 'Resume' } },
};
function mountHostMenu() {
  const mount = $app.querySelector('.menu-mount');
  if (!mount || !S.view?.me?.host) return;
  mountMenu({
    mount, config: HOST_MENU,
    ctx: () => ({ host: true, inProgress: !['lobby', 'over'].includes(S.view?.phase), roundOver: S.view?.phase === 'over' }),
    on: {
      home: () => { location.hash = '#/'; },
      settings: () => { S.ui.tab = 'host'; render(); window.scrollTo(0, 0); },
      newRound: () => restartAsk(),
      help: () => { location.hash = '#/rules'; },
      end: () => send({ type: 'close' }),
    },
  });
}

// ---------------------------------------------------------------- routing
async function route() {
  leaveField();
  fx.reset();
  S.entryErr = ''; S.busy = false; S.joining = false;
  S.transport?.close(); S.transport = null; S.view = null; S.ui.toolsOpen = false; S.fatal = null; S.ended = false; S.pruned = false; S.conn = true; S.connLong = false; S.ui.open = {};
  const [kind, arg] = location.hash.replace(/^#\/?/, '').split('/');
  if ((kind === 'play' || kind === 'join' || kind === 'screen') && /^[A-Za-z]{6}$/.test(arg || '')) {
    S.mode = kind === 'screen' ? 'screen' : 'play'; S.code = arg.toUpperCase();
    const ex = await fetch(`/api/room/${S.code}`).then((r) => (r.ok ? r.json() : null)).then((j) => j?.exists === true).catch(() => false);
    if (!ex) { store.del(`${KEY}.player.${S.code}`); S.fatal = FATAL.noRoom(S.code); sessionStorage.removeItem(`${KEY}.pendingJoin`); }
    else {
      S.pendingJoin = sessionStorage.getItem(`${KEY}.pendingJoin`);
      sessionStorage.removeItem(`${KEY}.pendingJoin`);
      S.transport = wsTransport(S.code, S.mode === 'screen');
    }
  } else if (kind === 'host') S.mode = 'hostStep';
  else if (kind === 'join') S.mode = 'joinStep';
  else if (kind === 'rules') S.mode = 'rules';
  else if (kind === 'faq') S.mode = 'faq';
  else S.mode = 'home';
  render();
  if (S.mode === 'faq' || S.mode === 'rules') window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);
// The logo goes to the home screen (the hash route); it and the Game Night link ask first while a table is open. Rooms and
// one-phone games are kept (home lists them to resume).
guardLeave({
  inProgress: () => ['host', 'play', 'screen', 'local'].includes(S.mode) && !S.fatal,
  goHome: () => { if (location.hash && location.hash !== '#/') location.hash = '#/'; else S.render?.(); },
});
const rawSend = (msg) => S.transport?.send(msg);

// ---------------------------------------------------------------- events
wireFaqSearch($app);
setup.wire($app);
$app.addEventListener('input', (e) => { const k = e.target.dataset.i; if (k) S.ui.draft[k] = e.target.value; });
$app.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  const k = e.target.dataset.i;
  if (k === 'chat') { e.preventDefault(); T.handle('chat'); } else if (k === 'seatName') act('addSeat');
});
$app.addEventListener('submit', (e) => e.preventDefault());
$app.addEventListener('change', (e) => {
  const el = e.target; const k = el.dataset.k;
  if (el.dataset.a === 'set') send({ type: 'settings', settings: { [k]: el.checked } });
  else if (el.dataset.a === 'houseSet') send({ type: 'house', house: { [k]: el.checked } });
  else if (el.dataset.a === 'houseSel') { send({ type: 'house', house: { [k]: el.value } }); el.blur(); }
  else if (el.dataset.a === 'modeSet') send({ type: 'mode', mode: { play: el.value } });
  else if (el.dataset.a === 'anim') send({ type: 'anim', on: el.checked });
});
$app.addEventListener('pointerdown', (e) => {
  const el = e.target.closest('[data-a="reveal"]'); if (!el || e.button > 0) return;
  const k = el.dataset.k; clearTimeout(hideT[k]);
  if (isOpen(k)) { setOpen(k, false); return; } // a press on an open secret hides it
  holdState.key = k; holdState.t0 = performance.now(); setOpen(k, true);
});
$app.addEventListener('scroll', (e) => {
  const t = e.target; if (!t.classList?.contains('car-track')) return;
  const slide = t.firstElementChild; if (!slide) return;
  const i = Math.round(t.scrollLeft / (slide.getBoundingClientRect().width + (parseFloat(getComputedStyle(t).columnGap) || 0)));
  t.parentElement.querySelectorAll('.car-dot').forEach((d, n) => d.classList.toggle('on', n === i));
}, { capture: true, passive: true });
$app.addEventListener('click', (e) => {
  const el = e.target.closest('[data-a]');
  if (el?.dataset.a === 'reveal') { // pointer presses are handled above; a click with no pointer is the keyboard
    if (e.detail === 0) { const k = el.dataset.k; clearTimeout(hideT[k]); const on = !isOpen(k); setOpen(k, on); if (on) hideT[k] = setTimeout(() => setOpen(k, false), TAP_REVEAL_MS * 2); }
    return;
  }
  if (S.ui.noClickUntil > Date.now() && el?.classList.contains('tile-pick')) return; // the finger that lifted off a hold is not a choice
  if (!el || ['set', 'houseSet', 'houseSel', 'modeSet', 'anim'].includes(el.dataset.a)) return;
  if (el.getAttribute('aria-disabled') === 'true') return;
  if (S.view && setup.handle(el.dataset.a, el, S.view)) return;
  if (T.handle(el.dataset.a, el)) return;
  act(el.dataset.a, el);
});

async function act(a, el) {
  const d = el?.dataset || {};
  switch (a) {
    case 'goHost': location.hash = '#/host'; return;
    case 'goJoinStep': location.hash = '#/join'; return;
    case 'forgetRoom': store.del(`${KEY}.player.${d.v}`); store.del(`${KEY}.host.${d.v}`); el.closest('.resume-row')?.remove(); return;
    case 'addSeat': { const n = (S.ui.draft.seatName || '').trim(); if (!n) { toast('Type a name for the seat.'); return; } send({ type: 'addSeat', name: n }); S.ui.draft.seatName = ''; document.activeElement?.blur?.(); return; }
    case 'copy': try { await navigator.clipboard.writeText(d.link); toast('Invite link copied.'); } catch { toast(d.link); } return;
    case 'share': try { await navigator.share({ title: 'The Gilded Chamber', text: 'Join my game of The Gilded Chamber', url: d.link }); } catch { /* cancelled */ } return;
    case 'slide': { const t = el.closest('.car').querySelector('.car-track'); const sl = t.children[+d.i]; if (sl) t.scrollTo({ left: sl.offsetLeft - t.firstElementChild.offsetLeft, behavior: reducedMq.matches ? 'auto' : 'smooth' }); return; }
    case 'qrFull': showQr(d.link, d.code); return;
    case 'start': if (el.classList.contains('disabled')) { toast(d.why || 'Not ready to start yet.'); return; } send({ type: 'start' }); return;
    case 'nominate': S.ui.nominee = d.id; render(); return;
    case 'pickCard': S.ui.card = +d.v; render(); return;
    case 'pickPolicy': S.ui.policy = d.v; render(); return;
    case 'pickAnswer': S.ui.answer = d.v === '1'; render(); return;
    case 'pickVeto': S.ui.veto = d.v === '1'; render(); return;
    case 'dockSend': {
      const nav = hostNav(S.view, pickUi()); if (!nav || nav.disabled || hostHeld()) return;
      if (nav.send.type === 'discard') haptic(20);
      if (nav.send.type === 'enact') { S.ui.enactIdx = nav.send.i; haptic([20, 40, 20]); }
      const m = nav.send; clearPicks(); hostSend(m); return;
    }
    // "Skip the rest" sends one message per idle voter. Only the first carries rev (each skip bumps rev, so later ones would be
    // refused as stale); the dock is held until the next view, so a second tap cannot send a second burst.
    case 'dockSkip': { const nav = hostNav(S.view, pickUi()); const sk = nav?.skip; if (!sk || hostHeld()) return; clearPicks(); hostSend(sk.msgs[0]); for (const m of sk.msgs.slice(1)) send(m); return; }
    case 'vote': haptic(20); send({ type: 'vote', aye: d.v === '1' }); return;
    case 'veto': send({ type: 'veto' }); return;
    case 'hostVeto': if (await askConfirm('Both policies are discarded and Unrest moves one step. Veto these policies?', 'Veto')) send({ type: 'hostVeto' }); return;
    case 'power': S.ui.target = d.id; render(); return;
    case 'piece': send({ type: 'mode', mode: { play: 'hybrid', [d.k]: d.v } }); return;
    case 'tallyToggle': S.ui.tally[d.id] = !S.ui.tally[d.id]; render(); return;
    // A phase-wide skip (no player id) is the host's Random Discard or Random Enact. It takes the same rev-and-hold path as the
    // dock, so a double tap cannot skip the Steward's step twice. Per-player skips stay plain: the room refuses a repeat anyway.
    case 'claimHost': send({ type: 'claimHost' }); return;
    case 'skip': if (!d.id) { hostSend({ type: 'skip' }); return; } send({ type: 'skip', id: d.id }); return;
    case 'roles': showRoles(); return;
    case 'rolesSeen': S.ui.rolesSeen[S.view?.gameNo || 1] = true; render(); window.scrollTo(0, 0); return;
    case 'restart': hostSend({ type: 'restart' }); return;
    case 'restartAsk': restartAsk(); return;
    case 'move': case 'ready': case 'skipReveal': case 'again': case 'shuffleSeats':
      send({ type: a, id: d.id, dir: d.dir }); return;
    default:
  }
}

route();
// The service worker is registered by the pwa block in index.html (updateViaCache 'none', one reload on update).
