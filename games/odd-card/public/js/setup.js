// The Host's setup: a 4-step carousel (Players, Round, Seating, Start) plus the Presets page and its preview sheet.
// Pure UI over three things: the Host's names on this phone (S below), the room in the lobby (phones.js, when online),
// and presets.js. Nothing here can block: every disabled Next names its reason and links to the step that fixes it.
import * as E from './engine.js';
import { esc, icons } from './art.js';
import { qrSvg } from './qr.js';
import * as P from './phones.js';
import * as PR from './presets.js';
import { helpHTML, stepLaps, lapsWord, seatingHTML, afterSeatingRender } from './controls.js';
import { moveSeat } from './seat-order.js';
import { DEFAULT_PRESET_ID, DEFAULT_SEATING, SEATING_STEP_LABEL, SLIDE_MS, FADE_MS, SETUP_KEY, ROOM_CODE_STEP } from './config-defaults.js';

const STEPS = ['Players', 'Round', SEATING_STEP_LABEL, 'Start'];
const SEATINGS = {
  one: { name: 'One phone', desc: 'Pass this phone around the table.', icon: 'phone' },
  phones: { name: 'Own phones', desc: 'Everyone joins on their own phone.', icon: 'phone' },
  mixed: { name: 'Mixed', desc: 'Some play on their own phones, and the rest share this one.', icon: 'phone' },
};
const initial = (name) => `${(name || '').trim().charAt(0).toUpperCase() || '?'}`;
const plural = (n, one, many) => (n === 1 ? one : many);
const hostName = () => { try { return (localStorage.getItem('oddcard.name') || '').trim().slice(0, 20) || 'Host'; } catch { return 'Host'; } };

let deps = { render() {}, startLocal() {}, home() {}, faq() {} };
let F = null; // the saved flow: { step, names, presetId, settings, seating, touched, adv, order }
const T = { page: null, sheet: null, add: '', addErr: '', focusAdd: false, slideFrom: null, live: '', ren: '', confirmDel: false, saveName: '', saveErr: '', nudge: 0 };
const mq = matchMedia('(prefers-reduced-motion: reduce)');

// ---- state: load, map older setups, save ----------------------------------------------------------------
const defaults = () => { const p = PR.PRESETS.find(x => x.id === DEFAULT_PRESET_ID); return { v: 1, step: 0, names: [hostName()], presetId: p.id, settings: PR.norm(p.settings), seating: DEFAULT_SEATING, touched: false, adv: false, order: [] }; };
function load(legacy) {
  const d = defaults();
  let f = null;
  try { f = JSON.parse(localStorage.getItem(SETUP_KEY) || 'null'); } catch { /* fresh */ }
  if (!f || typeof f !== 'object') {
    // An older setup was { names, target, mode }: keep the mode and target (as a preset when one matches), not the seat names.
    if (legacy && PR.settingsValid({ mode: legacy.mode, target: legacy.target })) { d.settings = PR.norm({ mode: legacy.mode, target: legacy.target }); d.presetId = PR.presetIdFor(d.settings); }
    return d;
  }
  const names = Array.isArray(f.names) ? f.names.filter(x => typeof x === 'string' && x.trim()).map(x => x.trim().slice(0, 20)) : [];
  const settings = PR.settingsValid(f.settings) ? PR.norm(f.settings) : d.settings; // setups saved before laps and play read as two laps, full game
  return {
    v: 1, step: Number.isInteger(f.step) && f.step >= 0 && f.step <= 3 ? f.step : 0,
    names: names.length && names.length <= E.MAX_PLAYERS ? names : d.names,
    presetId: PR.findPreset(f.presetId) ? f.presetId : PR.presetIdFor(settings), settings,
    seating: SEATINGS[f.seating] ? f.seating : DEFAULT_SEATING, touched: !!f.touched, adv: !!f.adv,
    order: Array.isArray(f.order) ? f.order.filter(x => typeof x === 'string').slice(0, E.MAX_PLAYERS * 2) : [], // seat order as lower-case names; setups saved before it read as join order
  };
}
const persist = () => { try { localStorage.setItem(SETUP_KEY, JSON.stringify(F)); } catch { /* storage blocked */ } };
export const flow = () => F;

