// Things that are not a phone: a plug, a key, a letter. Each is drawn with the brush pen around its own middle, about 100
// wide, so a story (stories.js) can move, turn and grow it. A few have a part that moves by itself (data-level, data-lid).
import { icon, ICONS } from './draw.js';
import { brush } from './pen.js';
import { DRAWINGS } from './drawings.js';

export const big = (name, size, color = INK) => icon(name, -size / 2, -size / 2, size, color);
// One of the drawings, so many units wide, around its middle.
export const ink = (name, size) => `<g transform="translate(${-size / 2} ${-size / 2}) scale(${size / 100})">${brush(DRAWINGS[name])}</g>`;

Object.assign(ICONS, {
  gem: '<path fill="currentColor" d="M12 1.500C13 8 16 11 22.500 12 16 13 13 16 12 22.500 11 16 8 13 1.500 12 8 11 11 8 12 1.500z"/>',
  torch: '<path fill="currentColor" d="M6 2.500h12v3.400H6zM6.600 7.400h10.800L15 12v9.500H9V12z"/><path d="M12 13.500v2.600" stroke="var(--cut,#fff)" stroke-width="1.800" stroke-linecap="round"/>',
  power: '<path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" d="M12 3v8.500M7 6.200a8 8 0 1 0 10 0"/>',
  again: '<path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="M19.500 12a7.500 7.500 0 1 1-2.400-5.500M19.500 2.500v5h-5"/>',
  plane: '<path fill="currentColor" d="M12 2c1 0 1.700 1.200 1.700 2.600v4.600l8 4.800v2.300l-8-2.500v4.300l2.300 1.700V22L12 20.800 8 22v-2.200l2.300-1.700v-4.300l-8 2.500V14l8-4.800V4.600C10.300 3.200 11 2 12 2z"/>',
  bars: '<g fill="currentColor"><rect x="3" y="15" width="3.600" height="6" rx="1"/><rect x="8.200" y="11" width="3.600" height="10" rx="1"/><rect x="13.400" y="7" width="3.600" height="14" rx="1"/><rect x="18.600" y="3" width="3.600" height="18" rx="1"/></g>',
  blue: '<path fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" d="M6.500 7.500l11 9L12 21V3l5.500 4.500-11 9"/>',
  apps: '<g fill="currentColor"><rect x="3" y="3" width="8" height="8" rx="2.200"/><rect x="13" y="3" width="8" height="8" rx="2.200"/><rect x="3" y="13" width="8" height="8" rx="2.200"/><rect x="13" y="13" width="8" height="8" rx="2.200"/></g>',
  globe: '<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c4 3.500 4 14.500 0 18M12 3c-4 3.500-4 14.500 0 18"/></g>',
  box: '<path fill="currentColor" d="M3 4h18v5H3zM4.500 10.500h15V20h-15z"/><path d="M9.500 13.500h5" stroke="var(--cut,#fff)" stroke-width="1.800" stroke-linecap="round"/>',
  stop: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.800"/><path d="M5.800 5.800l12.400 12.400" stroke="currentColor" stroke-width="2.800"/>',
  down: '<path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" d="M12 3.500v11M7 10l5 5 5-5M4.500 20.500h15"/>',
  care: '<path fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" d="M2.500 12.500h4l2.500-6 4.500 12 3-8 1.500 2h3.500"/>',
  lock: '<path fill="currentColor" d="M5 10.500h14a1 1 0 0 1 1 1V20a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 20v-8.500a1 1 0 0 1 1-1z"/><path fill="none" stroke="currentColor" stroke-width="2.600" d="M7.500 11V7.500a4.500 4.500 0 0 1 9 0V11"/>',
  mail: '<path fill="currentColor" d="M2.500 6.200L12 13l9.500-6.800V18A2 2 0 0 1 19.500 20h-15a2 2 0 0 1-2-2zM4 4.200h16L12 10z"/>',
  waves: '<g stroke="currentColor" stroke-width="2.400" stroke-linecap="round"><path d="M4 10v4M8 6.500v11M12 3.500v17M16 6.500v11M20 10v4"/></g>',
  camera: '<path fill="currentColor" fill-rule="evenodd" d="M8.500 4h7l1.500 2.500h3A1.500 1.500 0 0 1 21.500 8v10.500A1.500 1.500 0 0 1 20 20H4a1.500 1.500 0 0 1-1.500-1.500V8A1.500 1.500 0 0 1 4 6.500h3zM12 9a4 4 0 1 0 0 8a4 4 0 0 0 0-8z"/>',
  ear: '<path fill="currentColor" d="M7 4a4 4 0 0 1 4 4v3.500H9V20H6v-8.700A4 4 0 0 1 7 4zM17 4a4 4 0 0 0-4 4v3.500h2V20h3v-8.700A4 4 0 0 0 17 4z"/>',
});

