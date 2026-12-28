// The screens that most steps share, and how a list of menu names becomes steps with moving pictures.
import { STORIES } from './stories.js';

export const row = (label, ic, color) => [label, ic, color];
export const list = (title, r, at = 2, n = 6) => ['list', { title, rows: Array.from({ length: n }, (_, i) => (i === at ? r : null)) }];
export const page = (title, ...parts) => ['controls', { title, parts }];
export const flip = (label, ic, on) => ({ switch: label, on, icon: ic });
const COLORS = ['#2b7de9', '#3aa655', '#7a5af0', '#e0457b', '#e88a1a'];
export const rowOf = ([label, ic], i) => row(label, ic, COLORS[(label.length + i) % COLORS.length]);

// The short forms used in more.js.
export const tap = (w, ic, note) => ({ kind: 'tap', w, ic, note }); // a row in Settings, or in the app that is open
export const on = (w, ic, note) => ({ kind: 'on', w, ic, note });
export const off = (w, ic, note) => ({ kind: 'off', w, ic, note });
export const open = (w, note) => ({ kind: 'open', w, note }); // start an app from the front of the phone
export const press = (w, scene, note) => ({ kind: 'press', w, scene, note }); // a button with this word on it
export const say = (key, scene, note) => ({ kind: 'say', key, scene, note }); // anything else, in its own words

// A small picture for each app on the front of the phone. Apps with their real look are in apps.js.
const LOOKS = [[/^Settings/, 'settings', '#6d7480'], [/clock/i, 'clock', '#1d1b3a'], [/photos|gallery/i, 'photo', '#c2418f'], [/whatsapp/i, 'chat', '#1fa463'], [/contacts/i, 'person', '#e88a1a'], [/phone/i, 'phone', '#1fa463'], [/mail/i, 'mail', '#e3342f'], [/maps/i, 'pin', '#0e7c5a'], [/youtube/i, 'play', '#e3342f'], [/camera/i, 'camera', '#454a63'], [/health|safety/i, 'health', '#e3342f'], [/files/i, 'files', '#2b7de9'], [/store/i, 'bag', '#2b7de9'], [/translate/i, 'abc', '#2b7de9'], [/chrome|browser/i, 'world', '#2b7de9'], [/bhim/i, 'rupee', '#0e7c5a'], [/digi/i, 'papers', '#6a45d8'], [/smart switch/i, 'swap', '#2b7de9']];
const appOf = (name) => { const [, ic, c] = LOOKS.find(([re]) => re.test(name)) || [0, 'apps', '#2b7de9']; return ['home', { app: [ic, c, name] }]; };

// steps: the short forms above. Out come the player's steps: each knows the screen it starts on and the one that follows.
export function walk(steps) {
  const out = []; let title = null, deep = 0; // title: the page the visitor is on. null: still on the front of the phone
  const pageOf = (s) => (s.kind === 'tap' ? list(title, rowOf([s.w, s.ic], deep), deep ? 1 : 2) : page(title, ...(deep ? [null, flip(s.w, s.ic, s.kind === 'off')] : [flip(s.w, s.ic, s.kind === 'off'), null, null])));
  steps.forEach((s, i) => {
    const next = steps[i + 1], more = next && ['tap', 'on', 'off'].includes(next.kind), note = s.note;
    if (s.kind === 'say') { out.push({ say: s.key, note, ...picture(s.scene) }); return; }
    if (s.kind === 'press') { out.push({ say: 'do.tap', w: s.w, note, ...picture(s.scene) }); return; }
    if (s.kind === 'open') {
      title = s.w; deep = 0;
      out.push({ say: s.w === 'Settings' ? 'open.settings' : 'open.app', w: s.w, note, on: appOf(s.w), do: 'tap', at: 'app', to: more ? pageOf(next) : list(title, null) }); return;
    }
    if (title === null) { title = 'Settings'; deep = 0; out.push({ say: 'open.settings', on: ['home', {}], do: 'tap', at: 'settings', to: pageOf(s) }); }
    const here = pageOf(s);
    if (s.kind === 'tap') { title = s.w; deep += 1; out.push({ say: 'do.tap', w: s.w, note, on: here, do: 'tap', at: 'row', to: more ? pageOf(next) : list(title, null) }); return; }
    out.push({ say: s.kind === 'on' ? 'do.on' : 'do.off', w: s.w, note, on: here, do: 'switch' }); deep = Math.max(1, deep);
  });
  return out;
}
// Buttons on the side of the phone are drawn by the player; everything else is a small scene in shows.js.
function picture(scene) {
  const [name, arg] = scene.split('|');
  if (name === 'squeeze') return { on: ['home', { mark: '' }], do: 'squeeze', buttons: arg.split(','), to: undefined };
  if (name === 'side') return { on: ['home', { mark: '' }], do: 'side', button: arg };
  return { on: ['story', name[0] === '=' ? STORIES[name.slice(1)] : { show: scene }], do: 'story' };
}