// ---- derived facts ----------------------------------------------------------------------------------------
function facts() {
  const info = P.setupInfo();
  const remote = info.status === 'ready' ? info.players.filter(p => !p.local && p.id !== info.me) : [];
  const locals = F.names.slice(1); // on this phone, besides the Host
  const total = 1 + locals.length + remote.length;
  const online = info.status === 'ready';
  const auto = remote.length === 0 ? DEFAULT_SEATING : locals.length === 0 ? 'phones' : 'mixed';
  const seating = F.touched ? F.seating : auto;
  const preset = PR.findPreset(F.presetId) || PR.PRESETS[0];
  return { info, remote, locals, total, online, seating, preset, table: tableOf(info, remote, locals) };
}
// Everyone at the table in seat order: the Host's saved order first, then anyone it does not mention (new players sit at the end).
const keyOf = n => n.toLowerCase();
function tableOf(info, remote, locals) {
  const all = [{ key: keyOf(F.names[0]), name: F.names[0] }, ...locals.map(n => ({ key: keyOf(n), name: n })), ...remote.map(p => ({ key: keyOf(p.name), name: p.name }))];
  const rank = x => { const i = F.order.indexOf(x.key); return i < 0 ? Infinity : i; };
  return all.map((x, i) => ({ x, i })).sort((a, b) => (rank(a.x) === rank(b.x) ? a.i - b.i : rank(a.x) - rank(b.x))).map(o => ({ id: o.x.key, name: o.x.name }));
}
// Why Start can't go yet: [text, step to fix, link label] or null.
function problem(f) {
  if (f.total < E.MIN_PLAYERS) return [`Add ${E.MIN_PLAYERS - f.total} more ${plural(E.MIN_PLAYERS - f.total, 'player', 'players')} to start (${E.MIN_PLAYERS} minimum).`, 0, 'Add a name'];
  if (!PR.fits(f.preset, f.total)) return [`${f.preset.name} ${f.total < f.preset.min ? `needs ${f.preset.min} or more players` : `fits up to ${f.preset.max} players`}.`, 1, 'Change preset'];
  if (f.seating !== 'one' && !f.online) return ['Own phones needs a connection to the room.', 2, 'Pick One phone'];
  if (f.seating === 'phones' && f.locals.length) return [`${f.locals[0]} plays on this phone. Own phones needs everyone on their own phone.`, 2, 'Pick Mixed'];
  return null;
}
const stepProblem = (f, step) => { const p = problem(f); return p && p[1] <= step ? p : null; };
const nextProblem = (f, step) => { // reason Next is disabled on `step`
  if (step === 0 && f.total < E.MIN_PLAYERS) return problem(f);
  if (step === 1 && !PR.fits(f.preset, f.total)) return [`${f.preset.name} ${f.total < f.preset.min ? `needs ${f.preset.min} or more players` : `fits up to ${f.preset.max} players`}. Change the preset or add players.`, 1, 'Change preset'];
  return null;
};

// ---- html -----------------------------------------------------------------------------------------------
const chip = (name, { phone, onX, label }) => `<li class="pchip"><span class="ini" aria-hidden="true">${esc(initial(name))}</span><span class="nm">${esc(name)}</span>${phone ? `<span class="tint" title="On their phone">${icons.phone()}<span class="sr">On their phone</span></span>` : ''}${onX ? `<button class="chx" data-su="${onX}" ${label} aria-label="Remove ${esc(name)}">${icons.close()}</button>` : '<span class="chpad"></span>'}</li>`;

function playersPanel(f) {
  const { info } = f;
  const roomLine = info.status === 'ready'
    ? `<p class="roomline">${icons.qr()}<span>Join with code <b class="code" data-code="${esc(info.code)}">${esc(info.code)}</b></span><button class="f-btn f-btn--secondary" data-su="qr">Show QR code</button></p>`
    : info.status === 'connecting'
      ? `<p class="roomline">${icons.qr()}<span>Opening a room…</span></p>`
      : `<p class="roomline">${icons.qr()}<span>${esc(info.error || 'No room yet.')} You can still play on one phone.</span><button class="f-btn f-btn--secondary" data-su="retry">Try again</button></p>`;
  const rows = [
    chip(F.names[0], { phone: f.online }),
    ...f.locals.map((n, i) => chip(n, { onX: 'rmlocal', label: `data-i="${i + 1}"` })),
    ...f.remote.map(p => chip(p.name, { phone: true, onX: 'rmremote', label: `data-id="${esc(p.id)}"` })),
  ].join('');
  return `<h1 class="disp" tabindex="-1">Who’s at the table?</h1>${roomLine}
    <section class="plist2"><p class="grp">${f.total} ${plural(f.total, 'player', 'players')}</p><ul class="pchips" aria-label="Players">${rows}</ul>
    <form class="su-add" data-su-form="add"><input class="f-input" id="su-add" data-su-in="add" value="${esc(T.add)}" maxlength="20" placeholder="Add a name" aria-label="Add a name" autocomplete="off" autocapitalize="words" enterkeyhint="done"><button class="f-btn f-btn--secondary" type="submit" ${f.total >= E.MAX_PLAYERS ? 'disabled' : ''}>Add player</button></form>
    ${T.addErr ? `<p class="perr2" role="alert">${esc(T.addErr)}</p>` : ''}
    <p class="callout">${icons.lock()}Names are saved only on this device.</p></section>`;
}

