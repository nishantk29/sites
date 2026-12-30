// The drawing parts: the phone, the hand, the small pictures and the screens. Everything is our own simplified SVG, in one
// coordinate system: the glass is 276 by 596, with 0,0 at its top left. A fix is data (fixes.js); it only names these parts.
// To follow a new version of a phone's menus, change the row or label in fixes.js, or one screen here.

import { brush } from './pen.js';
import { DRAWINGS } from './drawings.js';
import { appIcon } from './apps.js';

export const W = 276, H = 596;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// --- Small pictures, on a 24 grid -------------------------------------------------------------------------------------
const L = 'fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"';
const gear = (() => { let d = ''; for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, p = (r, o) => `${(12 + r * Math.cos(a + o)).toFixed(2)} ${(12 + r * Math.sin(a + o)).toFixed(2)}`; d += `${i ? 'L' : 'M'}${p(7.4, -0.27)}L${p(10.4, -0.17)}L${p(10.4, 0.17)}L${p(7.4, 0.27)}`; } return `<path fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round" fill-rule="evenodd" d="${d}Z M12 8.6a3.4 3.4 0 1 0 0 6.8a3.4 3.4 0 1 0 0-6.8Z"/>`; })();
const rays = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M12 2.2v2.6" transform="rotate(${a} 12 12)"/>`).join('');
export const ICONS = {
  settings: gear,
  sound: `<path fill="currentColor" d="M3.5 9.4h3.8L12.6 5v14l-5.3-4.4H3.5z"/><path ${L} d="M15.6 9.2a4.2 4.2 0 0 1 0 5.6M18.2 6.6a8 8 0 0 1 0 10.8"/>`,
  mute: `<path fill="currentColor" d="M3.5 9.4h3.8L12.6 5v14l-5.3-4.4H3.5z"/><path ${L} d="M16 9.5l5 5M21 9.5l-5 5"/>`,
  bell: `<path fill="currentColor" d="M12 3a6 6 0 0 0-6 6v4.2L4.2 16.6h15.6L18 13.2V9a6 6 0 0 0-6-6z"/><path fill="currentColor" d="M9.7 18.4a2.4 2.4 0 0 0 4.6 0z"/>`,
  belloff: `<path fill="currentColor" d="M12 3a6 6 0 0 0-6 6v4.2L4.2 16.6h15.6L18 13.2V9a6 6 0 0 0-6-6z"/><path fill="currentColor" d="M9.7 18.4a2.4 2.4 0 0 0 4.6 0z"/><path d="M4 3l17 18" stroke="var(--cut,#fff)" stroke-width="5"/><path d="M4 3l17 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>`,
  buzz: `<rect x="8" y="4" width="8" height="16" rx="2" fill="currentColor"/><path ${L} d="M4.8 8.5v7M19.2 8.5v7M1.9 10.3v3.4M22.1 10.3v3.4"/>`,
  sun: `<circle cx="12" cy="12" r="4.4" fill="currentColor"/><g ${L}>${rays}</g>`,
  letters: `<path ${L} d="M2.6 18.4L8 5l5.4 13.4M4.6 13.8h6.8"/><path ${L} d="M15.2 18.4l3-7.6 3 7.6M16.2 15.8h4"/>`,
  size: `<path ${L} d="M8.4 19L14.6 4l6.2 15M10.6 14h8M2.4 19l2.9-7 2.9 7M3.3 16.8h4"/>`,
  wifi: `<path ${L} d="M3 9.6a13 13 0 0 1 18 0M6.3 13.2a8.2 8.2 0 0 1 11.4 0"/><circle cx="12" cy="17.4" r="1.9" fill="currentColor"/>`,
  battery: `<rect x="2.6" y="7.4" width="16.4" height="9.2" rx="2.4" ${L}/><path fill="currentColor" d="M5 9.7h8v4.6H5zM20.4 10h1.4v4h-1.4z"/>`,
  moon: `<path fill="currentColor" d="M19.8 14.4A8.4 8.4 0 0 1 9.6 4.2a8.4 8.4 0 1 0 10.2 10.2z"/>`,
  phone: `<path fill="currentColor" d="M7 3.4l3 4.6-2 2.2c1.1 2.4 3 4.4 5.6 5.7l2.3-2 4.6 3-1 3.4c-.3.7-.9 1.1-1.7 1C10.2 20.7 3.3 13.7 2.6 6.200c0-.8.4-1.4 1.1-1.700z"/>`,
  chat: `<path fill="currentColor" d="M4.6 4h14.800A2.6 2.6 0 0 1 22 6.600v8a2.6 2.6 0 0 1-2.6 2.600H11l-5 4v-4H4.600A2.6 2.6 0 0 1 2 14.600v-8A2.6 2.6 0 0 1 4.6 4z"/>`,
  photo: `<rect x="3" y="4.6" width="18" height="14.8" rx="3" ${L}/><path fill="currentColor" d="M5 17l4.6-6 3.4 4 2.2-2.400L19 17zM15.6 7.400a1.5 1.5 0 1 0 .01 0z"/>`,
  bank: `<path fill="currentColor" d="M12 2.600L2.8 7.800v2h18.400v-2zM4.6 11.400h2.800v6H4.600zM10.6 11.400h2.800v6h-2.800zM16.6 11.400h2.800v6h-2.800zM3 19h18v2.400H3z"/>`,
  mic: `<rect x="8.8" y="2.6" width="6.4" height="11.4" rx="3.2" fill="currentColor"/><path ${L} d="M5.6 11.400a6.4 6.4 0 0 0 12.8 0M12 17.800v3.4"/>`,
  clock: `<circle cx="12" cy="12" r="9" ${L}/><path ${L} d="M12 6.800V12l3.6 2.4"/>`,
  person: `<circle cx="12" cy="8" r="4.4" fill="currentColor"/><path fill="currentColor" d="M3.6 21a8.4 8.4 0 0 1 16.8 0z"/>`,
  dots: '<g fill="currentColor"><circle cx="5" cy="12" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="12" r="2.2"/></g>',
  hand: `<path fill="currentColor" d="M8.4 11.600V4.400a1.6 1.6 0 0 1 3.2 0v5.200l6 1.400c1.3.3 2 1.4 1.8 2.700l-.9 5.300a3 3 0 0 1-3 2.500h-3.600c-1 0-1.9-.4-2.5-1.200l-4.2-5.200c-.9-1.2.6-2.6 1.8-1.900z"/>`,
};
export const icon = (name, x, y, size, color = 'currentColor') => `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 24 24" style="color:${color}" overflow="visible">${ICONS[name]}</svg>`;