export const props = {
  // Marks
  cross: () => ink('cross', 96),
  tick: () => ink('tick', 100),
  // In the sun, in the hand
  sun: () => ink('sun', 170),
  umbrella: () => brush(['l11 0,-104 0,96 8,118 28,120 46,100', 'o10 -150,0! -110,-74 0,-104 110,-74 150,0! 100,-24 50,0! 0,-24 -50,0! -100,-24', 'l7 0,-104 -46,-60 -50,0', 'l7 0,-104 46,-60 50,0']),
  heat: () => brush(['l11--mark -44,42 -54,20 -34,0 -54,-22 -44,-42', 'l11--mark 0,42 -10,20 10,0 -10,-22 0,-42', 'l11--mark 44,42 34,20 54,0 34,-22 44,-42']),
  // The end of a cable, pointing up, with the cable running down off the picture.
  cable: () => brush(['l15 0,60 20,120 80,150 90,230 90,420', 'o8 -15,4! -15,-24! 15,-24! 15,4!', 'o9 -28,2! 28,0! 27,70! -26,71!']),
  wall: () => brush(['o9 -62,-62! 62,-60! 61,62! -60,63!', '.15 0,-24', '.12 -22,18', '.12 22,18']),
  plug: () => brush(['l14 0,34 -20,84 -70,110 -70,360', 'l12 -20,-46 -20,-84', 'l12 20,-46 20,-84', 'o9 -48,-46! 48,-48! 46,20 26,44 -26,45 -46,20']),
  lamp: (on) => `<circle r="13" fill="${on ? 'var(--good)' : 'var(--paper)'}" stroke="var(--pen)" stroke-width="6"/>`,
  brush: () => brush(['o9 -14,28! 14,28! 18,150 0,168 -18,150', 'o8 -20,4! 20,4! 20,30! -20,30!', 'o8 -18,4! -24,-42! 24,-42! 18,4!', 'l4 -8,0 -11,-36', 'l4 8,0 11,-36']),
  dust: () => brush(['.12 -14,0', '.9 6,-7', '.12 18,5', '.7 0,10']),
  // Battery, standing up, with a level the story can raise.
  battery: () => `${brush(['o8 -22,-92! -22,-110! 22,-111! 22,-92!', 'o12 -56,-94! 56,-95! 57,96! -55,97!'])}<rect data-level x="-38" y="50" width="76" height="28" rx="3" fill="var(--mark)"/>`,
  bolt: () => brush(['o9 14,-56! -34,10! -4,10! -16,58! 34,-12! 4,-10!']),
  clock: () => `${brush(['o9 0,-50 -36,-36 -50,0 -36,36 0,50 36,36 50,0 36,-36'])}<path data-minute d="M0 0V-32" fill="none" stroke="var(--pen)" stroke-width="8" stroke-linecap="round"/>${brush(['l9 -2,0 19,1'])}`,
  zed: () => brush(['l10 -46,30 -12,29! -46,66! -10,65', 'l9 -4,-14 24,-15! -4,14! 24,13', 'l8 30,-50 50,-51! 30,-30! 50,-31']),
  snail: () => ink('snail', 200),
  // Earphones in an open case
  buds: () => `<g data-lid>${brush(['o9 -78,-6! -56,-36 0,-46 56,-36 78,-6!'])}</g>${brush(['o9 -78,2! 78,0! 78,50 44,84 -44,85 -78,50'])}<g data-buds>${brush(['o7 -34,-28 -52,-16 -48,4! -42,34! -28,34! -26,6 -16,-14', 'o7 34,-28 52,-16 48,4! 42,34! 28,34! 26,6 16,-14'])}</g>${brush(['f -74,30! 74,30! 74,50 44,80 -44,80 -74,50', 'l7 -78,30 78,29'])}<circle data-blink cy="58" r="8" fill="var(--good)"/>`,
  // Safety
  key: () => ink('key', 150),
  door: (ic = 'mail') => `${brush(['o11 -54,-84! 54,-86! 55,84! -53,85!'])}<g transform="translate(0 -30)">${ink(ic, 62)}</g>${brush(['.13 26,34', 'l8 26,36 27,54'])}`,
  lock: () => ink('lock', 130),
  eye: () => `${brush(['o9 -76,0! -40,-34 0,-44 40,-34 76,0! 40,34 0,44 -40,34'])}<g data-iris><circle r="25" fill="var(--pen)"/><circle cx="8" cy="-8" r="6" fill="var(--paper)"/></g>`,
  hook: () => brush(['l13 0,-190 0,24 -18,54 -50,54 -68,26 -68,0', 'l11 -68,-2 -88,20', 'l11 -68,-2 -48,14']),
  bin: () => `${brush(['o9 -46,-34! 46,-35! 36,78! -35,79!', 'l7 -18,-12 -14,56', 'l7 0,-12 0,56', 'l7 18,-13 14,56'])}<g data-lid>${brush(['l8 -18,-52 -14,-68 14,-69 18,-53', 'l12 -58,-44 58,-46'])}</g>`,
  parcel: () => ink('parcel', 130),
  shop: () => ink('shop', 140),
  // A paper form from the police or the phone company
  form: () => brush(['o9 -52,-74! 24,-76! 52,-48! 53,74! -51,75!', 'l7 24,-75 26,-48! 52,-48', 'l7 -32,-38 6,-39', 'l7 -32,-14 32,-15', 'l7 -32,10 32,9', 'l7 -32,36 2,35']),
  sim: () => ink('sim', 125),
  pin: () => ink('pin', 150),
  sofa: () => brush(['o12 -140,-64! 140,-68! 142,60! -140,62!', 'o11 -172,-14 -120,-16 -114,30! 114,28! 120,-18 172,-14 172,86! -172,88!', 'l9 0,30 0,86', 'l12 -146,92 -148,112', 'l12 146,90 148,110']),
  // Words as pictures, for a password made of three things
  mango: () => ink('mango', 120),
  train: () => ink('train', 125),
  moon: () => ink('moon', 120),
  // Mail and AI apps
  mail: () => ink('mail', 138),
  letter: () => ink('letter', 160),
  bubble: (inner, left = false) => `${brush([left ? 'o8 -88,-44 0,-50 88,-44 98,0 88,42 0,48 -30,46! -68,76! -66,45! -90,38 -98,0' : 'o8 -88,-44 0,-50 88,-44 98,0 90,38 66,45! 68,76! 30,46! 0,48 -88,42 -98,0'])}${inner}`,
  person: (skin = '#c98a5e', shirt = '') => `${brush([`o9${shirt} -80,260! -80,96 -56,40 0,20 56,40 80,96 80,260!`, `o8${skin} -17,6! 17,6! 18,30 0,42 -18,30`, `o8${skin} 0,-82 -36,-70 -42,-34 -28,0 2,10 30,-2 42,-34 36,-70`, 'f#10161c 4,-92 -40,-80 -50,-28! -36,-46 -26,-58 4,-52 28,-62 40,-28! 50,-40 44,-76', '.7#10161c -14,-32', '.7#10161c 17,-32'])}<path data-mouth d="M-9-12Q2-3 13-12" fill="none" stroke="#10161c" stroke-width="5" stroke-linecap="round"/>`,
  coin: () => ink('coin', 96),
  sound: (c = '--pen') => brush([`l11${c} -22,-28 -10,-14 -8,0 -10,14 -22,28`, `l11${c} 4,-48 24,-24 28,0 24,24 4,48`, `l11${c} 30,-68 58,-34 64,0 58,34 30,68`]),
  tube: () => brush(['o10 -150,-52! 150,-54! 168,-30 172,0 168,30 150,52! -150,53! -168,30 -172,0 -168,-30', 'l8 150,-52 134,-28 130,0 134,28 150,51']),
  planet: () => ink('planet', 116),
  scales: () => ink('scales', 190),
  cup: () => ink('cup', 130),
  house: () => ink('house', 150),
};