// The small cards under each preset: the first card carries the target score, the rest show who is at the table.
const SUITS = { 'opening-hand': ['♠', 'k'], 'quick-hand': ['♣', 'k'], 'long-game': ['♦', 'r'], 'crowded-table': ['♠', 'k'] };
const pc = (inner, red) => `<span class="pc${red ? ' r' : ''}" aria-hidden="true">${inner}</span>`;
function mixOf(p) {
  const label = PR.describe(p.settings);
  if (p.settings.mode === 'grid') return `<p class="mix" aria-label="${label}"><span class="gicon" aria-hidden="true"></span><span>${label}</span></p>`;
  const [suit, c] = SUITS[p.id] || ['♠', 'k'];
  const cards = [pc(`${p.settings.target}<i>${suit}</i>`, c === 'r')];
  if (p.id === 'opening-hand') cards.push(pc('<i>♥</i>', true));
  if (p.id === 'crowded-table') cards.push(pc('?'), pc('?', true));
  return `<p class="mix" aria-label="${label}">${cards.join('')}<span class="sr">${label}</span></p>`;
}
const pips = (d) => `<span class="pips" aria-hidden="true">${[0, 1, 2].map(i => `<i class="${i <= PR.DIFFICULTY.indexOf(d) ? 'on' : ''}"></i>`).join('')}</span>`;
const presetCard = (p, n, { cur = false, tag = '', tap = false } = {}) => {
  const off = !PR.fits(p, n);
  const body = `<h2 class="disp">${esc(p.name)}</h2>${tag}<p class="vibe">${esc(p.vibe)}</p>
    <p class="meta"><span>${off ? `Needs ${p.min} or more players` : `${p.min} to ${p.max} players`}</span><span class="diff">${esc(p.difficulty)} ${pips(p.difficulty)}</span></p>
    ${mixOf(p)}`;
  return `<li class="pre${cur ? ' cur' : ''}${off ? ' off' : ''}">${tap ? `<button class="pre-btn" data-su="preview" data-id="${esc(p.id)}">${body}</button>` : body}</li>`;
};

function roundPanel(f) {
  const p = f.preset, a = PR.norm(p.settings), b = F.settings, custom = ['mode', 'target', 'laps', 'play'].some(k => a[k] !== b[k]);
  const bad = !PR.fits(p, f.total);
  const k = PR.oddCards(f.total);
  return `<h1 class="disp" tabindex="-1">Pick the round</h1>
    <ul class="presets one">${presetCard(p, f.total, { cur: true, tag: `<span class="sel">${icons.check()}${custom ? 'Edited' : 'Picked'}</span>` })}</ul>
    <p class="line2">${PR.describe(F.settings)}. ${k} Odd ${plural(k, 'Card', 'Cards')} at ${f.total} players${f.total === 1 ? '' : ''}.</p>
    ${bad ? `<p class="perr2" role="alert">${esc(PR.needs(p, f.total))} <button class="fix" data-su="step" data-i="0">Back to players</button></p>` : ''}
    <button class="f-btn f-btn--secondary" data-su="presets">Change preset</button>`;
}

function seatingPanel(f) {
  const opts = Object.entries(SEATINGS).map(([id, o]) => {
    const need = id !== 'one' && !f.online;
    return `<button class="opt${f.seating === id ? ' on' : ''}" data-su="seat" data-id="${id}" role="radio" aria-checked="${f.seating === id}" ${need ? 'disabled' : ''}>
      <span class="ico">${icons.phone()}</span><span class="t"><b>${o.name}</b><span>${need ? 'Needs a connection. Try again on step 1.' : o.desc}</span></span><span class="radio" aria-hidden="true"></span></button>`;
  }).join('');
  return `<h1 class="disp" tabindex="-1">How is everyone playing?</h1><div class="opts" role="radiogroup" aria-label="Seating">${opts}</div>
    ${f.seating === 'one' && f.remote.length ? `<p class="callout">${icons.phone()}${f.remote.length} ${plural(f.remote.length, 'phone', 'phones')} that joined will play on this phone instead.</p>` : ''}`;
}

