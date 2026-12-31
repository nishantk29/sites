// Draws one shortcut: what the finger or the button does, and what the phone does then. A shortcut (shortcuts.js) names a
// screen to start on, a gesture, a screen that comes and how it comes. frame(t) draws any moment, as in player.js.
import { W, H, screens, phone, hand, icon, BUTTONS, wallpaper } from './draw.js';
import './props.js';
import './icons.js';

const clamp = (v) => Math.min(1, Math.max(0, v));
const both = (v) => (v < 0.5 ? 4 * v ** 3 : 1 - (-2 * v + 2) ** 3 / 2);
const out = (v) => 1 - (1 - v) ** 3;
const seg = (t, a, b, f = both) => f(clamp((t - a) / (b - a)));
const mix = (a, b, v) => a + (b - a) * v;

// --- Screens, plain enough to be read at the size of a thumb ----------------------------------------------------------------
const bars = (rows, x, y, gap = 26, fill = 'var(--si)', o = 0.22) => rows.map((w, i) => `<rect x="${x}" y="${y + i * gap}" width="${w}" height="12" rx="6" fill="${fill}" opacity="${o}"/>`).join('');
const paper = '<rect width="276" height="596" fill="var(--sp)"/>';
const tile = (name, x, y, s, c, r = 13) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${r}" fill="${c}"/>${icon(name, x + s * 0.18, y + s * 0.18, s * 0.64, '#fff')}`;
const hills = (y = 96, h = 170) => `<g transform="translate(20 ${y})"><rect width="236" height="${h}" rx="18" fill="#7fc9d6"/><circle cx="184" cy="42" r="18" fill="#ffd21f"/><path d="M0 ${h - 18}l66-70 48 46 40-32 82 66v${-10}a18 18 0 0 1-18 18H18a18 18 0 0 1-18-18z" fill="#2f8a9b"/></g>`;
const KEY = '#fff', keys = (blank = false) => `<g data-keys><rect y="372" width="276" height="224" fill="#b9c2cb"/>${[10, 9, 7].map((n, r) => [...Array(n)].map((_, i) => `<rect x="${(276 - n * 26) / 2 + i * 26 + 2}" y="${386 + r * 44}" width="22" height="35" rx="6" fill="${KEY}"/><rect data-letter x="${(276 - n * 26) / 2 + i * 26 + 9}" y="${401 + r * 44}" width="8" height="6" rx="3" fill="#10161c" opacity="${blank ? 0 : 0.35}"/>`).join('')).join('')}<rect data-shift x="5" y="474" width="36" height="35" rx="7" fill="${KEY}"/><path data-up d="M23 481l10 11h-5v9H18v-9h-5z" fill="#10161c"/><rect data-space x="66" y="520" width="144" height="36" rx="8" fill="${KEY}"/></g>`;
const field = (inner) => `${paper}<rect x="14" y="62" width="248" height="286" rx="20" fill="var(--si)" opacity=".07"/>${inner}${keys()}`;
const line = (y, words, on = [], c = 'var(--si)') => { let x = 30; return words.map((w, i) => { const s = `${on.includes(i) ? `<rect data-chosen x="${x - 5}" y="${y - 9}" width="${w + 10}" height="30" rx="5" fill="#5aa9f7" opacity="0"/>` : ''}<rect x="${x}" y="${y}" width="${w}" height="12" rx="6" fill="${c}" opacity=".62"/>`; x += w + 12; return s; }).join(''); };
const time = (y, s, fill = '#fff') => `<text x="138" y="${y}" text-anchor="middle" font-size="${s}" font-weight="700" fill="${fill}">10:09</text>`;
const veil = (o = 0.86) => `<rect width="276" height="596" fill="#14122c" opacity="${o}"/>`;

