// Things that are not a phone: a plug, a key, a letter. Each is drawn around its own middle, about 100 wide, in flat shapes,
// so a story (stories.js) can move, turn and grow it.
import { icon, ICONS } from './draw.js';

const INK = '#17162b';
const st = (w = 8, c = INK) => `fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
export const big = (name, size, color = INK) => icon(name, -size / 2, -size / 2, size, color);
const round = (x, y, w, h, r, f) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}"/>`;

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
  cross: () => `<circle r="46" fill="#e3342f"/><path d="M-17-17L17 17M17-17L-17 17" ${st(13, '#fff')}/>`,
  tick: () => `<circle r="46" fill="#0f8a5f"/><path d="M-21 2l14 14 27-31" ${st(13, '#fff')}/>`,
  // In the sun, in the hand
  sun: () => `${[...Array(12)].map((_, i) => `<path d="M0-62V-84" transform="rotate(${i * 30})" ${st(13, '#fff3c9')}/>`).join('')}<circle r="48" fill="#fff3c9"/><circle r="48" fill="#ffc64a" opacity=".55"/>`,
  umbrella: () => `<path d="M0-104V96q0 26 24 26t24-22" ${st(10)}/><path d="M-150 0A150 104 0 0 1 150 0Q125-24 100 0 75-24 50 0 25-24 0 0-25-24-50 0-75-24-100 0-125-24-150 0z" fill="#fff"/><path d="M-50 0Q-46-70 0-104 46-70 50 0 25-24 0 0-25-24-50 0z" fill="#e3342f"/><path d="M-150 0A150 104 0 0 1 0-104Q-90-80-100 0-125-24-150 0zM150 0A150 104 0 0 0 0-104Q90-80 100 0 125-24 150 0z" fill="#e3342f"/><path d="M-100 0Q-90-80 0-104-46-70-50 0-75-24-100 0z" fill="#fff"/><path d="M100 0Q90-80 0-104 46-70 50 0 75-24 100 0z" fill="#fff"/>`,
  heat: () => `<g ${st(11, '#e3342f')}><path d="M-44 40q-20-22 0-42t0-42M0 40q-20-22 0-42t0-42M44 40q-20-22 0-42t0-42"/></g>`,
  // The end of a cable, pointing up, with the cable running down off the picture.
  cable: (c = '#fff') => `<path d="M0 60C0 130 90 120 90 200V420" ${st(16, c)}/>${round(-26, 0, 52, 70, 12, c)}<path d="M8 0h6a12 12 0 0 1 12 12v46a12 12 0 0 1-12 12H8z" fill="${INK}" opacity=".14"/>${round(-15, -24, 30, 26, 4, '#8f96b8')}${round(-8, -18, 16, 6, 3, INK)}`,
  wall: () => `${round(-62, -62, 124, 124, 20, '#fff')}<path d="M62-42v84a20 20 0 0 1-20 20h-84" ${st(5, '#c9cede')}/><g fill="${INK}"><circle cy="-22" r="11"/><circle cx="-22" cy="18" r="9"/><circle cx="22" cy="18" r="9"/></g>`,
  plug: () => `<path d="M0 34C0 100-70 90-70 180V360" ${st(14)}/>${round(-48, -48, 96, 92, 20, INK)}${round(-34, -34, 68, 36, 9, '#34324f')}<path d="M8-24l-16 20h12l-5 15 17-20H4z" fill="#ffc64a"/>`,
  lamp: (on) => `<circle r="13" fill="${on ? '#1fc77e' : '#8f96b8'}"/>`,
  brush: () => `<path d="M-13 26h26L18 150a18 18 0 0 1-36 0z" fill="#2c5be0"/><path d="M4 26h9L18 150a18 18 0 0 1-10 16z" fill="#1d3fa6"/>${round(-20, 4, 40, 26, 6, '#e6b64c')}<path d="M-18 4L-24-42 24-42 18 4z" fill="#fff"/><path d="M-9 2l-4-42M0 2v-42M9 2l4-42" ${st(3, '#c9cede')}/>`,
  dust: () => `<g fill="#8a7a66"><circle cx="-14" r="8"/><circle cx="6" cy="-7" r="6"/><circle cx="18" cy="5" r="8"/><circle cx="0" cy="9" r="5"/></g>`,
  // Battery, standing up, with a level the story can raise.
  battery: () => `${round(-22, -108, 44, 18, 6, '#fff')}${round(-56, -94, 112, 190, 24, '#fff')}${round(-44, -82, 88, 166, 14, INK)}<rect data-level x="-38" y="50" width="76" height="28" rx="9" fill="#e3342f"/>`,
  bolt: () => '<path d="M14-52L-30 8H-4L-14 52 30-10H4z" fill="#ffc64a"/>',
  clock: () => `<circle r="50" fill="#fff"/><circle r="50" fill="none" stroke="${INK}" stroke-width="9"/><path data-minute d="M0 0V-32" ${st(8)}/><path d="M0 0H18" ${st(8)}/>`,
  zed: () => `<g ${st(11, '#fff')}><path d="M-46 30h34l-34 36h34M-4-14h26l-26 28h26M30-50h18l-18 20h18"/></g>`,
  snail: () => `<path d="M-92 52H62q30 0 30-30V-8" ${st(30, '#ffd9a8')}/><circle cx="-14" cy="4" r="56" fill="#b4472f"/><path d="M-14 4a14 14 0 1 1 14 14A30 30 0 1 1 22-22 44 44 0 0 1 0 46" ${st(9, '#ffb08a')}/><path d="M86-14L78-48M98-14l8-34" ${st(8, '#ffd9a8')}/><circle cx="78" cy="-52" r="8" fill="${INK}"/><circle cx="107" cy="-52" r="8" fill="${INK}"/>`,
  // Earphones in an open case
  buds: () => `${round(-68, -58, 136, 90, 14, '#8f96b8')}<path d="M-78-6A78 40 0 0 1 78-6z" fill="#dfe3f2" data-lid/>${round(-78, 0, 156, 84, 34, '#fff')}<g data-buds><g transform="translate(-34 -8)"><circle r="19" fill="#17162b"/>${round(-7, 6, 15, 36, 7, '#17162b')}</g><g transform="translate(34 -8)"><circle r="19" fill="#17162b"/>${round(-8, 6, 15, 36, 7, '#17162b')}</g></g><path d="M-78 34h156v16a34 34 0 0 1-34 34h-88a34 34 0 0 1-34-34z" fill="#fff"/><path d="M67 50a23 23 0 0 1-23 23" ${st(6, '#c9cede')}/><circle data-blink cy="60" r="8" fill="#2b7de9"/>`,
  // Safety
  key: (c = '#ffb81c', d = '#c98500') => `<circle cx="-40" r="34" fill="${c}"/><circle cx="-40" r="13" fill="${INK}"/><path d="M-8-9H82V32H64V12H48V26H32V9H-8z" fill="${c}"/><path d="M-10 3H82v6H-10z" fill="${d}"/>`,
  door: (c = '#2c5be0', d = '#1d3fa6', ic = 'mail') => `${round(-54, -84, 108, 168, 14, d)}${round(-44, -74, 88, 158, 9, c)}<g transform="translate(0 -26)">${big(ic, 54, '#fff')}</g><circle cx="26" cy="34" r="9" fill="#fff"/><path d="M26 38v14" ${st(6, '#fff')}/>`,
  lock: (c = '#ffb81c', d = '#d99200') => `<path data-bow d="M-28-14V-44a28 28 0 0 1 56 0V-14" ${st(14, '#e9e4ff')}/>${round(-50, -18, 100, 80, 16, c)}<path d="M18-18h16a16 16 0 0 1 16 16v48a16 16 0 0 1-16 16H8q22-40 10-80z" fill="${d}"/><circle cy="14" r="10" fill="${INK}"/><path d="M0 18v16" ${st(8)}/>`,
  eye: () => `<path d="M-74 0Q0-78 74 0 0 78-74 0z" fill="#fff"/><g data-iris><circle r="27" fill="#6a45d8"/><circle r="13" fill="${INK}"/><circle cx="8" cy="-8" r="5" fill="#fff"/></g><path d="M-74 0Q0-78 74 0" ${st(8)}/>`,
  hook: () => `<path d="M0-190V24a34 34 0 0 1-68 0V4" ${st(13, '#c9cede')}/><path d="M-82 16l14-28 18 24z" fill="#c9cede"/>`,
  bin: () => `<path d="M-46-34H46L36 70a10 10 0 0 1-10 9H-26a10 10 0 0 1-10-9z" fill="#e9e4ff"/><path d="M14-34H46L36 70a10 10 0 0 1-10 9H6z" fill="#b9b2e0"/><path d="M-18-14l4 72M0-14v72" ${st(7, '#8a80c2')}/><g data-lid>${round(-56, -54, 112, 20, 10, '#fff')}${round(-18, -68, 36, 18, 8, '#fff')}</g>`,
  parcel: () => `<path d="M-60-34L0-62 60-34V36L0 64-60 36z" fill="#d9a15e"/><path d="M0-6L60-34V36L0 64z" fill="#b37a3a"/><path d="M-60-34L0-6 60-34 0-62z" fill="#edbd80"/><path d="M-32-48L28-20V6l14-7v-26L-18-55z" fill="#fff" opacity=".8"/>`,
  shop: () => `${round(-60, -24, 120, 86, 6, '#fff')}<path d="M-72-62H72L62-22H-62z" fill="#0e7c5a"/><path d="M-36-62h36v40h-32zM36-62h36l-10 40H32z" fill="#fff"/>${round(-42, 4, 38, 58, 4, INK)}${round(12, 4, 34, 28, 4, '#8fd0ff')}`,
  // A paper form from the police or the phone company
  form: () => `<path d="M-52-74H26L52-48V74H-52z" fill="#fff"/><path d="M26-74V-48H52z" fill="#c9cede"/><g ${st(7, '#8f96b8')}><path d="M-32-38H8M-32-14H32M-32 10H32M-32 34H4"/></g>`,
  sim: () => `<path d="M-40-56H16L42-30V46a12 12 0 0 1-12 12H-40a12 12 0 0 1-12-12v-90a12 12 0 0 1 12-12z" fill="#fff"/>${round(-34, -16, 58, 56, 9, '#e6b64c')}<path d="M-34 4h58M-34 22h58M-5-16v56" ${st(4, '#a87c22')}/>`,
  pin: () => `<path d="M0 62C-52-2-54-22-54-34A54 54 0 0 1 54-34C54-22 52-2 0 62z" fill="#e3342f"/><path d="M12-86A54 54 0 0 1 54-34C54-22 52-2 0 62 26-8 40-50 12-86z" fill="#a81f1b"/><circle cy="-34" r="20" fill="#fff"/>`,
  sofa: () => `${round(-150, -70, 300, 130, 34, '#3c63d6')}${round(-176, -24, 62, 112, 28, '#2c4db4')}${round(114, -24, 62, 112, 28, '#2c4db4')}${round(-118, 4, 118, 66, 18, '#5a80ee')}${round(2, 4, 116, 66, 18, '#5a80ee')}${round(-140, 62, 280, 30, 12, '#2c4db4')}`,
  // Words as pictures, for a password made of three things
  mango: () => '<path d="M-44 6C-46-40 0-56 34-36 66-16 54 40 14 50-20 58-42 40-44 6z" fill="#ffb81c"/><path d="M34-36C66-16 54 40 14 50-6 54-22 50-32 40 20 40 44 6 34-36z" fill="#ff8a1f"/><path d="M6-46q4-22 26-22-2 22-26 22z" fill="#0f8a5f"/><path d="M4-44l-4-16" stroke="#5a3a1c" stroke-width="7" stroke-linecap="round"/>',
  train: () => `${round(-44, -56, 88, 96, 22, '#e3342f')}<path d="M18-56h4a22 22 0 0 1 22 22V18a22 22 0 0 1-22 22h-4z" fill="#a81f1b"/>${round(-32, -40, 64, 36, 8, '#dff3ff')}<circle cx="-22" cy="16" r="8" fill="#fff"/><circle cx="22" cy="16" r="8" fill="#fff"/><path d="M-26 44l-14 18M26 44l14 18M-28 54h56" ${st(8)}/>`,
  moon: () => '<path d="M22-54A56 56 0 1 0 54 26 46 46 0 0 1 22-54z" fill="#fff3c9"/><circle cx="-18" cy="14" r="8" fill="#e6cf86"/><circle cx="6" cy="34" r="6" fill="#e6cf86"/>',
  // Mail and AI apps
  mail: (c = '#fff', d = '#c9cede') => `${round(-66, -44, 132, 90, 12, c)}<path d="M-62-38L0 12 62-38" ${st(8, '#8f96b8')}/><path d="M-60 42l40-38M60 42L20 4" ${st(6, d)}/>`,
  letter: () => `${round(-58, -78, 116, 156, 8, '#fff')}<g transform="translate(-30 -50)">${big('bank', 34, '#7a1450')}</g><g ${st(7, '#8f96b8')}><path d="M-2-56H38M-2-42H22M-38-14H38M-38 6H38M-38 26H38M-38 46H4"/></g>`,
  bubble: (c, inner, left = false) => `<path d="M-74-46H74A24 24 0 0 1 98-22V22A24 24 0 0 1 74 46H${left ? '-30L-66 76V46H-74' : '66V76L30 46H-74'}A24 24 0 0 1-98 22V-22A24 24 0 0 1-74-46z" fill="${c}"/>${inner}`,
  person: (skin = '#c98a5e', cloth = '#ffb81c', hair = '#241a16') => `<path d="M-78 260V92C-78 34-46 18 0 18S78 34 78 92V260z" fill="${cloth}"/>${round(-17, -4, 34, 40, 14, skin)}<path d="M-17 14Q0 32 17 14V4H-17z" fill="#000" opacity=".16"/><circle cy="-34" r="42" fill="${skin}"/><path d="M-46-30C-52-84-18-92 6-90 40-88 52-58 45-28 36-36 34-52 28-58 6-46-20-48-32-54-34-44-38-36-46-30z" fill="${hair}"/><circle cx="-14" cy="-32" r="4.500" fill="${INK}"/><circle cx="17" cy="-32" r="4.500" fill="${INK}"/><path data-mouth d="M-9-12Q2-3 13-12" ${st(5)}/>`,
  coin: () => '<circle r="44" fill="#e0a526"/><circle r="33" fill="none" stroke="#fff1c2" stroke-width="6"/><path d="M-13 0H13M0-13V13" stroke="#fff1c2" stroke-width="8" stroke-linecap="round"/>',
  sound: (c = '#fff') => `<g ${st(11, c)}><path d="M-22-28a40 40 0 0 1 0 56M4-48a68 68 0 0 1 0 96M30-68a96 96 0 0 1 0 136"/></g>`,
  tube: () => '<path d="M-150-52H150V52H-150z" fill="#4a2aa8"/><path d="M-150-52H150V-26H-150z" fill="#6a45d8"/><ellipse cx="150" rx="22" ry="52" fill="#2d1670"/><ellipse cx="-150" rx="22" ry="52" fill="#6a45d8"/>',
  planet: () => '<circle r="56" fill="#1f9fb8"/><path d="M-44-34Q-10-60 8-30 0-6-22-8-30 14-52 6A56 56 0 0 1-44-34zM10 0Q40-16 54 8 44 44 18 50 2 26 10 0z" fill="#8fdc9a"/>',
  scales: () => `<path d="M0-70V64M-34 66H34M-62-44H62" ${st(10, '#ffc64a')}/><g ${st(5, '#ffc64a')}><path d="M-62-44L-88 12M-62-44L-36 12M62-44L36 12M62-44L88 12"/></g><path d="M-94 12h64a32 26 0 0 1-64 0zM30 12h64a32 26 0 0 1-64 0z" fill="#ffc64a"/>`,
  cup: () => `<path d="M-46-30H40V22A36 36 0 0 1 4 58H-10A36 36 0 0 1-46 22z" fill="#fff"/><path d="M40-16h12a18 18 0 0 1 0 38H38" ${st(10, '#fff')}/><path d="M-20-48q-10-12 0-24M10-48q-10-12 0-24" ${st(7, '#ffd9a8')}/>`,
  house: () => `<path d="M-70-4L0-66 70-4V66H-70z" fill="#fff"/><path d="M-86 2L0-74 86 2" ${st(16, '#e3342f')}/>${round(-18, 16, 36, 50, 5, '#17162b')}`,
  glass: () => `<path d="M42 42l54 58" ${st(24)}/><circle r="62" fill="#dff3ff" opacity=".5"/><circle r="62" ${st(14)}/>`,
};