function startPanel(f) {
  const p = f.preset, S = SEATINGS[f.seating];
  const row = (k, v, i) => `<li class="sum"><span class="k">${k}</span><span class="v">${v}</span><button class="f-btn f-btn--secondary" data-su="step" data-i="${i}" aria-label="Edit ${k.toLowerCase()}">Edit</button></li>`;
  const phonesN = f.remote.length;
  const cur = F.settings;
  const mode = (m, t) => `<button class="f-btn f-btn--secondary" data-su="mode" data-id="${m}" role="radio" aria-checked="${cur.mode === m}">${t}</button>`;
  const dealOnly = cur.play === 'deal';
  const play = (v, t) => `<button class="f-btn f-btn--secondary" data-su="play" data-id="${v}" role="radio" aria-checked="${cur.play === v}">${t}</button>`;
  return `<h1 class="disp" tabindex="-1">Ready?</h1>
    <ul class="sums">${row('Players', `${f.total}${phonesN || f.locals.length ? ` (${phonesN} on their phones, ${f.locals.length + 1} here)` : ''}`, 0)}${row('Round', `${esc(p.name)}<br><span class="tint">${PR.describe(cur)}</span>`, 1)}${row('Seating', S.name, 2)}</ul>
    <section class="seatsec" aria-labelledby="su-seat-h"><p class="grp" id="su-seat-h">Seat order</p>
      ${helpHTML('su-help-seats', 'Clue turns go round the table in this order. Match how everyone is sitting.', 'You can move people up or down at any time, even in the middle of a game, from the Host menu. The player whose turn it is keeps their turn, and clues already given stand.', 'seat order')}
      ${seatingHTML(f.table, { attr: 'data-su="seatmove"' })}</section>
    <details class="adv" ${F.adv ? 'open' : ''} data-su-adv><summary>Advanced</summary>
      <div class="advin"><p class="grp" id="su-play-h">How you play</p><div class="chiprow" role="radiogroup" aria-labelledby="su-play-h" aria-describedby="su-help-play">${play('full', 'Full game')}${play('deal', 'Deal only')}</div>
      ${helpHTML('su-help-play', dealOnly ? 'The app deals the cards. You give clues and vote at the table, and the app keeps no score.' : 'The app runs the clues, the vote and the score.', 'Deal only works in Classic and Grid, on one phone or on many. The app deals the secret word, picks the Odd Card and shows the grid, then you give clues, vote and keep score the way you like.', 'how you play')}
      <p class="grp" id="su-mode-h">Mode</p><div class="chiprow" role="radiogroup" aria-labelledby="su-mode-h" aria-describedby="su-help-mode">${mode('classic', 'Classic')}${mode('grid', 'Grid')}</div>
      ${helpHTML('su-help-mode', cur.mode === 'grid' ? 'Everyone sees the same 16 words, and the secret word is one of them.' : 'The Odd Card sees only the category. Everyone else sees the word.', 'In Grid, the accused Odd Card taps one of the 16 words to guess. In Classic, the Host says whether the guess was right.', 'mode')}
      ${dealOnly ? '' : `<p class="grp" id="su-laps-h">Clue laps</p><div class="f-stepper" role="group" aria-labelledby="su-laps-h" aria-describedby="su-help-laps"><button class="f-stepper__btn" data-su="lminus" aria-label="Fewer laps" ${cur.laps <= E.MIN_LAPS ? 'disabled' : ''}>−</button><output class="f-stepper__value" aria-live="polite">${cur.laps} ${lapsWord(cur.laps)}</output><button class="f-stepper__btn" data-su="lplus" aria-label="More laps" ${cur.laps >= E.MAX_LAPS ? 'disabled' : ''}>+</button></div>
      ${helpHTML('su-help-laps', 'How many times the clues go round the table.', 'A lap is one clue from every player. More laps give everyone more to go on, and make the round longer. Pick as many as you like. Two is the default. During the clues you can also add a lap or go to the vote early.', 'clue laps')}
      <p class="grp" id="su-target-h">Play to</p><div class="f-stepper" role="group" aria-labelledby="su-target-h" aria-describedby="su-help-target"><button class="f-stepper__btn" data-su="tminus" aria-label="Lower target" ${cur.target <= E.MIN_TARGET ? 'disabled' : ''}>−</button><output class="f-stepper__value" aria-live="polite">${cur.target} points</output><button class="f-stepper__btn" data-su="tplus" aria-label="Raise target" ${cur.target >= E.MAX_TARGET ? 'disabled' : ''}>+</button></div>
      ${helpHTML('su-help-target', 'The first player to reach this score wins the game.', `The range is ${E.MIN_TARGET} to ${E.MAX_TARGET} points. If two players reach it together, the game goes on with a tiebreak round.`, 'the target score')}`}
      <p class="grp">Save preset</p><form class="su-add" data-su-form="savepreset"><input class="f-input" data-su-in="saveName" value="${esc(T.saveName)}" maxlength="24" placeholder="Preset name" aria-label="Preset name" autocomplete="off"><button class="f-btn f-btn--secondary" type="submit">Save</button></form>${T.saveErr ? `<p class="perr2" role="alert">${esc(T.saveErr)}</p>` : ''}</div></details>`;
}

function dockFor(f) {
  const step = F.step;
  const last = step === 3;
  const pr = last ? problem(f) : nextProblem(f, step);
  const label = last ? 'Start round 1' : `Next: ${STEPS[step + 1]}`;
  const why = pr ? `<p class="why" id="su-why">${esc(pr[0])} <button class="fix" data-su="step" data-i="${pr[1]}">${esc(pr[2])}</button></p>` : '<p class="why" id="su-why" hidden></p>';
  const back = step === 0 ? '<button class="f-btn f-btn--secondary" data-su="home">Back</button>' : '<button class="f-btn f-btn--secondary" data-su="back">Back</button>';
  return `<div class="dock">${why}<button class="f-btn f-btn--primary" data-su="${last ? 'start' : 'next'}" ${pr ? 'disabled aria-disabled="true"' : ''} aria-describedby="su-why">${label}</button>${back}</div>`;
}