const S = {
  home: (c) => screens.home(c, { mark: '' }).svg,
  // Two apps that nobody can mistake for each other.
  app: () => `${paper}<rect width="276" height="76" fill="#2b7de9"/>${icon('mail', 22, 36, 30, '#fff')}<rect x="64" y="45" width="110" height="13" rx="6.500" fill="#fff"/>${hills()}${bars([220, 236, 180, 214, 236, 150, 204, 90], 20, 290, 32)}`,
  plain: () => `${wallpaper()}<rect width="276" height="596" fill="#0c1f2a" opacity=".35"/>`,
  other: () => `${paper}<rect width="276" height="76" fill="#0e7c5a"/>${icon('chat', 22, 36, 30, '#fff')}<rect x="64" y="45" width="84" height="13" rx="6.500" fill="#fff"/>${[[20, 170, '#dfe7ec'], [86, 170, '#0e7c5a'], [20, 130, '#dfe7ec'], [116, 140, '#0e7c5a'], [20, 190, '#dfe7ec']].map(([x, w, f], i) => `<rect x="${x}" y="${100 + i * 74}" width="${w}" height="56" rx="20" fill="${f}"/>${bars([w - 50, w - 84], x + 18, 116 + i * 74, 18, f === '#0e7c5a' ? '#fff' : '#10161c', 0.55)}`).join('')}`,
  long: () => `${paper}<g data-scroll>${paper}<rect y="596" width="276" height="720" fill="var(--sp)"/>${bars([170], 20, 62, 30, 'var(--si)', 0.8)}${hills()}${bars([220, 236, 180, 214], 20, 290)}${hills(420)}${bars([236, 200, 224, 160, 236, 190], 20, 620)}${hills(800)}${bars([236, 200, 224, 160, 236, 190, 210, 230], 20, 1000)}</g>`,
  // The small pictures that turn things on and off.
  panel: () => `${veil()}<rect x="24" y="92" width="110" height="110" rx="28" fill="#fff" opacity=".2"/><rect x="142" y="92" width="110" height="110" rx="28" fill="#fff" opacity=".2"/>${[['wifi', 34, 102, '#2b7de9'], ['blue', 82, 102, '#2b7de9'], ['bars', 34, 150, '#1fa463'], ['plane', 82, 150, '#6d7480']].map(([n, x, y, f]) => `<circle cx="${x + 21}" cy="${y + 21}" r="20" fill="${f}"/>${icon(n, x + 9, y + 9, 24, '#fff')}`).join('')}${icon('play', 178, 128, 38, '#fff')}<rect x="142" y="214" width="50" height="150" rx="22" fill="#fff" opacity=".25"/><path d="M142 290h50v52a22 22 0 0 1-22 22h-6a22 22 0 0 1-22-22z" fill="#fff"/>${icon('sun', 153, 326, 28, '#e88a1a')}<rect x="202" y="214" width="50" height="150" rx="22" fill="#fff" opacity=".25"/><path d="M202 312h50v30a22 22 0 0 1-22 22h-6a22 22 0 0 1-22-22z" fill="#fff"/>${icon('sound', 213, 326, 28, '#2b7de9')}${[['moon', 24, 214], ['lock', 80, 214], ['torch', 24, 270], ['clock', 80, 270], ['camera', 24, 326], ['mic', 80, 326]].map(([n, x, y]) => `<circle cx="${x + 24}" cy="${y + 24}" r="24" fill="#fff" opacity=".2"/>${icon(n, x + 10, y + 10, 28, '#fff')}`).join('')}`,
  news: () => `${veil(0.8)}${time(112, 62)}${[['chat', '#0e7c5a', 150, 100], ['mail', '#2b7de9', 130, 140], ['phone', '#1fa463', 96, 70], ['clock', '#10161c', 120, 90]].map(([n, f, a, b], i) => `<rect x="14" y="${146 + i * 84}" width="248" height="72" rx="20" fill="#fff"/>${tile(n, 26, 162 + i * 84, 40, f)}${bars([a], 80, 168 + i * 84, 20, '#10161c', 0.8)}${bars([b], 80, 190 + i * 84, 20, '#10161c', 0.35)}`).join('')}`,
  look: () => `${veil(0.94)}<rect x="16" y="70" width="244" height="54" rx="27" fill="#fff"/>${icon('look', 30, 82, 30, '#10161c')}<rect data-caret x="70" y="82" width="4" height="30" rx="2" fill="#2b7de9"/>${[['person', '#e88a1a'], ['photo', '#c2418f'], ['settings', '#6d7480']].map(([n, f], i) => `<rect x="16" y="${142 + i * 66}" width="244" height="56" rx="16" fill="#fff" opacity=".94"/>${tile(n, 26, 150 + i * 66, 40, f)}${bars([[130, 96, 150][i]], 80, 165 + i * 66, 20, '#10161c', 0.7)}`).join('')}`,
  lock: (c) => `${wallpaper()}<rect width="276" height="596" fill="#0c1f2a" opacity=".45"/>${time(148, 78)}<rect x="98" y="66" width="80" height="11" rx="5.500" fill="#fff" opacity=".7"/>${[['torch', 52], ['camera', 224]].map(([n, x]) => `<circle data-${n} cx="${x}" cy="524" r="29" fill="#000" opacity=".5"/><g data-${n}sign>${icon(n, x - 16, 508, 32, '#fff')}</g>`).join('')}${c.none || ''}`,
  camera: () => `<rect width="276" height="596" fill="#05080b"/><g data-view><rect y="64" width="276" height="380" fill="#8fd2fb"/><circle cx="214" cy="122" r="26" fill="#ffd21f"/><path d="M0 372l78-96 60 60 50-44 88 84v68H0z" fill="#2f8a9b"/><g data-friend><path d="M88 444c0-52 22-74 50-74s50 22 50 74z" fill="#d8261c"/><circle cx="138" cy="326" r="38" fill="#c98a5e"/><path d="M100 322c2-34 20-48 40-48s36 14 37 48c-14-6-24-14-30-24-10 12-26 22-47 24z" fill="#10161c"/><path d="M122 340q16 14 32 0" fill="none" stroke="#10161c" stroke-width="4" stroke-linecap="round"/></g></g><path d="M0 0h276v64H0zM0 444h276v152H0z" fill="#05080b"/><rect data-shot x="24" y="482" width="50" height="50" rx="10" fill="#fff" opacity=".18"/><g data-shutter><circle cx="138" cy="507" r="36" fill="none" stroke="#fff" stroke-width="5"/><circle data-dot cx="138" cy="507" r="28" fill="#fff"/></g>`,
  call: (c) => screens.call(c, { friend: true }).svg,
  off: (c) => `${S.home(c)}${veil(0.88)}${[['power', '#d8261c', 100, '#fff'], ['care', '#1c6ed2', 192, '#fff'], ['stop', '#d8261c', 284, '#fff']].map(([n, f, y], i) => `<g ${i ? 'opacity=".55"' : ''}><rect x="22" y="${y}" width="232" height="66" rx="33" fill="#fff" opacity=".25"/>${bars([110], 104, y + 27, 20, '#fff', 0.8)}<g ${i ? '' : 'data-knob'}><circle cx="56" cy="${y + 33}" r="28" fill="#fff"/>${icon(n, 39, y + 16, 34, f)}</g></g>`).join('')}`,
  black: () => '<rect width="276" height="596" fill="#05050a"/><g fill="none" stroke="#fff" stroke-linecap="round"><circle cx="138" cy="240" r="34" stroke-width="7"/><circle cx="138" cy="240" r="9" fill="#fff" stroke="none"/><path d="M98 330h80" stroke-width="6" opacity=".3"/><path data-load d="M98 330h1" stroke-width="6"/></g>',
  sos: (c) => `${S.home(c)}${veil(0.9)}<circle cx="138" cy="208" r="84" fill="#d8261c"/><circle data-count cx="138" cy="208" r="100" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-dasharray="628 628" transform="rotate(-90 138 208)"/><text data-number x="138" y="240" text-anchor="middle" font-size="92" font-weight="800" fill="#fff">3</text>${icon('phone', 108, 340, 60, '#fff')}`,
  // Every app, and a box to look for one.
  drawer: () => `<rect width="276" height="596" fill="#eef3f7"/><rect x="18" y="62" width="240" height="52" rx="26" fill="#fff"/>${icon('look', 32, 74, 28, '#10161c')}<rect data-caret x="70" y="75" width="4" height="26" rx="2" fill="#2b7de9"/>${[['phone', '#1fa463'], ['chat', '#0e7c5a'], ['mail', '#2b7de9'], ['photo', '#c2418f'], ['camera', '#10161c'], ['clock', '#6d7480'], ['settings', '#6d7480'], ['person', '#e88a1a'], ['play', '#d8261c'], ['sun', '#e88a1a'], ['torch', '#5b3fc4'], ['map', '#1fa463']].map(([n, f], i) => `${tile(n, 26 + (i % 4) * 60, 142 + Math.floor(i / 4) * 92, 44, f)}<rect x="${31 + (i % 4) * 60}" y="${194 + Math.floor(i / 4) * 92}" width="34" height="7" rx="3.500" fill="#10161c" opacity=".35"/>`).join('')}`,
  dark: () => '<rect width="276" height="596" fill="#05050a"/>',
  menu: (c) => screens.powermenu(c).svg,
  siri: (c) => `${S.home(c)}<rect width="276" height="596" fill="#14122c" opacity=".35"/><rect data-glow x="7" y="7" width="262" height="582" rx="38" fill="none" stroke="#fff" stroke-width="12"/><g data-voice fill="#fff">${[0, 1, 2, 3, 4].map((i) => `<rect x="${94 + i * 20}" y="440" width="10" height="40" rx="5"/>`).join('')}</g>`,
  wallet: () => `${veil(1)}<g transform="translate(138 170)"><rect x="-116" y="-74" width="232" height="148" rx="16" fill="#0e7c5a"/><rect x="-94" y="-30" width="42" height="32" rx="6" fill="#e0a526"/>${bars([90], -94, 34, 20, '#fff', 0.8)}</g><g data-ok><circle cx="138" cy="372" r="44" fill="none" stroke="#fff" stroke-width="7"/><path d="M118 374l14 14 26-32" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  // A page of writing with the keyboard under it.
  write: () => field(`${line(92, [52, 70, 58], [1])}${line(124, [84, 40, 66], [0, 1, 2])}${line(156, [46, 90, 34], [0, 1, 2])}${line(188, [70, 50], [0, 1])}<g data-more></g><rect data-caret x="164" y="180" width="4" height="28" rx="2" fill="#2b7de9"/>`),
};

// --- What a finger does ---------------------------------------------------------------------------------------------------------
// Every gesture says how long it lasts, where the finger is at a moment, and how far along it is (go, 0 to 1).
const START = 1000;
const G = {
  // A slide from one place to another, one to three fingers; it can wait where it begins (rest) and where it ends (stay).
  slide: ({ from, to, fingers = 1, rest = 0, stay = 0, times = 1, ms = 620 }) => {
    const one = rest + ms + stay, gap = 420;
    return { end: START + times * one + (times - 1) * gap, at: (t) => { const n = Math.min(times - 1, Math.max(0, Math.floor((t - START) / (one + gap)))), s = t - START - n * (one + gap), v = seg(s, rest, rest + ms, both), back = n < times - 1 ? seg(s, one, one + gap) : 0; return [mix(from[0], to[0], v - back), mix(from[1], to[1], v - back), s >= 0 && s <= one]; }, go: (t) => clamp(((t - START) - rest) / ms), from, fingers, trail: true };
  },
  // Taps on one place: how many, and how long the finger stays.
  tap: ({ at, times = 1, hold = 0, fingers = 1 }) => {
    const one = 150 + hold, gap = 190;
    return { end: START + times * one + (times - 1) * gap, at: (t) => { const s = (t - START) % (one + gap), n = Math.floor((t - START) / (one + gap)); return [at[0], at[1], t >= START && n < times && s <= one]; }, go: (t) => clamp((t - START) / (times * (one + gap) - gap)), from: at, fingers, hold, times };
  },
  // Fingertips that open or close: two on a picture, three on writing.
  pinch: ({ at, wide = true, fingers = 2, times = 1 }) => {
    const ms = 760, gap = 260;
    return { end: START + times * ms + (times - 1) * gap, go: (t) => clamp((t - START) / ms), tips: (t) => { const n = Math.min(times - 1, Math.max(0, Math.floor((t - START) / (ms + gap)))), s = t - START - n * (ms + gap), v = seg(s, 0, ms), r = wide ? mix(24, 96, v) : mix(96, 24, v); return { on: s >= 0 && s <= ms + 60, pts: (fingers === 2 ? [45, 225] : [250, 330, 90]).map((a) => [at[0] + Math.cos((a * Math.PI) / 180) * r, at[1] + Math.sin((a * Math.PI) / 180) * r]) }; } };
  },
  // Buttons on the side: together or one after the other, some number of times, for a moment or held down.
  press: ({ on, times = 1, hold = 0, turn = false }) => {
    const one = 210 + hold, gap = 230, n = turn ? on.length : times;
    return { end: START + (turn ? (n - 1) * 440 + one : n * one + (n - 1) * gap), go: (t) => clamp((t - START - 100) / Math.max(200, one)), buttons: on, times, hold, turn, down: (t, i = 0) => { if (turn) { const a = START + i * 440, long = i === on.length - 1 ? one : 230; return seg(t, a, a + 90) - seg(t, a + long, a + long + 90); } const s = (t - START) % (one + gap), k = Math.floor((t - START) / (one + gap)); return t < START || k >= n ? 0 : seg(s, 0, 90) - seg(s, one - 60, one + 40); }, count: (t) => (t < START ? 0 : Math.min(n, Math.floor((t - START) / (one + gap)) + 1)) };
  },
  // Turned face down.
  flip: () => ({ end: START + 620, go: (t) => clamp((t - START) / 620), flip: true }),
  // The whole phone moves.
  shake: () => ({ end: START + 1100, go: (t) => clamp((t - START) / 1100), move: (t) => (t > START && t < START + 1100 ? `translate(${(Math.sin((t - START) / 42) * 20).toFixed(1)} 0)` : '') }),
  back: ({ times = 2 }) => ({ end: START + times * 330, go: (t) => clamp((t - START) / (times * 330)), knocks: times }),
};

// --- What the phone does -----------------------------------------------------------------------------------------------------------
// v: how far the change has come (0 to 1). a, b: the screen before and the one that comes.
const about = (x, y, s) => `translate(${x} ${y}) scale(${Math.max(0.001, s).toFixed(3)}) translate(${-x} ${-y})`;
const HOW = {
  shrink: (v, { a, b }) => { b('opacity', 1); a('transform', `translate(0 ${(-70 * v).toFixed(1)}) ${about(138, 250, mix(1, 0.12, v))}`); a('opacity', 1 - seg(v, 0.72, 1)); },
  stack: (v, { a, b }) => { b('opacity', 1); b('transform', `translate(${(-276 * (1 - v)).toFixed(1)} 0)`); a('transform', `translate(${(34 * v).toFixed(1)} ${(-24 * v).toFixed(1)}) ${about(138, 298, mix(1, 0.62, v))}`); },
  right: (v, { a, b }) => { b('opacity', 1); b('transform', `translate(${(-290 * (1 - v)).toFixed(1)} 0)`); a('transform', `translate(${(290 * v).toFixed(1)} 0)`); },
  left: (v, { a, b }) => { b('opacity', 1); b('transform', `translate(${(290 * (1 - v)).toFixed(1)} 0)`); a('transform', `translate(${(-290 * v).toFixed(1)} 0)`); },
  peel: (v, { a, b }) => { b('opacity', 1); b('transform', `translate(${(-90 * (1 - v)).toFixed(1)} 0)`); a('transform', `translate(${(276 * v).toFixed(1)} 0)`); },
  rise: (v, { b }) => { b('opacity', v > 0 ? 1 : 0); b('transform', `translate(0 ${(596 * (1 - v)).toFixed(1)})`); },
  drop: (v, { b }) => { b('opacity', v > 0 ? 1 : 0); b('transform', `translate(0 ${(-596 * (1 - v)).toFixed(1)})`); },
  fade: (v, { b }) => b('opacity', v.toFixed(2)),
  none: () => {},
};

let made = 0;
// cut: from shortcuts.js. look.hand picks whose hand it is. ctx: { os, rtl }.
// edge: in a list the picture starts where its words start, 'left' or 'right'; alone, it stands in the middle. From the right, the hand is a left hand.
export function move(stage, cut, look, ctx, edge = '') {
  const c = { ...ctx, rtl: false, say: () => ' ' }, g = G[cut.do[0]](cut.do[1] || {}), id = `m${(made += 1)}`;
  const draw = (n) => (n ? (S[n] || (() => ''))(c) : '');
  // A phone set to Arabic is the other way round, pictures and edges, but never its numbers, nor the keys of a keyboard.
  const turned = ctx.rtl && cut.a !== 'write', across = turned || (ctx.rtl && cut.sided), turn = turned ? `class="turned" transform="translate(${W} 0) scale(-1 1)"` : '';
  const glass = `<g ${turn}><rect width="${W}" height="${H}" fill="#05050a"/>${cut.over ? `<g data-a>${draw(cut.a)}</g><g data-b opacity="0">${draw(cut.b)}</g>` : `<g data-b opacity="0">${draw(cut.b)}</g><g data-a>${draw(cut.a)}</g>`}<g data-fx></g><rect data-flash width="${W}" height="${H}" fill="#fff" opacity="0"/></g>`;
  const press = g.buttons, mark = press || g.knocks || cut.do[0] === 'shake';
  stage.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><g data-out></g><g data-body>${phone(c, glass, { id })}${g.flip ? '<g data-flip opacity="0"><rect x="-6" y="-6" width="288" height="608" rx="44" fill="#3d6f86"/><g fill="#10161c"><circle cx="226" cy="52" r="22"/><circle cx="226" cy="108" r="22"/><circle cx="226" cy="164" r="22"/></g></g>' : ''}</g><g data-marks></g>${g.at && g.fingers === 1 ? `<g data-hand transform="translate(900 900)">${hand(look.hand || 0)}</g>` : ''}</svg>`;
  const svg = stage.firstElementChild, $ = (q) => svg.querySelector(`[data-${q}]`);
  const set = (e, k, v) => { const n = typeof e === 'string' ? $(e) : e; if (n) n.setAttribute(k, v); };
  const A = $('a'), B = $('b'), side = (e) => (k, v) => e.setAttribute(k, v), X = (x) => (across ? W - x : x);
  const from = cut.live ? START + (cut.do[1].rest || 0) : g.end + (cut.wait ?? 60), last = from + (cut.live ? cut.do[1].ms || 620 : cut.ms || 520);
  const pose = cut.pose ?? (g.at && !g.times ? START + (cut.do[1].rest || 0) + 420 : START + 120), dur = Math.max(last, g.end) + (cut.rest || 1500);
  const fx = cut.fx && FX[cut.fx];
  const dots = (pts, on) => pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="21" fill="var(--mark)" opacity="${on ? 0.92 : 0.35}" stroke="#fff" stroke-width="5"/>`).join('');

  function frame(t) {
    let marks = '';
    if (g.at && (g.fingers === 1 || (t > 400 && t < g.end + 160))) {
      const [x0, y, on] = g.at(t), x = X(x0), sx = X(g.from[0]);
      if (g.fingers === 'palm') marks += t > START - 60 ? `<g transform="translate(${x.toFixed(1)} 0)"><path d="M-20 150c0-26 40-26 40 0l6 120c14 40 20 90 14 160v90h-72V420c-8-60-4-110 6-150z" fill="#a86f47" stroke="var(--pen)" stroke-width="6" stroke-linejoin="round"/><path d="M-17 206h14M-22 268h22M-28 330q14 10 30 4" fill="none" stroke="var(--pen)" stroke-width="4" stroke-linecap="round"/><path d="M-44 500h96l10 160H-56z" fill="#fff" stroke="var(--pen)" stroke-width="6" stroke-linejoin="round"/></g>` : '';
      else if (g.fingers === 1) {
        const come = seg(t, 250, START - 80, out), go = seg(t, g.end + 120, g.end + 700), away = 1 - come + go;
        const m = edge === 'right' ? -1 : 1, lean = m * ((m > 0 ? x : W - x) > 170 ? -20 : -28);
        set('hand', 'transform', `translate(${(x + m * away * 260).toFixed(1)} ${(y + away * 380 + (on ? 0 : 9)).toFixed(1)}) rotate(${lean}) scale(${m * (on ? 0.86 : 0.92)} ${on ? 0.86 : 0.92})`);
      } else marks += dots(g.fingers === 2 ? [[x - 27, y], [x + 27, y]] : [[x - 50, y + 8], [x, y - 6], [x + 50, y + 8]], on);
      if (g.trail && g.fingers !== 'palm' && on && Math.hypot(x - sx, y - g.from[1]) > 16) marks = `<path d="M${sx} ${g.from[1]}L${x.toFixed(1)} ${y.toFixed(1)}" stroke="var(--mark)" stroke-width="${g.fingers === 1 ? 15 : 24}" stroke-linecap="round" opacity="${g.fingers === 1 ? 0.92 : 0.3}"/>${marks}`;
      if (g.times && on) { const s = g.hold ? clamp((t - START) / (g.hold + 150)) : 1; marks += `<circle cx="${x}" cy="${y}" r="38" fill="none" stroke="var(--mark)" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(s * 239).toFixed(0)} 240" transform="rotate(-90 ${x} ${y})"/>`; }
    }
    if (g.tips) { const p = g.tips(t); if (p.on) marks += dots(p.pts, true); }
    if (press) {
      press.forEach((n, i) => {
        const [s, by, h] = BUTTONS[ctx.os].find((q) => q[3] === n.replace(/[+-]$/, '')), y = by + (n.endsWith('+') ? 0.25 : n.endsWith('-') ? 0.75 : 0.5) * h, last = press.slice(i + 1).every((q) => !(ctx.os !== 'iphone' && q)), d = s === 'l' ? 1 : -1, down = g.down(t, i), x = s === 'l' ? -20 : W + 20, near = g.turn ? seg(t, START - 420 + i * 440, START - 60 + i * 440) : seg(t, 350, START - 100, out), far = seg(t, g.end + 150, g.end + 500);
        const b = $(`btn="${n.replace(/[+-]$/, '')}"`); b.setAttribute('fill', near > 0.5 && far < 1 ? 'var(--mark)' : 'var(--shell)'); b.setAttribute('transform', `translate(${d * down * 6} 0)`);
        if (near > 0 && far < 1) marks += `<g opacity="${Math.min(near, 1 - far).toFixed(2)}" transform="translate(${(x - d * ((g.turn ? 4 : 12) + 26 * (1 - near) + 11 * (1 - down))).toFixed(1)} ${y}) scale(${g.turn ? 0.76 : 1})"><path transform="scale(${d} 1)" d="M-46-14H-14V-34L24 0L-14 34V14H-46z" fill="var(--mark)" stroke="var(--pen)" stroke-width="6" stroke-linejoin="round"/>${g.turn ? `<circle cx="${-34 * d}" r="26" fill="var(--paper)" stroke="var(--pen)" stroke-width="6"/><text x="${-34 * d}" y="12" text-anchor="middle" font-size="34" font-weight="800" fill="var(--words)">${i + 1}</text>` : ''}</g>`;
        // How many times, as dots that fill; how long, as a line that grows.
        const px = s === 'l' ? -44 : W + 44;
        if (!g.turn && g.times > 1 && t > 500 && far < 1) marks += [...Array(g.times)].map((_, k) => `<circle cx="${px}" cy="${y + 58 + k * 27}" r="9.500" fill="${k < g.count(t) ? 'var(--mark)' : 'var(--paper)'}" stroke="var(--pen)" stroke-width="5"/>`).join('');
        if (last && g.hold && (!g.turn || i === press.length - 1) && near > 0.5 && far < 1) { const q = clamp((t - START - (g.turn ? i * 440 : 0)) / g.hold); marks += `<rect x="${px - 8}" y="${y + 48}" width="16" height="90" rx="8" fill="var(--paper)" stroke="var(--pen)" stroke-width="5"/><rect x="${px - 5}" y="${(y + 51 + 84 * (1 - q)).toFixed(1)}" width="10" height="${(84 * q).toFixed(1)}" rx="5" fill="var(--mark)"/>`; }
      });
    }
    if (g.move) { const m = g.move(t); set('body', 'transform', m); if (m) marks += [-1, 1].map((d) => `<path d="M${138 + d * 186} 110q${d * 22} 60 0 120M${138 + d * 216} 134q${d * 16} 40 0 76" fill="none" stroke="var(--mark)" stroke-width="12" stroke-linecap="round"/>`).join(''); }
    if (g.flip) { const v = seg(t, START, START + 620), k = Math.cos(v * Math.PI); set('body', 'transform', `translate(${(138 * (1 - k)).toFixed(1)} 0) scale(${(Math.abs(k) < 0.02 ? 0.02 : k).toFixed(3)} 1)`); $('flip').setAttribute('opacity', k < 0 ? 1 : 0); }
    if (g.knocks) {
      const s = t - START, k = Math.floor(s / 330), q = (s % 330) / 330; const hit = s >= 0 && k < g.knocks ? Math.sin(q * Math.PI) : 0;
      set('body', 'transform', `translate(${(-7 * hit).toFixed(1)} 0)`);
      marks += [...Array(g.knocks)].map((_, i) => `<circle cx="${W + 40}" cy="${330 + i * 30}" r="10" fill="${s >= i * 330 ? 'var(--mark)' : 'var(--paper)'}" stroke="var(--pen)" stroke-width="5"/>`).join('');
      $('out').innerHTML = `<g transform="translate(${(W + 30 - 16 * hit + 120 * (1 - seg(t, 300, START - 60, out)) + 140 * seg(t, g.end + 200, g.end + 700)).toFixed(1)} 236) rotate(-90) scale(.92)">${hand(look.hand || 0)}</g>`;
    }
    set('marks', 'innerHTML', ''); $('marks').innerHTML = marks;
    const v = cut.live ? seg(t, from, last, both) : seg(t, from, last);
    HOW[cut.how || 'none'](v, { a: side(A), b: side(B) });
    if (fx) fx({ t, v, g, set, $, A, B, from, last, svg, ctx });
    if (turned) svg.querySelectorAll('.turned text:not([transform])').forEach((e) => { const b = e.getBBox(); if (b.width) e.setAttribute('transform', `translate(${(2 * b.x + b.width).toFixed(1)} 0) scale(-1 1)`); });
  }
  // The whole phone, always: a corner of it says nothing about where on the phone to press.
  const wide = cut.do[0] === 'shake' ? 476 : mark || cut.fx === 'light' ? 424 : 330, high = H + 64;
  function fit() {
    const w = stage.clientWidth, h = svg.getBoundingClientRect().height; if (!w || !h) return;
    const k = Math.min(w / wide, h / high), vw = w / k, vh = h / k, y = (H - vh) / 2;
    const on = (d) => press?.some((n) => BUTTONS[ctx.os].find((q) => q[3] === n.replace(/[+-]$/, ''))[0] === d), ink = (d) => (cut.do[0] === 'shake' ? 100 : on(d) ? (g.turn ? 84 : 78) : 16);
    const left = edge === 'left' ? Math.max(-ink('l'), 138 - vw / 2) : edge === 'right' ? Math.min(W + (g.knocks ? 132 : ink('r')) - vw, 138 - vw / 2) : 138 - vw / 2;
    svg.setAttribute('viewBox', `${left.toFixed(1)} ${y.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`);
  }
  fit();
  return { dur, pose, frame, fit };
}

