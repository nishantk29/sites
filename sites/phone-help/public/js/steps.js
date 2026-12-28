// The screens that most steps share, and how a list of menu names becomes steps with moving pictures.
import { STORIES } from './stories.js';

export const row = (label, ic, color) => [label, ic, color];
export const list = (title, r, at = 2, n = 6) => ['list', { title, rows: Array.from({ length: n }, (_, i) => (i === at ? r : null)) }];
export const page = (title, ...parts) => ['controls', { title, parts }];
export const flip = (label, ic, on) => ({ switch: label, on, icon: ic });
// The colour of a row's picture, as the iPhone's own Settings shows it (iOS 26). The other makers' pages show no colours, so they share these.
const TINTS = { wifi: '#0a7aff', blue: '#0a7aff', sun: '#0a7aff', letters: '#0a7aff', size: '#0a7aff', person: '#0a7aff', lock: '#0a7aff', hand: '#0a7aff', cloud: '#0a7aff', world: '#0a7aff', bars: '#34c759', hotspot: '#34c759', phone: '#34c759', battery: '#34c759', finger: '#34c759', pin: '#34c759', bell: '#ff3b30', siren: '#ff3b30', sound: '#ff2d55', moon: '#5856d6', apps: '#5856d6', photo: '#32ade6', care: '#30b0c7', settings: '#8e8e93', down: '#8e8e93', alarm: '#ff9500', mic: '#ff9500', plane: '#ff9500', bin: '#ff3b30', junk: '#ff3b30' };
export const tint = (ic) => TINTS[ic] || '#8e8e93';
export const rowOf = ([label, ic]) => row(label, ic, tint(ic));

// The short forms used in more.js.
export const tap = (w, ic, note) => ({ kind: 'tap', w, ic, note }); // a row in Settings, or in the app that is open
export const top = (key, ic, note) => ({ kind: 'tap', key, w: ' ', ic, note }); // the first row of Settings when it carries no fixed word, such as your own name
export const on = (w, ic, note) => ({ kind: 'on', w, ic, note });
export const off = (w, ic, note) => ({ kind: 'off', w, ic, note });
export const open = (w, note) => ({ kind: 'open', w, note }); // start an app from the front of the phone
export const press = (w, scene, note) => ({ kind: 'press', w, scene, note }); // a button with this word on it
export const say = (key, scene, note, more) => ({ kind: 'say', key, scene, note, more }); // anything else, in its own words

// Apps with their real look are in apps.js. These have a plain tile: no true picture of them yet.
const LOOKS = [[/safety/i, 'health', '#e3342f'], [/browser/i, 'world', '#2b7de9'], [/digi/i, 'papers', '#6a45d8'], [/smart switch/i, 'swap', '#2b7de9']];
const appOf = (name) => { const [, ic, c] = LOOKS.find(([re]) => re.test(name)) || [0, 'apps', '#2b7de9']; return ['home', { app: [ic, c, name] }]; };

// steps: the short forms above. Out come the player's steps: each knows the screen it starts on and the one that follows.
export function walk(steps) {
  const out = []; let title = null, deep = 0; // title: the page the visitor is on. null: still on the front of the phone
  const pageOf = (s) => (s.kind === 'tap' ? list(title, rowOf([s.w, s.ic], deep), s.key || deep ? 1 : 2) : page(title, ...(deep ? [null, flip(s.w, s.ic, s.kind === 'off')] : [flip(s.w, s.ic, s.kind === 'off'), null, null])));
  steps.forEach((s, i) => {
    const next = steps[i + 1], more = next && ['tap', 'on', 'off'].includes(next.kind), note = s.note;
    if (s.kind === 'say') { out.push({ say: s.key, note, ...s.more, ...picture(s.scene) }); return; }
    if (s.kind === 'press') { out.push({ say: 'do.tap', w: s.w, note, ...picture(s.scene) }); return; }
    if (s.kind === 'open') {
      title = s.w; deep = 0;
      out.push({ say: s.w === 'Settings' ? 'open.settings' : 'open.app', w: s.w, note, on: appOf(s.w), do: 'tap', at: 'app', to: more ? pageOf(next) : list(title, null) }); return;
    }
    if (title === null) { title = 'Settings'; deep = 0; out.push({ say: 'open.settings', on: ['home', {}], do: 'tap', at: 'settings', to: pageOf(s) }); }
    const here = pageOf(s);
    if (s.kind === 'tap') { title = s.w; deep += 1; out.push({ say: s.key || 'do.tap', w: s.key ? undefined : s.w, note, on: here, do: 'tap', at: 'row', to: more ? pageOf(next) : list(title, null) }); return; }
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