export function html() {
  if (!F) return '';
  if (T.page === 'presets') return presetsPage();
  const f = facts();
  const panels = [playersPanel, roundPanel, seatingPanel, startPanel].map((fn, i) =>
    `<section class="panel" data-step="${i}" aria-label="Step ${i + 1} of 4, ${STEPS[i]}" ${i === F.step ? '' : 'inert aria-hidden="true"'}>${fn(f)}</section>`).join('');
  const from = T.slideFrom === null ? F.step : T.slideFrom;
  const dots = STEPS.map((s, i) => `<li><button class="dot2${i === F.step ? ' now' : i < F.step ? ' done' : ''}" data-su="step" data-i="${i}" ${i > F.step ? 'disabled' : ''} aria-label="Step ${i + 1}, ${s}" ${i === F.step ? 'aria-current="step"' : ''}>${i + 1}</button></li>`).join('');
  return `<main id="main" class="su" data-step="${F.step}"><div class="prog"><ol aria-label="Steps" data-su-dots>${dots}</ol><span>Step ${F.step + 1} of 4: ${STEPS[F.step]}</span></div>
    <div class="viewport" data-su-view><div class="track" style="--tx:${-from * 100}%" data-to="${F.step}">${panels}</div></div>${dockFor(f)}
    <div class="sr" aria-live="polite" id="su-live">${esc(T.live)}</div></main>`;
}

function presetsPage() {
  const f = facts(), n = f.total, rec = PR.recommendedFor(n);
  const sel = F.presetId;
  const tag = (id) => (id === sel ? `<span class="sel">${icons.check()}Picked</span>` : '');
  const built = PR.PRESETS.filter(p => p.id !== rec.id);
  const saved = PR.savedPresets();
  const savedCard = (p) => `<li class="pre${PR.fits(p, n) ? '' : ' off'}${p.id === sel ? ' cur' : ''}"><button class="pre-btn" data-su="preview" data-id="${esc(p.id)}"><h2 class="disp">${esc(p.name)}</h2><span class="sel star">${icons.star()}Saved${p.id === sel ? ', picked' : ''}</span><p class="vibe">${esc(p.vibe)}</p>
    <p class="meta"><span>${p.settings.mode === 'grid' ? 'Grid' : 'Classic'}</span><span>${PR.norm(p.settings).play === 'deal' ? 'Deal only' : `First to ${p.settings.target}${PR.norm(p.settings).laps === E.DEFAULT_LAPS ? '' : `, ${E.lapsLabel(PR.norm(p.settings).laps)}`}`}</span></p></button><button class="more" data-su="more" data-id="${esc(p.id)}" aria-label="Rename or delete ${esc(p.name)}">${icons.more()}</button></li>`;
  const cur = PR.findPreset(sel) || rec;
  return `<main id="main" class="su pg"><div class="mast"><h1 class="disp" tabindex="-1">Presets</h1><p class="sub">${n} ${plural(n, 'player', 'players')}. Tap one to see what it sets.</p></div>
    <div class="pgbody"><p class="grp">Recommended for ${n}</p><ul class="presets">${presetCard(rec, n, { cur: rec.id === sel, tag: tag(rec.id), tap: true })}</ul>
    <p class="grp">Built in</p><ul class="presets">${built.map(p => presetCard(p, n, { cur: p.id === sel, tag: tag(p.id), tap: true })).join('')}</ul>
    ${saved.length ? `<p class="grp">Saved on this phone</p><ul class="presets">${saved.map(savedCard).join('')}</ul>` : ''}
    <p class="callout">${icons.lock()}Saved only on this device.</p></div>
    <div class="dock"><button class="f-btn f-btn--primary" data-su="usecur">Use ${esc(cur.name)}</button><button class="f-btn f-btn--secondary" data-su="presetsback">Back</button></div></main>`;
}