// The small things only one or two shortcuts do.
const FX = {
  // The screen flashes and becomes a small picture in the corner.
  shot: ({ t, set, A, from }) => { const v = seg(t, from + 260, from + 800); set('flash', 'opacity', (seg(t, from - 60, from + 40) - seg(t, from + 60, from + 420)).toFixed(2)); const f = set; f('fx', 'opacity', v > 0 ? 1 : 0); if (!A.dataset.copy) { A.dataset.copy = 1; A.parentNode.querySelector('[data-fx]').innerHTML = `<g data-mini><rect x="-10" y="-10" width="296" height="616" rx="40" fill="#fff" stroke="#10161c" stroke-width="10"/><g>${A.innerHTML}</g></g>`; } set('mini', 'transform', `translate(${(18 * v).toFixed(1)} ${(388 * v).toFixed(1)}) scale(${mix(1, 0.32, v).toFixed(3)})`); },
  // It rings until it is pressed.
  hush: ({ t, set, $, g }) => { const on = t < START + 60; set('body', 'transform', on ? `rotate(${((t % 1100) < 720 ? Math.sin(t / 28) * 2 : 0).toFixed(2)} 138 250)` : ''); $('out').innerHTML = on ? [0, 1].map((i) => { const p = ((t / 1300) + i / 2) % 1; return `<circle cx="138" cy="200" r="${(170 + p * 130).toFixed(0)}" fill="none" stroke="var(--pen)" stroke-width="${(10 - p * 8).toFixed(1)}" opacity="${(0.5 * (1 - p)).toFixed(2)}"/>`; }).join('') : ''; const v = seg(t, g.end, g.end + 350); $('fx').innerHTML = v > 0 ? `<g transform="translate(138 262) scale(${(0.6 + 0.4 * v).toFixed(2)})" opacity="${v.toFixed(2)}"><circle r="46" fill="#fff"/>${icon('belloff', -29, -29, 58, '#10161c')}</g>` : ''; },
  // It rings, then it is turned away.
  refuse: ({ t, set, $ }) => { const on = t < START + 420; set('body', 'transform', on ? `rotate(${((t % 1100) < 720 ? Math.sin(t / 28) * 2 : 0).toFixed(2)} 138 250)` : ''); },
  silent: ({ t, $, g }) => { const v = seg(t, g.end - 200, g.end + 150); $('fx').innerHTML = v > 0 ? `<g transform="translate(138 ${(mix(-30, 66, v)).toFixed(1)})"><rect x="-74" y="-34" width="148" height="68" rx="34" fill="#05050a"/>${icon('belloff', -26, -26, 52, '#ff5a48')}</g>` : ''; },
  siri: ({ t, set, svg, v }) => { set('glow', 'stroke', ['#ff7ab8', '#7ad1ff', '#ffd21f'][Math.floor(t / 260) % 3]); svg.querySelectorAll('[data-voice] rect').forEach((e, i) => { const h = v * (18 + 40 * Math.abs(Math.sin(t / 150 + i))); e.setAttribute('height', h.toFixed(1)); e.setAttribute('y', (460 - h / 2).toFixed(1)); }); },
  pay: ({ t, set, last }) => set('ok', 'opacity', seg(t, last + 100, last + 400).toFixed(2)),
  slideoff: ({ t, set, last }) => set('knob', 'transform', `translate(${(164 * seg(t, last + 200, last + 900)).toFixed(1)} 0)`),
  load: ({ t, set, last }) => set('load', 'd', `M98 330h${(1 + 79 * seg(t, last, last + 1100)).toFixed(0)}`),
  count: ({ t, $, from }) => { const s = clamp((t - from) / 2100), n = 3 - Math.min(2, Math.floor(s * 3)); $('number').textContent = n; $('count').setAttribute('stroke-dasharray', `${(628 * (1 - s)).toFixed(0)} 628`); },
  // One of the open apps goes up and away.
  toss: ({ t, $, g }) => { const v = seg(t, START, START + 620), next = seg(t, g.end, g.end + 400); $('fx').innerHTML = ''; $('b').setAttribute('opacity', 1); $('toss').setAttribute('transform', `translate(34 ${(-24 - 480 * v).toFixed(1)}) ${about(138, 298, 0.62)}`); $('stay').setAttribute('transform', `translate(${(200 * next).toFixed(1)} 0)`); },
  climb: ({ t, set, g }) => set('scroll', 'transform', `translate(0 ${(-700 * (1 - seg(t, g.end, g.end + 700))).toFixed(1)})`),
  fresh: ({ t, set, $, g }) => { const v = seg(t, START, START + 620) - seg(t, g.end + 500, g.end + 850); set('scroll', 'transform', `translate(0 ${(110 * v).toFixed(1)})`); $('fx').innerHTML = v > 0.02 ? `<g opacity="${v.toFixed(2)}" transform="translate(138 92) rotate(${(t / 2.2).toFixed(0)})">${icon('again', -26, -26, 52, 'var(--pen)')}</g>` : ''; },
  lower: ({ t, A, B }) => { B.setAttribute('opacity', 1); const v = seg(t, START + 100, START + 700); A.setAttribute('transform', `translate(0 ${(236 * v).toFixed(1)})`); },
  light: ({ t, set, $, g }) => { const v = seg(t, g.end - 80, g.end + 250); set('torch', 'fill', v > 0.5 ? '#fff' : '#000'); set('torch', 'opacity', v > 0.5 ? 1 : 0.5); if (v > 0.5 !== !!$('torchsign').dataset.on) { if (v > 0.5) $('torchsign').dataset.on = 1; else delete $('torchsign').dataset.on; $('torchsign').innerHTML = icon('torch', 36, 508, 32, v > 0.5 ? '#10161c' : '#fff'); } $('out').innerHTML = v > 0 ? `<circle cx="60" cy="70" r="${(200 * v).toFixed(0)}" fill="var(--pop)" opacity=".55"/><circle cx="60" cy="70" r="${(140 * v).toFixed(0)}" fill="var(--pop)"/>` : ''; },
  snap: ({ t, set, g }) => { const v = seg(t, g.end, g.end + 420); set('flash', 'opacity', (seg(t, g.end - 60, g.end) - seg(t, g.end, g.end + 260)).toFixed(2)); set('shot', 'fill', v > 0 ? '#8fd2fb' : '#fff'); set('shot', 'opacity', v > 0 ? 1 : 0.18); set('shot', 'transform', v > 0 && v < 1 ? about(49, 507, 1 + 0.5 * (1 - v)) : ''); },
  film: ({ t, set, $ }) => { const v = seg(t, START + 250, START + 500); set('dot', 'fill', v > 0.5 ? '#e3342f' : '#fff'); set('dot', 'r', mix(28, 20, v)); set('friend', 'transform', `translate(${(v * 16 * Math.sin(t / 240)).toFixed(1)} 0)`); $('fx').innerHTML = v > 0 ? `<g opacity="${v.toFixed(2)}"><rect x="92" y="78" width="92" height="34" rx="17" fill="#e3342f"/><circle cx="112" cy="95" r="${(t % 800) < 400 ? 7 : 5}" fill="#fff"/><text x="154" y="102" text-anchor="middle" font-size="20" font-weight="750" fill="#fff">0:0${Math.min(9, Math.max(0, Math.floor((t - START) / 700)))}</text></g>` : ''; },
  burst: ({ t, set, $, g }) => { const [x] = g.at(t), k = Math.max(0, Math.min(14, Math.floor((t - START - 350) / 110))), on = t > START && t < g.end + 60; set('dot', 'cx', on ? x : 138); set('friend', 'transform', `translate(${(on ? 34 * Math.sin(t / 170) : 0).toFixed(1)} ${(on ? -30 * Math.abs(Math.sin(t / 170)) : 0).toFixed(1)})`); $('fx').innerHTML = k ? `<g><circle cx="214" cy="507" r="28" fill="#ffd21f"/><text x="214" y="517" text-anchor="middle" font-size="29" font-weight="800" fill="#10161c">${k}</text></g>` : ''; },
  near: ({ t, set }) => set('view', 'transform', about(138, 330, 1 + 0.75 * seg(t, START, START + 760))),
  wall: ({ t, $, g }) => { const v = seg(t, g.end - 150, g.end + 200, out); $('fx').innerHTML = v > 0 ? `<g transform="translate(108 122) scale(${v.toFixed(2)}) translate(-108 -122)"><rect x="22" y="168" width="206" height="196" rx="22" fill="#fff"/>${['photo', 'person', 'mic', 'bin'].map((n, i) => `${icon(n, 40, 182 + i * 44, 28, i === 3 ? '#c4231c' : '#10161c')}<rect x="82" y="${191 + i * 44}" width="${[104, 84, 116, 72][i]}" height="11" rx="5.500" fill="#10161c" opacity=".5"/>`).join('')}</g>` : ''; },
  // Writing
  caret: ({ t, set, svg, g }) => { const [x, y] = g.at(t), held = t > START + 420 && t < g.end + 80; svg.querySelectorAll('[data-letter]').forEach((e) => e.setAttribute('opacity', held ? 0 : 0.35)); set('up', 'opacity', held ? 0 : 1); const v = seg(t, START + 500, START + 1120); set('caret', 'x', mix(164, 92, v).toFixed(1)); set('caret', 'y', mix(180, 84, v).toFixed(1)); void x; void y; },
  word: ({ t, g, svg }) => svg.querySelectorAll('[data-chosen]').forEach((e, i) => e.setAttribute('opacity', i === 0 ? seg(t, g.end - 60, g.end + 120) * 0.75 : 0)),
  words: ({ t, g, svg }) => svg.querySelectorAll('[data-chosen]').forEach((e) => e.setAttribute('opacity', seg(t, g.end - 60, g.end + 120) * 0.75)),
  stop: ({ t, g, $, set }) => { const v = t > g.end ? 1 : 0; $('more').innerHTML = v ? '<circle cx="169" cy="198" r="7" fill="var(--mark)"/>' : ''; set('caret', 'x', v ? 186 : 164); set('space', 'fill', g.at(t)[2] ? '#8fd2fb' : '#fff'); },
  caps: ({ t, g, set }) => { const v = t > g.end; set('shift', 'fill', v ? '#10161c' : '#fff'); set('up', 'fill', v ? '#fff' : '#10161c'); },
  copy: ({ t, g, svg, $ }) => { svg.querySelectorAll('[data-chosen]').forEach((e, i) => e.setAttribute('opacity', i ? 0 : 0.75)); const v = seg(t, g.end - 100, g.end + 250); $('fx').innerHTML = v > 0 ? `<g opacity="${v.toFixed(2)}" transform="translate(138 ${mix(40, 62, v).toFixed(0)})"><rect x="-60" y="-26" width="120" height="52" rx="26" fill="#10161c"/><rect x="-20" y="-17" width="22" height="27" rx="4" fill="none" stroke="#fff" stroke-width="4"/><rect x="-6" y="-8" width="22" height="27" rx="4" fill="#fff"/></g>` : ''; },
  paste: ({ t, g, $, set }) => { const v = seg(t, g.end - 100, g.end + 250); $('more').innerHTML = v > 0 ? `<g opacity="${v.toFixed(2)}"><rect x="162" y="178" width="80" height="32" rx="6" fill="#5aa9f7" opacity=".6"/><rect x="167" y="188" width="70" height="12" rx="6" fill="var(--si)" opacity=".7"/></g>` : ''; set('caret', 'x', mix(164, 246, v).toFixed(0)); },
  undo: ({ t, g, $, set }) => { const v = 1 - seg(t, g.end, g.end + 250); $('more').innerHTML = `<g opacity="${v.toFixed(2)}"><rect x="30" y="220" width="96" height="12" rx="6" fill="var(--mark)"/><rect x="138" y="220" width="60" height="12" rx="6" fill="var(--mark)"/></g>`; set('caret', 'x', v > 0.5 ? 204 : 164); set('caret', 'y', v > 0.5 ? 212 : 180); $('fx').innerHTML = v < 1 ? `<g opacity="${(1 - v).toFixed(2)}" transform="translate(138 56)"><rect x="-46" y="-26" width="92" height="52" rx="26" fill="#10161c"/><g transform="scale(-1 1)">${icon('again', -17, -17, 34, '#fff')}</g></g>` : ''; },
  letters: ({ t, g, $, set }) => { const v = seg(t, START + 380, START + 600) - seg(t, g.end + 60, g.end + 220); $('more').innerHTML = t > g.end + 60 ? '<text x="166" y="202" font-size="30" font-weight="650" fill="var(--si)">è</text>' : ''; set('caret', 'x', t > g.end + 60 ? 188 : 164); $('fx').innerHTML = v > 0 ? `<g opacity="${v.toFixed(2)}"><rect x="22" y="312" width="172" height="58" rx="14" fill="#fff" stroke="#10161c" stroke-width="3"/>${['é', 'è', 'ê', 'ë'].map((c, i) => `${i === 1 && t > g.end - 260 ? '<rect x="68" y="320" width="40" height="42" rx="8" fill="#8fd2fb"/>' : ''}<text x="${47 + i * 41}" y="352" text-anchor="middle" font-size="30" font-weight="650" fill="#10161c">${c}</text>`).join('')}</g>` : ''; },
  // The page shrinks into the corner where the thumb is.
  small: ({ t, A, B }) => { const v = seg(t, START + 100, START + 700); B.setAttribute('opacity', 1); A.setAttribute('transform', `translate(${(96 * v).toFixed(1)} ${(208 * v).toFixed(1)}) scale(${mix(1, 0.65, v).toFixed(3)})`); },
  // It rings until it lies on its face.
  facedown: ({ t, $ }) => { const on = t < START + 300; $('out').innerHTML = on ? [0, 1].map((i) => { const p = ((t / 1300) + i / 2) % 1; return `<circle cx="138" cy="200" r="${(170 + p * 130).toFixed(0)}" fill="none" stroke="var(--pen)" stroke-width="${(10 - p * 8).toFixed(1)}" opacity="${(0.5 * (1 - p)).toFixed(2)}"/>`; }).join('') : ''; },
  // Three taps, and everything is bigger.
  bigger: ({ t, g, A }) => A.setAttribute('transform', about(...g.from, 1 + 0.9 * seg(t, g.end + 40, g.end + 420))),
  // The page is read aloud.
  aloud: ({ t, $, g }) => { const v = seg(t, g.end, g.end + 250), n = Math.floor((t - g.end) / 330); $('fx').innerHTML = v > 0 ? `<rect x="12" y="${282 + Math.min(4, Math.max(0, n)) * 32}" width="252" height="28" rx="8" fill="#ffd21f" opacity=".5"/>` : ''; $('out').innerHTML = v > 0 ? [0, 1, 2].map((i) => { const p = ((t / 1100) + i / 3) % 1; return `<path d="M${W + 20 + p * 20} ${240 - p * 40}q${26 + p * 20} ${40 + p * 40} 0 ${80 + p * 80}" fill="none" stroke="var(--pen)" stroke-width="10" stroke-linecap="round" opacity="${(1 - p).toFixed(2)}"/>`; }).join('') : ''; },
};
// The open apps, side by side, when one of them is thrown out.
S.cards = (c) => `${S.home(c)}${veil(0.5)}<g data-stay><g transform="translate(-158 -24) ${about(138, 298, 0.62)}">${S.other()}</g></g><g data-toss>${S.app()}</g>`;
S.shelf = (c) => `${S.home(c)}${veil(0.5)}<g transform="translate(-158 -24) ${about(138, 298, 0.62)}">${S.other()}</g>`;