// --- Words on the glass ------------------------------------------------------------------------------------------------
// ctx: { rtl, say(label) } — say() gives the phone maker's own word in the phone's language.
// Arabic, Hebrew, Burmese, Khmer and the Indian scripts go in as ordinary page text: Safari's engine sets SVG text letter by letter and jumbles
// them (Kannada worst of all).
export const joined = (s) => /[\u0590-\u06ff\u0900-\u0dff\u0e80-\u0eff\u1000-\u109f\u1780-\u17ff]/.test(s);
export const wide = (s) => [...s].reduce((n, c) => n + (c > '\u2e7f' ? 1 : (c >= '\u10d0' && c <= '\u10ff') || (c >= '\u0531' && c <= '\u0587') ? 0.66 : (c >= '\u0b80' && c <= '\u0bff') || (c >= '\u0d00' && c <= '\u0d7f') ? 0.72 : 0.56), 0); // about how many letters' height a word takes across
const lines = (s, max) => { // cut into two or three lines, as even as the words allow
  const n = Math.min(3, Math.ceil((wide(s) * 13) / max));
  for (let room = wide(s) / n; ; room += 0.5) {
    const out = [];
    for (const w of s.replace(/\/(?=\S{6})/g, '/ ').split(' ')) { // a long word may also break after a slash
      const longer = `${out[out.length - 1]} ${w}`;
      if (out.length && wide(longer) <= room) out[out.length - 1] = longer; else out.push(w);
    }
    if (out.length <= n) return out;
  }
};
export const text = (s, x, y, size, { weight = 600, fill = 'var(--si)', anchor = 'start', rtl = false, max = 0, halo = false } = {}) => {
  const est = wide(s) * size;
  const z = max && est > max ? Math.max(12, (size * max) / est) : size;
  if (max && wide(s) * 12 > max && s.includes(' ') && !rtl && !joined(s)) { // too long even at the smallest size: more lines
    const l = lines(s, max), z2 = Math.max(11, Math.min(15, size, max / Math.max(...l.map(wide)))), top = y - size * 0.1 - ((l.length - 1) / 2) * z2 * 1.24;
    return `<text font-size="${z2.toFixed(1)}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${l.map((t, i) => `<tspan x="${x}" y="${(top + i * z2 * 1.24).toFixed(1)}">${esc(t)}</tspan>`).join(' ')}</text>`;
  }
  if (rtl || joined(s)) {
    const w = max || 220, left = anchor === 'middle' ? x - w / 2 : rtl ? x - w : x;
    const rows = max && s.includes(' ') ? Math.min(3, Math.ceil((wide(s) * 13) / max)) : 1, z2 = rows > 1 ? Math.min(15, size) : z; // too long even at the smallest size: more lines
    const [top, high, set] = rows > 1 ? [y - size * 0.35 - (rows * z2 * 1.35) / 2, rows * z2 * 1.35 + 4, 'line-height:1.35;white-space:normal;text-wrap:pretty;'] : [y - z * 1.25, z * 1.9, 'line-height:1.8;white-space:nowrap;'];
    return `<foreignObject x="${left}" y="${top}" width="${w}" height="${high}"><div xmlns="http://www.w3.org/1999/xhtml" dir="${rtl || /[\u0590-\u06ff]/.test(s) ? 'rtl' : 'ltr'}" style="font-size:${z2.toFixed(1)}px;${set}font-weight:${weight};color:${fill};${halo ? 'text-shadow:0 0 4px #1c2440,0 0 2px #1c2440;' : ''}text-align:${anchor === 'middle' ? 'center' : rtl ? 'right' : 'left'}">${esc(s)}</div></foreignObject>`;
  }
  return `<text x="${x}" y="${y}" font-size="${z.toFixed(1)}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
};
const mx = (ctx, x, w = 0) => (ctx.rtl ? W - x - w : x); // the mirrored place of a thing w wide
const bar = (ctx, x, y, w, h = 9, o = 0.16) => `<rect x="${mx(ctx, x, w)}" y="${y}" width="${w}" height="${h}" rx="${h / 2}" fill="var(--si)" opacity="${o}"/>`;
const label = (ctx, s, x, y, size, o = {}) => text(s, ctx.rtl ? W - x : x, y, size, { rtl: ctx.rtl, ...o });

const status = (ctx, light) => `<g fill="${light ? '#fff' : 'var(--si)'}" opacity=".85"><rect x="222" y="18" width="24" height="11" rx="3.5" fill="none" stroke="${light ? '#fff' : 'var(--si)'}" stroke-width="1.6"/><rect x="224.5" y="20.5" width="14" height="6" rx="1.5"/><rect x="247.5" y="21.5" width="2" height="4" rx="1"/></g>`;

export const SWITCH = { iphone: '#34c759', samsung: '#2f7cf6', google: 'var(--on)' }; // a switch that is on
const TILE = { iphone: 9, samsung: 13, google: 18 };
const tile = (ctx, name, x, y, s, color) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${(TILE[ctx.os] * s) / 36}" fill="${color}"/>${icon(name, x + s * 0.17, y + s * 0.17, s * 0.66, '#fff')}`;

// The picture behind the apps: plain, so that the apps are what you see.
export const wallpaper = () => `<rect width="${W}" height="${H}" fill="#285c50"/>`;

// --- Screens. Each returns { svg, at: { name: {x, y} } }: where a finger can go. ------------------------------------------
let uid = 0;
const page = (body) => `<rect width="${W}" height="${H}" fill="var(--sp)"/>${body}`;

export const screens = {
  home(ctx, { mark = 'settings', app } = {}) {
    const id = `w${++uid}`, cell = (i) => [mx(ctx, 26 + (i % 3) * 82, 60), 92 + Math.floor(i / 3) * 104];
    const apps = ['phone', 'messages', 'photos', 'clock', 'settings', 'weather'];
    if (app) { mark = app[2]; if (mark !== 'Settings') { const twin = apps.findIndex((n) => appIcon(n, ctx.os) === appIcon(mark, ctx.os)); if (twin >= 0) apps[twin] = 'settings'; } apps[4] = mark; }
    const [gx, gy] = cell(Math.max(0, apps.indexOf(mark)));
    return { svg: wallpaper(id) + status(ctx, true) + apps.map((n, i) => { const [x, y] = cell(i), icon1 = appIcon(n, ctx.os); return `<g>${icon1 ? `<g transform="translate(${x + 30} ${y + 30})">${icon1}</g>` : tile(ctx, app[0], x, y, 60, app[1])}${n === mark ? '' : `<rect x="${x + 12}" y="${y + 69}" width="36" height="7" rx="3.5" fill="#fff" opacity=".6"/>`}</g>`; }).join('')
      + (mark ? text(ctx.say(app?.[2] || { phone: 'Phone' }[mark] || 'Settings'), gx + 30, gy + 80, 16, { anchor: 'middle', fill: '#fff', weight: 700, rtl: ctx.rtl, max: 92, halo: true }).replace('<text ', '<text stroke="#1c2440" stroke-width="4" stroke-linejoin="round" paint-order="stroke" ') : ''), at: { settings: { x: gx + 46, y: gy + 38, ring: [gx + 30, gy + 40, 54, 62] }, app: { x: gx + 46, y: gy + 38, ring: [gx + 30, gy + 40, 54, 62] } } };
  },
  // rows: ['Label', icon, colour] or null for a row that doesn't matter here (drawn as a quiet bar).
  list(ctx, { title, rows }) {
    const at = {};
    const body = rows.map((r, i) => {
      const y = 104 + i * 64;
      if (!r) return `<rect x="${mx(ctx, 20, 36)}" y="${y}" width="36" height="36" rx="${TILE[ctx.os]}" fill="var(--si)" opacity=".13"/>${bar(ctx, 70, y + 13, 86 + ((i * 47) % 60), 10)}`;
      at.row = { x: ctx.rtl ? 34 : 250, y: y + 34, ring: [138, y + 18, 134, 40] };
      return `<rect data-hit x="8" y="${y - 12}" width="${W - 16}" height="60" rx="14" fill="var(--hit)" opacity="0"/>${r[1] ? `<g>${appIcon(r[0], ctx.os) ? `<g transform="translate(${mx(ctx, 20, 36) + 18} ${y + 18}) scale(.6)">${appIcon(r[0], ctx.os)}</g>` : tile(ctx, r[1], mx(ctx, 20, 36), y, 36, r[2])}</g>` : ''}${r[0] === ' ' ? bar(ctx, 70, y + 11, 118, 14, 0.5) : label(ctx, ctx.say(r[0]), r[1] ? 70 : 24, y + 25, 19, { max: r[1] ? 180 : 226 })}`;
    }).join('');
    return { svg: page(status(ctx) + (title === ' ' ? bar(ctx, 20, 60, 120, 18, 0.5) : label(ctx, ctx.say(title), 20, 78, 26, { weight: 750, max: 196 })) + body), at };
  },
  // Calls that came in. The marked one is from a number nobody knows.
  calls(ctx, { title = 'Recents', stage = 0 }) {
    const y = 104, at = { row: { x: ctx.rtl ? 60 : 226, y: y + 88 }, block: { x: 200, y: 462 } };
    const list = [0, 1, 2, 3, 4].map((i) => { const yy = y + i * 72, odd = i === 1; return `${odd ? `<rect data-hit x="8" y="${yy - 10}" width="${W - 16}" height="66" rx="16" fill="var(--hit)" opacity="0"/>` : ''}<circle cx="${mx(ctx, 42)}" cy="${yy + 22}" r="22" fill="${odd ? '#e3342f' : 'var(--si)'}" opacity="${odd ? 1 : 0.16}"/>${odd ? icon('person', mx(ctx, 28, 28), yy + 8, 28, '#fff') + `<g fill="var(--si)">${[...Array(9)].map((_, n) => `<rect x="${mx(ctx, 78 + n * 15, 10)}" y="${yy + 14}" width="10" height="15" rx="3"/>`).join('')}</g>` : bar(ctx, 78, yy + 10, 90 + ((i * 37) % 50), 10) + bar(ctx, 78, yy + 28, 56, 8, 0.1)}`; }).join('');
    const one = `<circle cx="138" cy="150" r="46" fill="#e3342f"/>${icon('person', 108, 120, 60, '#fff')}<g fill="var(--si)">${[...Array(9)].map((_, n) => `<rect x="${61 + n * 17.5}" y="218" width="13" height="19" rx="3.500"/>`).join('')}</g>${bar(ctx, 24, 280, 160)}${bar(ctx, 24, 316, 200)}${bar(ctx, 24, 352, 130)}<rect data-hit x="14" y="428" width="248" height="62" rx="16" fill="var(--hit)" opacity="0"/>${icon('stop', mx(ctx, 26, 30), 444, 30, '#c4231c')}${label(ctx, ctx.say(title), 66, 466, 19, { max: 186, fill: 'var(--no)' })}`;
    return { svg: page(status(ctx) + (stage ? one : label(ctx, ctx.say(title), 20, 78, 26, { weight: 750, max: 196 }) + list)), at };
  },
  // The menu for switching off and on again: a slider on iPhone, round buttons elsewhere.
  powermenu(ctx) {
    const slide = ctx.os === 'iphone', x = 138, y = 236;
    return { svg: `${screens.home(ctx, { mark: '' }).svg}<rect width="${W}" height="${H}" fill="#0c0a22" opacity=".82"/>` + (slide
      ? `<rect x="24" y="96" width="228" height="68" rx="34" fill="#fff" opacity=".24"/><g fill="#fff" opacity=".6"><path d="M116 118l12 12-12 12M146 118l12 12-12 12M176 118l12 12-12 12" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></g><g data-knobs><circle cx="58" cy="130" r="29" fill="#fff"/>${icon('power', 41, 113, 34, '#e3342f')}</g>`
      : `<circle cx="138" cy="120" r="38" fill="#fff" opacity=".25"/>${icon('power', 118, 100, 40, '#fff')}<circle data-again cx="${x}" cy="${y}" r="42" fill="#1fa463"/>${icon('again', x - 22, y - 22, 44, '#fff')}${text(ctx.say('Restart'), x, y + 70, 20, { anchor: 'middle', fill: '#fff', weight: 700, rtl: ctx.rtl })}`)
      + `<g data-off opacity="0"><rect width="${W}" height="${H}" fill="#05050a"/><g data-logo opacity="0" fill="none" stroke="#fff" stroke-linecap="round"><circle cx="138" cy="200" r="34" stroke-width="7"/><circle cx="138" cy="200" r="9" fill="#fff" stroke="none"/><path d="M98 290h80" stroke-width="6" opacity=".3"/><path data-load d="M98 290h1" stroke-width="6"/></g></g><g data-back opacity="0">${screens.home(ctx, { mark: '' }).svg}</g>`,
    at: { again: { x: x + 6, y: y + 6 }, knob: { x0: 58, x1: 218, y: 130 } } };
  },
  story(ctx, { inner }) { return { svg: inner ? inner(ctx) : '', at: {} }; },
  // A page of switches and sliders. parts: { switch: 'Label', on }, { slider: 'Label', v, icon }, { choice: [...], pick }, null
  controls(ctx, { title, parts }) {
    const at = {}; let y = 108, svg = '';
    for (const p of parts) {
      if (!p) { svg += bar(ctx, 20, y + 6, 150, 10) + bar(ctx, 20, y + 26, 96, 8, 0.1); y += 62; continue; }
      if (p.switch) {
        const x = mx(ctx, 204, 54);
        svg += `<g>${p.icon ? icon(p.icon, mx(ctx, 20, 26), y + 4, 26, 'var(--si)') : ''}${label(ctx, ctx.say(p.switch), p.icon ? 56 : 20, y + 25, 19, { max: 130 })}<rect data-track x="${x}" y="${y + 1}" width="54" height="32" rx="16" fill="${p.on ? SWITCH[ctx.os] : 'var(--off)'}"/><circle data-knob cx="${x + (p.on !== ctx.rtl ? 38 : 16)}" cy="${y + 17}" r="13" fill="#fff"/></g>`;
        at.switch = { on: !!p.on, x: x + 27, y: y + 20, ring: [x + 27, y + 17, 46, 34], from: x + (p.on !== ctx.rtl ? 38 : 16), to: x + (p.on !== ctx.rtl ? 16 : 38) }; y += 76;
      }
      if (p.slider) {
        const x0 = ctx.rtl ? W - 56 : 56, x1 = ctx.rtl ? 40 : W - 40, kx = x0 + (x1 - x0) * p.v;
        svg += `${label(ctx, ctx.say(p.slider), 20, y + 18, 19, { max: 230 })}${icon(p.icon || 'sound', mx(ctx, 18, 26), y + 39, 26, 'var(--si)')}<path d="M${x0} ${y + 52}H${x1}" stroke="var(--off)" stroke-width="9" stroke-linecap="round"/><path data-fill d="M${x0} ${y + 52}H${kx}" stroke="var(--on)" stroke-width="9" stroke-linecap="round"/><circle data-dot cx="${kx}" cy="${y + 52}" r="14" fill="#fff" stroke="var(--on)" stroke-width="3"/>`;
        at.slider = { x0, x1, y: y + 52, v: p.v }; y += 96;
      }
      if (p.choice) {
        p.choice.forEach(([lab, ic], i) => {
          const yy = y + i * 60, on = i === p.pick, cx = ctx.rtl ? W - 36 : 36;
          svg += `<g data-choice="${i}"><circle cx="${cx}" cy="${yy + 18}" r="13" fill="none" stroke="${on ? 'var(--on)' : 'var(--off)'}" stroke-width="3" data-ring="${i}"/><circle cx="${cx}" cy="${yy + 18}" r="7" fill="var(--on)" opacity="${on ? 1 : 0}" data-pip="${i}"/>${icon(ic, mx(ctx, 62, 28), yy + 4, 28, 'var(--si)')}${label(ctx, ctx.say(lab), 102, yy + 25, 19, { max: 150 })}</g>`;
          at[`choice${i}`] = { x: ctx.rtl ? 64 : 226, y: yy + 24, ring: [138, yy + 18, 134, 34] };
        });
        y += p.choice.length * 60 + 16;
      }
    }
    return { svg: page(status(ctx) + label(ctx, ctx.say(title), 20, 78, 26, { weight: 750, max: 196 }) + svg), at };
  },
  // The letter-size slider under words that grow with it.
  letters(ctx, { title, v = 0.08, y = 330 }) { // y: the height of the slider. The words end above it.
    const x0 = ctx.rtl ? W - 44 : 44, x1 = ctx.rtl ? 44 : W - 44, high = y < 330 ? 58 : 100;
    return { svg: page(status(ctx) + label(ctx, ctx.say(title), 20, 78, 26, { weight: 750, max: 196 }) + `<foreignObject x="18" y="${high}" width="${W - 36}" height="${y - 40 - high}"><div xmlns="http://www.w3.org/1999/xhtml" data-sample style="font-size:11px;line-height:1.3;font-weight:600;color:var(--si);overflow-wrap:break-word" dir="${ctx.uiRtl ? 'rtl' : 'ltr'}">${esc(ctx.sample)}</div></foreignObject>
      <path d="M${x0} ${y}H${x1}" stroke="var(--off)" stroke-width="9" stroke-linecap="round"/><path data-fill d="M${x0} ${y}H${x0 + (x1 - x0) * v}" stroke="var(--on)" stroke-width="9" stroke-linecap="round"/><circle data-dot cx="${x0 + (x1 - x0) * v}" cy="${y}" r="15" fill="#fff" stroke="var(--on)" stroke-width="3"/>${text('A', x0, y + 46, 15, { anchor: 'middle' })}${text('A', x1, y + 50, 30, { anchor: 'middle' })}`), at: { slider: { x0, x1, y, v } } };
  },
  // The panel that comes down from the top, over a screen that is too dark.
  panel(ctx, { open = 1, twice = false, tile: want = '', veil = !want } = {}) {
    const id = `p${++uid}`, tall = ctx.os === 'iphone';
    const bx = mx(ctx, 172, 70), y0 = 292, y1 = 118;
    const quick = tall
      ? `<rect x="${mx(ctx, 24, 132)}" y="98" width="132" height="132" rx="30" fill="#fff" opacity=".2"/>${[['wifi', 0], ['phone', 1], ['moon', 2], [want || 'battery', 3]].map(([n, i]) => { const x = mx(ctx, 24, 132) + 14 + (i % 2) * 56, y = 112 + Math.floor(i / 2) * 56; return `<circle cx="${x + 24}" cy="${y + 24}" r="23" ${want && i === 3 ? 'data-tile ' : ''}fill="${i === 0 ? '#2b7de9' : 'rgba(255,255,255,.22)'}"/>${icon(n, x + 11, y + 11, 26, '#fff')}`; }).join('')}<rect x="${mx(ctx, 24, 132)}" y="246" width="132" height="62" rx="26" fill="#fff" opacity=".2"/>
         <g><rect x="${bx}" y="98" width="70" height="210" rx="26" fill="#fff" opacity=".24"/><clipPath id="${id}c"><rect x="${bx}" y="98" width="70" height="210" rx="26"/></clipPath><rect data-tall clip-path="url(#${id}c)" x="${bx}" y="268" width="70" height="60" fill="#fff"/>${icon('sun', bx + 19, 262, 32, '#ef8f00')}</g>`
      : `${[0, 1, 2, 3].map((i) => `<rect x="${20 + (i % 2) * 122}" y="${190 + Math.floor(i / 2) * 74}" width="114" height="62" rx="${ctx.os === 'samsung' ? 24 : 31}" ${want && i === 1 ? 'data-tile ' : ''}fill="${i ? 'rgba(255,255,255,.2)' : '#2b7de9'}"/>${icon(['wifi', want || 'moon', 'bell', 'battery'][i], 32 + (i % 2) * 122, 206 + Math.floor(i / 2) * 74, 30, '#fff')}<rect x="${70 + (i % 2) * 122}" y="${217 + Math.floor(i / 2) * 74}" width="44" height="8" rx="4" fill="#fff" opacity=".5"/>`).join('')}
         <g><rect x="20" y="112" width="236" height="52" rx="26" fill="#fff" opacity=".24"/><clipPath id="${id}c"><rect x="20" y="112" width="236" height="52" rx="26"/></clipPath><rect data-wide clip-path="url(#${id}c)" x="${ctx.rtl ? 256 - 56 : 20}" y="112" width="56" height="52" fill="#fff"/>${icon('sun', mx(ctx, 32, 32), 122, 32, '#ef8f00')}</g>`;
    return { svg: `${screens.home(ctx, { mark: '' }).svg}<g data-panel transform="translate(0 ${open ? 0 : -H})"><rect width="${W}" height="${H}" fill="#171532" opacity=".82"/>${status(ctx, true)}${quick}</g><rect data-shade width="${W}" height="${H}" fill="#04030d" opacity="${veil ? 0.74 : 0}" style="pointer-events:none"/>`,
      at: { tile: tall ? { x: mx(ctx, 24, 132) + 100, y: 198 } : { x: 210, y: 224 }, corner: { x: mx(ctx, 232), y: 14 }, top: { x: 150, y: 14 }, tall: { x: bx + 40, y0, y1 }, wide: { x0: ctx.rtl ? 256 - 40 : 60, x1: ctx.rtl ? 40 : 238, y: 144 } }, twice };
  },
  // Android's sound bar, which comes in at the side when a volume button is pressed.
  volume(ctx, { stage }) {
    const base = screens.home(ctx, { mark: '' }).svg, x = 196, at = { mode: { x: x + 30, y: 126 }, more: { x: x + 30, y: 372 } };
    const pill = `<g data-pill><rect x="${x}" y="96" width="60" height="306" rx="30" fill="var(--sp)"/><circle data-modebg cx="${x + 30}" cy="126" r="22" fill="var(--hit)"/><g data-mode>${icon(stage === 'more' ? 'bell' : 'buzz', x + 16, 112, 28, 'var(--si)')}</g><rect x="${x + 17}" y="162" width="26" height="184" rx="13" fill="var(--off)"/><rect x="${x + 17}" y="250" width="26" height="96" rx="13" fill="var(--on)"/>${icon('dots', x + 18, 360, 24, 'var(--si)')}</g>`;
    const pick = [['Ring', 'bell'], ['Vibrate', 'buzz'], ['Mute', 'belloff']];
    const menu = `<g data-menu opacity="0"><rect x="20" y="96" width="166" height="186" rx="26" fill="var(--sp)"/>${pick.map(([l, ic], i) => `${i ? '' : `<rect data-first x="28" y="104" width="150" height="54" rx="20" fill="var(--hit)" opacity="0"/>`}${icon(ic, ctx.rtl ? 144 : 38, 117 + i * 58, 28, 'var(--si)')}${text(ctx.say(l), ctx.rtl ? 134 : 78, 138 + i * 58, 18, { rtl: ctx.rtl, max: 96 })}`).join('')}</g>`;
    const sl = (l, y, v, me) => { const x0 = ctx.rtl ? W - 56 : 56, x1 = ctx.rtl ? 44 : W - 44, k = x0 + (x1 - x0) * v; return `${label(ctx, l, 26, y, 18, { max: 220 })}${icon(me ? 'bell' : 'sound', mx(ctx, 20, 26), y + 17, 26, 'var(--si)')}<path d="M${x0} ${y + 30}H${x1}" stroke="var(--off)" stroke-width="10" stroke-linecap="round"/><path ${me ? 'data-fill' : ''} d="M${x0} ${y + 30}H${k}" stroke="var(--on)" stroke-width="10" stroke-linecap="round"/><circle ${me ? 'data-dot' : ''} cx="${k}" cy="${y + 30}" r="${me ? 14 : 10}" fill="#fff" stroke="var(--on)" stroke-width="3"/>`; };
    const sheet = `<g data-sheet transform="translate(0 ${H})"><rect y="150" width="${W}" height="460" rx="30" fill="var(--sp)"/><rect x="118" y="164" width="40" height="5" rx="2.5" fill="var(--si)" opacity=".3"/>${sl(ctx.say('Ring volume'), 214, 0.06, true)}<g opacity=".35">${sl('', 290, 0.5)}${sl('', 350, 0.4)}</g></g>`;
    const x0 = ctx.rtl ? W - 56 : 56, x1 = ctx.rtl ? 44 : W - 44;
    return { svg: base + `<rect width="${W}" height="${H}" fill="#0c0a22" opacity=".35"/>` + pill + menu + sheet, at: { ...at, first: { x: 110, y: 134 }, slider: { x0, x1, y: 244, v: 0.06 } } };
  },
  // Stuck: one app that never finishes, then black, then the phone starting.
  stuck(ctx) {
    return { svg: `<rect width="${W}" height="${H}" fill="var(--sp)"/>${status(ctx)}<rect x="20" y="52" width="150" height="18" rx="9" fill="var(--si)" opacity=".2"/><rect x="20" y="92" width="236" height="150" rx="18" fill="#7fc9d6"/><path d="M20 224l60-62 44 42 36-30 96 62v6H20z" fill="#2f8a9b"/>${bar(ctx, 20, 262, 200)}${bar(ctx, 20, 284, 160)}${bar(ctx, 20, 306, 184)}
      <g data-spin transform="translate(138 206)">${[...Array(10)].map((_, i) => `<rect x="-4.5" y="-42" width="9" height="20" rx="4.5" fill="#fff" stroke="#17324a" stroke-width="2" transform="rotate(${i * 36})" opacity="${0.25 + i * 0.075}"/>`).join('')}</g>
      <g data-off opacity="0"><rect width="${W}" height="${H}" fill="#05050a"/><g data-logo opacity="0" fill="none" stroke="#fff" stroke-linecap="round"><circle cx="138" cy="200" r="34" stroke-width="7"/><circle cx="138" cy="200" r="9" fill="#fff" stroke="none"/><path d="M98 290h80" stroke-width="6" opacity=".3"/><path data-load d="M98 290h1" stroke-width="6"/></g></g><g data-back opacity="0">${screens.home(ctx, { mark: '' }).svg}</g>`,
    at: { mid: { x: 150, y: 220 } } };
  },
  // The lesson: a call from someone who says they are the bank.
  call(ctx, { asks, friend = false } = {}) {
    const code = [0, 1, 2, 3].map((i) => `<circle cx="${92 + i * 26}" cy="272" r="7" fill="#10161c"/>`).join('');
    return { svg: `<rect width="${W}" height="${H}" fill="#285c50"/>${status(ctx, true)}
      <circle cx="138" cy="122" r="54" fill="#fff" opacity=".12"/><g data-face><circle cx="138" cy="122" r="44" fill="#fff"/>${icon(friend ? 'person' : 'bank', 112, 96, 52, '#10161c')}</g><circle data-wave cx="138" cy="122" r="54" fill="none" stroke="#fff" stroke-width="3" opacity="0"/>
      <g data-ask opacity="${asks ? 1 : 0}"><path d="M66 224h144a26 26 0 0 1 26 26v44a26 26 0 0 1-26 26H66a26 26 0 0 1-26-26v-44a26 26 0 0 1 26-26h54l18-24 18 24z" fill="#fff"/>${code}<g data-clock transform="translate(214 230)"><circle r="22" fill="#ffb81c"/><path d="M0 0V-12" stroke="#231200" stroke-width="4" stroke-linecap="round" data-hand1/><path d="M0 0H9" stroke="#231200" stroke-width="4" stroke-linecap="round"/></g></g>
      ${friend ? `<circle cx="200" cy="420" r="38" fill="#1fa463"/>${icon('phone', 181, 401, 38, '#fff')}` : ''}<g data-end${friend ? ' transform="translate(-62 0)"' : ''}><circle cx="138" cy="420" r="38" fill="#e3342f"/><g transform="rotate(135 138 420)">${icon('phone', 119, 401, 38, '#fff')}</g></g><g data-over opacity="0"><rect width="${W}" height="${H}" fill="#0f5c43"/><path data-tick d="M94 218l32 32 58-66" fill="none" stroke="#fff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/></g>`, at: { end: { x: 142, y: 426, ring: [138, 420, 54, 54] } } };
  },
  // Money leaves the moment the secret number goes in.
  pay(ctx) {
    return { svg: page(`${status(ctx)}<g transform="translate(138 120)">${icon('bank', -34, -34, 68, 'var(--si)')}</g><g data-dots>${[0, 1, 2, 3].map((i) => `<circle data-pin="${i}" cx="${84 + i * 36}" cy="204" r="9" fill="none" stroke="var(--si)" stroke-width="3"/>`).join('')}</g>${[...Array(9)].map((_, i) => `<circle cx="${64 + (i % 3) * 74}" cy="${272 + Math.floor(i / 3) * 62}" r="24" fill="var(--si)" opacity=".1"/><circle cx="${64 + (i % 3) * 74}" cy="${272 + Math.floor(i / 3) * 62}" r="4" fill="var(--si)" opacity=".5"/>`).join('')}`), at: { key: { x: 142, y: 338 } } };
  },
  card() { return { svg: '', at: {} }; },
  chat(ctx) {
    return { svg: page(`${status(ctx)}<g data-q opacity="0"><rect x="${mx(ctx, 74, 184)}" y="76" width="184" height="84" rx="24" fill="#0e7c5a"/>${icon('phone', mx(ctx, 92, 34), 101, 34, '#fff')}<g fill="#fff"><rect x="${mx(ctx, 140, 96)}" y="102" width="96" height="9" rx="4.5"/><rect x="${mx(ctx, 140, 64)}" y="124" width="64" height="9" rx="4.5"/></g></g>
      <g data-a>${[0, 1, 2].map((i) => `<g data-line="${i}" opacity="0"><circle cx="${mx(ctx, 38)}" cy="${204 + i * 48}" r="16" fill="#ffb81c"/>${text(String(i + 1), mx(ctx, 38), 211 + i * 48, 19, { anchor: 'middle', fill: '#231200', weight: 800 })}<rect x="${mx(ctx, 66, 150 - i * 22)}" y="${199 + i * 48}" width="${150 - i * 22}" height="11" rx="5.5" fill="var(--si)" opacity=".3"/></g>`).join('')}</g>
      <rect x="16" y="372" width="244" height="58" rx="29" fill="var(--si)" opacity=".08"/><circle data-micbg cx="${mx(ctx, 230)}" cy="401" r="25" fill="#0e7c5a"/>${icon('mic', mx(ctx, 230) - 14, 387, 28, '#fff')}<circle data-pulse cx="${mx(ctx, 230)}" cy="401" r="25" fill="none" stroke="#0e7c5a" stroke-width="4" opacity="0"/>`), at: { mic: { x: mx(ctx, 230) + 4, y: 408 } } };
  },
};

// --- The phone itself ----------------------------------------------------------------------------------------------------
// Buttons by maker, on the outside of the body: [side, y, height, name].
export const BUTTONS = {
  iphone: [['l', 150, 48, 'up'], ['l', 210, 48, 'down'], ['l', 104, 26, 'mode'], ['r', 176, 78, 'power']],
  samsung: [['r', 128, 92, 'long'], ['r', 244, 52, 'power']],
  google: [['r', 128, 92, 'long'], ['r', 244, 52, 'power']],
};
// The outside of the phone: a rounded shape 12 wider than the glass, drawn by hand, so not quite true.
function body(r, o = 12) {
  const at = [[W + o - r, r - o, -90], [W + o - r, H + o - r, 0], [r - o, H + o - r, 90], [r - o, r - o, 180]];
  const p = at.flatMap(([x, y, a]) => [0, 15, 30, 45, 60, 75, 90].map((d) => { const v = ((a + d) * Math.PI) / 180; return `${(x + Math.cos(v) * r + Math.sin(y / 90) * 1.5).toFixed(1)} ${(y + Math.sin(v) * r + Math.sin(x / 70 + 1) * 1.5).toFixed(1)}`; }));
  return `M${p.join('L')}Z`;
}
export function phone(ctx, inner, { id = `f${++uid}` } = {}) {
  const r = ctx.os === 'iphone' ? 44 : ctx.os === 'samsung' ? 26 : 36;
  const btn = BUTTONS[ctx.os].map(([s, y, h, n]) => `<rect data-btn="${n}" x="${s === 'l' ? -19 : W + 5}" y="${y}" width="14" height="${h}" rx="3" fill="var(--shell)"/>`).join('');
  const eye = ctx.os === 'iphone' ? '<rect x="97" y="12" width="82" height="23" rx="11.5" fill="#05050a"/>' : '<circle cx="138" cy="23" r="8" fill="#05050a"/>';
  return `<defs><clipPath id="${id}c"><rect width="${W}" height="${H}" rx="${r}"/></clipPath></defs>
  <g data-phone>${btn}<path d="${body(r + 12)}" fill="#10161c" stroke="var(--shell)" stroke-width="4"/><g clip-path="url(#${id}c)" class="glass">${inner}${eye}</g></g>`;
}

// --- The hand. The finger tip is at 0,0 and the finger points up. ------------------------------------------------------------
const SKIN = ['#c98a5e', '#8a5636', '#e3ae84', '#6a3e27'];
export function hand(who = 0, { two = false } = {}) {
  const s = SKIN[who % SKIN.length], line = `4${mix(s)}`;
  const cuff = who % 4 === 0
    ? ['o8--paper -30,372! 118,368! 146,560! -58,560!', 'l8--gold -18,300 46,314 114,298', 'l8--gold -20,322 46,337 116,320', 'l8--gold -22,344 46,360 118,342']
    : ['o9--paper -34,318! 44,328 124,312! 152,560! -62,560!', 'l5 -32,340 44,350 126,334'];
  return `<g class="hand">${brush([
    ...(two ? [`o9${s} 32,30 38,4 58,2 72,24 78,150! 60,200! 34,190!`, `l3#fff 44,28 48,12 58,11 62,26`] : []),
    `o9${s} -20,24 -13,3 1,-2 14,4 21,24 26,118! 44,${two ? 126 : 106} 62,120 66,136! 82,122 98,134 101,152! 116,148 128,164 124,208 110,262 112,350! -12,350! -16,266 -36,228 -64,178 -68,148 -52,136 -36,148 -21,170! -23,96`,
    `l${line} 26,122 28,164`, `l${line} 66,140 67,176`, `l${line} 101,156 101,182`, `l${line} -11,76 1,80 13,75`,
    'l3#fff -11,30 -9,14 1,8 11,15 12,30', ...cuff])}</g>`;
}
// A crease in the skin: the same colour, darker.
function mix(hex) { return `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.55).toString(16).padStart(2, '0')).join('')}`; }

// A bank card, front and back, 300 by 190, drawn from its middle.
const digits = (y) => [0, 1, 2, 3].map((g) => [0, 1, 2, 3].map((i) => `<circle cx="${-116 + g * 64 + i * 12}" cy="${y}" r="4.500" fill="var(--pen)"/>`).join('')).join('');
export const cardFront = () => `${brush(['o9 -150,-94! 150,-96! 151,94! -149,96!', 'o6--gold -122,-46! -70,-47! -69,-4! -121,-3!', 'l4 -122,-25 -70,-26', 'l5 -112,62 -10,61'])}${digits(26)}<g transform="translate(82 -80) scale(.46)">${brush(DRAWINGS.bank)}</g>`;
export const cardBack = () => `${brush(['o9 -150,-94! 150,-96! 151,94! -149,96!', 'f--pen -147,-70! 147,-72! 148,-32! -147,-30!', 'l4 -126,2 -110,-8 -92,4 -74,-7 -56,4 -36,-4'])}<g data-number><rect x="-128" y="34" width="190" height="44" fill="var(--paper)" stroke="var(--mark)" stroke-width="6"/>${icon('phone', -116, 43, 26, 'var(--pen)')}<g fill="var(--pen)">${[...Array(8)].map((_, i) => `<rect x="${-78 + i * 15}" y="50" width="9" height="13" rx="2.5"/>`).join('')}</g></g>`;