const lapsItem = (laps) => { const w = E.lapsLabel(laps); return `<li><b>${w[0].toUpperCase() + w.slice(1)} of clues</b><span>${laps === 1 ? 'Each player gives one clue, then the vote.' : `Each player gives ${w.split(' ')[0]} clues, then the vote.`}</span></li>`; };
export function sheetHTML() {
  const f = F && facts();
  const s = T.sheet;
  if (!s || !f) return '';
  const n = f.total;
  const wrap = (inner) => `<div class="scrim2" data-su="closesheet"></div><div class="su-sheet" role="dialog" aria-modal="true" aria-label="${esc(s.kind === 'preview' ? 'Preset details' : 'Preset options')}">${inner}</div>`;
  if (s.kind === 'preview') {
    const p = PR.findPreset(s.id);
    if (!p) return '';
    const fit = PR.fits(p, n), k = PR.oddCards(n);
    return wrap(`<h2 class="disp">${esc(p.name)}</h2>${p.saved ? `<span class="sel star">${icons.star()}Saved</span>` : ''}
      <p class="vibe">${esc(p.vibe)}</p><p class="meta"><span>${p.min} to ${p.max} players</span><span class="diff">${esc(p.difficulty)} ${pips(p.difficulty)}</span></p>
      <ul class="sets"><li><b>${p.settings.mode === 'grid' ? 'Grid' : 'Classic'}</b><span>${p.settings.mode === 'grid' ? 'Everyone sees 16 words. The Odd Card guesses by tapping one.' : 'One secret word. The Odd Card sees only the category.'}</span></li>
      <li><b>${PR.norm(p.settings).play === 'deal' ? 'Deal only' : `First to ${p.settings.target}`}</b><span>${PR.norm(p.settings).play === 'deal' ? 'The app deals the cards. You give clues and vote at the table.' : 'Points to win the game.'}</span></li>
      ${PR.norm(p.settings).play === 'deal' ? '' : lapsItem(PR.norm(p.settings).laps)}
      <li><b>${fit ? `${k} Odd ${plural(k, 'Card', 'Cards')}` : `${n} players`}</b><span>${fit ? `Set by the number of players, not the preset.` : esc(PR.needs(p, n))}</span></li></ul>
      ${fit ? `<button class="f-btn f-btn--primary" data-su="usepreset" data-id="${esc(p.id)}">Use this preset</button><button class="f-btn f-btn--secondary" data-su="customize" data-id="${esc(p.id)}">Change its settings</button>`
        : `<button class="f-btn f-btn--primary" data-su="addplayers">Add players</button><button class="f-btn f-btn--secondary" data-su="closesheet">Pick another</button>`}`);
  }
  const p = PR.findPreset(s.id);
  if (!p) return '';
  return wrap(`<h2 class="disp">${esc(p.name)}</h2><form class="su-add" data-su-form="rename"><input class="f-input" data-su-in="ren" value="${esc(T.ren)}" maxlength="24" aria-label="New name" autocomplete="off"><button class="f-btn f-btn--secondary" type="submit">Rename</button></form>${T.saveErr ? `<p class="perr2" role="alert">${esc(T.saveErr)}</p>` : ''}
    ${T.confirmDel ? `<p class="vibe">Delete ${esc(p.name)}? This can’t be undone.</p><button class="f-btn f-btn--danger" data-su="delyes" data-id="${esc(p.id)}">Delete preset</button><button class="f-btn f-btn--secondary" data-su="delno">Keep it</button>` : `<button class="f-btn f-btn--secondary" data-su="delask">Delete</button><button class="f-btn f-btn--secondary" data-su="closesheet">Close</button>`}`);
}

// ---- behaviour --------------------------------------------------------------------------------------------
const flat = () => mq.matches || document.documentElement.classList.contains('flat');
function go(step, { announce = true } = {}) {
  step = Math.max(0, Math.min(3, step));
  if (step === F.step) return;
  T.slideFrom = F.step; F.step = step;
  if (announce) T.live = `Step ${step + 1} of 4, ${STEPS[step]}`;
  T.focusStep = true;
  commit();
}
// Keep the room in line with the names and settings picked here (phones.js ignores it when there is no room).
function syncRoom() {
  P.syncLocals(F.names.slice(1));
  const f = facts();
  if (f.online) { P.applySettings(F.settings); P.syncSeating(f.table.map(x => x.name)); }
}
function commit() { persist(); deps.render(); }