// Plays it twice, then rests on the moment that says where the finger goes, as player.js does. wait: how long before the first.
export function run(stage, cut, look, ctx, { still = false, wait = 0, edge = false, onstate = () => {} } = {}) {
  const sc = move(stage, cut, look, ctx, edge);
  let t = 0, last = 0, raf = 0, loops = 0, running = false;
  const halt = () => { running = false; cancelAnimationFrame(raf); };
  const tick = (now) => { if (!running) return; t += Math.min(60, now - last); last = now; if (t >= sc.dur) { loops += 1; if (loops >= 2) { api.rest(); return; } t = 0; } sc.frame(Math.max(0, t)); raf = requestAnimationFrame(tick); };
  const size = globalThis.ResizeObserver && new ResizeObserver(() => sc.fit());
  const api = {
    start(fresh = false) { if (fresh) { t = 0; loops = 0; } if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(tick); onstate('playing'); },
    pause() { halt(); onstate('paused'); },
    rest() { halt(); t = 0; loops = 0; sc.frame(sc.pose); onstate('resting'); },
    seek(ms) { halt(); sc.frame(ms); },
    stop() { halt(); size?.disconnect(); },
    fit: sc.fit, dur: sc.dur, get running() { return running; },
  };
  size?.observe(stage);
  if (still) api.rest(); else { t = -wait; sc.frame(0); api.start(); }
  return api;
}