const acts = {
  home() { endRoom(); deps.home(); },
  back() { go(F.step - 1); },
  next() { const f = facts(); const pr = nextProblem(f, F.step); if (pr) { T.nudge++; return flashWhy(); } go(F.step + 1); },
  step(el) { go(+el.dataset.i); if (+el.dataset.i === 0) T.focusAdd = true; },
  qr() { P.showQr(); },
  retry() { P.resetSetupFail(); P.openSetup(F.names[0]); },
  rmlocal(el) { F.names.splice(+el.dataset.i, 1); commit(); },
  rmremote(el) { P.kickPlayer(el.dataset.id); },
  seat(el) { F.seating = el.dataset.id; F.touched = true; commit(); },
  mode(el) { F.settings.mode = el.dataset.id; commit(); },
  play(el) { F.settings.play = el.dataset.id; commit(); },
  seatmove(el) { F.order = moveSeat(facts().table.map(x => x.id), el.dataset.seatId, +el.dataset.dir); commit(); },
  lminus() { F.settings.laps = stepLaps(F.settings.laps, -1); commit(); },
  lplus() { F.settings.laps = stepLaps(F.settings.laps, 1); commit(); },
  tminus() { F.settings.target = Math.max(E.MIN_TARGET, F.settings.target - 1); commit(); },
  tplus() { F.settings.target = Math.min(E.MAX_TARGET, F.settings.target + 1); commit(); },
  presets() { T.page = 'presets'; commit(); },
  presetsback() { T.page = null; T.sheet = null; commit(); },
  usecur() { T.page = null; T.sheet = null; commit(); },
  preview(el) { T.sheet = { kind: 'preview', id: el.dataset.id }; deps.render(); },
  closesheet() { T.sheet = null; T.confirmDel = false; T.saveErr = ''; deps.render(); },
  usepreset(el) { pick(el.dataset.id); T.page = null; T.sheet = null; commit(); },
  customize(el) { pick(el.dataset.id); F.adv = true; T.page = null; T.sheet = null; T.slideFrom = F.step; F.step = 3; T.focusStep = true; commit(); },
  addplayers() { T.page = null; T.sheet = null; T.slideFrom = F.step; F.step = 0; T.focusAdd = true; commit(); },
  more(el) { const p = PR.findPreset(el.dataset.id); T.ren = p?.name || ''; T.confirmDel = false; T.saveErr = ''; T.sheet = { kind: 'manage', id: el.dataset.id }; deps.render(); },
  delask() { T.confirmDel = true; deps.render(); },
  delno() { T.confirmDel = false; deps.render(); },
  delyes(el) { PR.deletePreset(el.dataset.id); if (F.presetId === el.dataset.id) pick(DEFAULT_PRESET_ID); T.sheet = null; T.confirmDel = false; commit(); },
  start() { startNow(); },
};
function pick(id) { const p = PR.findPreset(id); if (!p) return; F.presetId = p.id; F.settings = PR.norm(p.settings); }
function flashWhy() { document.getElementById('su-why')?.animate?.([{ opacity: 0.4 }, { opacity: 1 }], { duration: 160 }); }

function startNow() {
  const f = facts();
  const pr = problem(f);
  if (pr) { T.nudge++; flashWhy(); return; }
  const settings = PR.norm(F.settings);
  if (f.seating === 'one') {
    const names = f.table.map(x => x.name); // seat order
    endRoom();
    deps.startLocal(names, settings);
  } else {
    P.syncSeating(f.table.map(x => x.name));
    P.startRoom(settings);
  }
}
function endRoom() { P.endSetup(); }

const forms = {
  add() {
    const live = document.getElementById('su-add');
    if (live) T.add = live.value; // the field itself, not the last input event: some phone keyboards hold text back until they finish a word
    const name = T.add.trim().replace(/\s+/g, ' ');
    const f = facts();
    T.focusAdd = true;
    if (!name) { T.addErr = 'Type a name first.'; return deps.render(); }
    if (f.total >= E.MAX_PLAYERS) { T.addErr = `The table is full (${E.MAX_PLAYERS} players).`; return deps.render(); }
    const all = [...F.names, ...f.remote.map(p => p.name)].map(x => x.toLowerCase());
    if (all.includes(name.toLowerCase())) { T.addErr = 'Someone already has that name. Pick another.'; return deps.render(); }
    F.names.push(name.slice(0, 20)); T.add = ''; T.addErr = ''; commit();
  },
  savepreset() {
    const r = PR.savePreset(T.saveName, F.settings);
    if (r.error) { T.saveErr = r.error; return deps.render(); }
    T.saveName = ''; T.saveErr = ''; pick(r.id); commit();
  },
  rename() {
    const r = PR.renamePreset(T.sheet?.id, T.ren);
    if (r.error) { T.saveErr = r.error; return deps.render(); }
    T.sheet = null; T.saveErr = ''; commit();
  },
};

// ---- wiring ------------------------------------------------------------------------------------------------
let swipe = null;
// A phone keyboard is building a word in a setup field. Repainting now would split the word and type it twice, so a
// repaint waits until the word is done (app.js asks composingNow() before it paints the setup).
const composing = { on: false, submit: '', render: false };
// Only while the field is still focused: if the keyboard closed or a button took the tap without a compositionend
// (some phone keyboards skip it), the guard lets go so the screen never stays stale.
export const composingNow = () => {
  if (composing.on && open && document.activeElement?.dataset?.suIn) { composing.render = true; return true; }
  composing.on = false; composing.render = false;
  return false;
};
export function init(d) {
  deps = { ...deps, ...d };
  F = load(d.legacy);
  document.addEventListener('click', e => {
    const el = e.target.closest?.('[data-su]');
    if (!el || !F || !isOpen()) return;
    if (el.disabled && el.dataset.su !== 'next') return;
    e.preventDefault();
    composing.on = false; composing.submit = ''; composing.render = false; // a tap on setup always repaints, keyboard open or not
    acts[el.dataset.su]?.(el);
  });
  document.addEventListener('submit', e => { const f = e.target.closest?.('[data-su-form]'); if (f && isOpen()) { e.preventDefault(); composing.on = false; composing.submit = ''; forms[f.dataset.suForm]?.(); } });
  document.addEventListener('input', e => { const k = e.target.dataset?.suIn; if (k) T[k] = e.target.value; });
  // Enter in a setup field sends its form, even on phone keyboards that hold the word back (composing) or show Done.
  // The form is sent here rather than by the browser, so it never goes twice.
  document.addEventListener('keydown', e => {
    const k = e.target.dataset?.suIn, form = e.target.closest?.('[data-su-form]');
    if (!k || !form || !isOpen() || (e.key !== 'Enter' && e.keyCode !== 13)) return;
    e.preventDefault();
    T[k] = e.target.value;
    if (e.isComposing || e.keyCode === 229) { composing.submit = form.dataset.suForm; return; }
    composing.on = false; composing.render = false;
    forms[form.dataset.suForm]?.();
  }, true);
  document.addEventListener('compositionstart', e => { if (e.target.dataset?.suIn) composing.on = true; }, true);
  document.addEventListener('focusout', e => {
    if (!e.target.dataset?.suIn || !composing.on) return;
    composing.on = false; composing.submit = '';
    if (composing.render) { composing.render = false; queueMicrotask(() => deps.render()); }
  }, true);
  document.addEventListener('compositionend', e => {
    const k = e.target.dataset?.suIn;
    if (!k) return;
    const submit = composing.submit, pending = composing.render;
    composing.on = false; composing.render = false; composing.submit = ''; T[k] = e.target.value;
    if (submit && isOpen()) forms[submit]?.();
    else if (pending) deps.render(); // a room update arrived mid-word: paint it now
  }, true);
  document.addEventListener('toggle', e => { if (e.target.matches?.('[data-su-adv]')) { F.adv = e.target.open; persist(); } }, true);
  document.addEventListener('keydown', e => {
    if (!isOpen()) return;
    if (e.key === 'Escape' && T.sheet) { acts.closesheet(); return; }
    const dots = e.target.closest?.('[data-su-dots]');
    if (dots && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { go(F.step + (e.key === 'ArrowRight' ? 1 : -1)); }
  });
  // swipe is a pointer gesture on the card area; Back, Next and the dots do the same for everyone else
  document.addEventListener('pointerdown', e => { const v = e.target.closest?.('[data-su-view]'); if (v && isOpen() && e.isPrimary && !e.target.closest('input,button,a,summary')) swipe = { x: e.clientX, y: e.clientY }; });
  document.addEventListener('pointerup', e => {
    if (!swipe) return;
    const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y; swipe = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) acts.next(); else if (F.step > 0) go(F.step - 1);
  });
  addEventListener('pointercancel', () => { swipe = null; });
}

// ---- called by app.js ---------------------------------------------------------------------------------------
let open = false;
const isOpen = () => open;
// seating: the home screen's choice (one phone or own phones); it sets Step 3 and keeps it until the Host changes it.
export function enter({ resume = false, seating = '' } = {}) {
  open = true;
  if (seating && SEATINGS[seating] && F) { F.seating = seating; F.touched = true; persist(); }
  if (!P.inSetup() && !resume) P.openSetup(F.names[0]);
}
export function leaveView() { open = false; T.page = null; T.sheet = null; }
export function hostLobby() { open = true; if (F) { T.slideFrom = null; F.step = 3; persist(); } }
export function resumeIfAny() { const c = P.lastRoom(); if (c && !P.inSetup()) { open = true; P.resumeSetup(c); } else enter(); }
export const isPage = () => T.page === 'presets';
export function showPresets() { T.page = 'presets'; T.sheet = null; } // the #/presets deep link

// After each render: put the slide, focus and caret where they belong.
export function afterRender() {
  if (!open || !F) return;
  syncRoom();
  const track = document.querySelector('.su .track');
  if (track && T.slideFrom !== null) {
    const from = T.slideFrom; T.slideFrom = null;
    if (flat()) { track.style.transition = 'none'; track.classList.add('fade'); void track.offsetWidth; track.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: 'ease-out' }); }
    else { void track.offsetWidth; track.style.transition = `transform ${SLIDE_MS}ms cubic-bezier(.2,.8,.2,1)`; track.style.setProperty('--tx', `${-F.step * 100}%`); }
    if (from === F.step) track.style.setProperty('--tx', `${-F.step * 100}%`);
  }
  if (track && flat()) track.style.setProperty('--tx', `${-F.step * 100}%`);
  if (T.focusStep) { T.focusStep = false; document.querySelector(`.su .panel[data-step="${F.step}"] h1`)?.focus({ preventScroll: true }); }
  afterSeatingRender();
  if (T.focusAdd) { T.focusAdd = false; const a = document.getElementById('su-add'); if (a && F.step === 0) a.focus({ preventScroll: true }); }
  const ren = document.querySelector('[data-su-in="ren"]'); if (ren && !ren.dataset.did) { ren.dataset.did = 1; ren.focus(); ren.select(); }
}
export const captureFocus = () => { const a = document.activeElement; T.focusAdd = T.focusAdd || !!(a && a.id === 'su-add'); }; // keep a focus asked for by Add (a tap on the button took it)
