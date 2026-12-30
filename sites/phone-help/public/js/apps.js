// Apps the way they look on the phone: their own colour and shape, so that a visitor finds the right one. Drawn by hand and kept
// simple; used only to point at the app a step names. The centre is 0,0 and the icon is 60 wide.
const tile = (c, inner, r = 14) => `<rect x="-30" y="-30" width="60" height="60" rx="${r}" fill="${c}"/>${inner}`;
const mail = (c) => `<rect x="-19" y="-13" width="38" height="26" rx="4" fill="${c}"/>`;
const bubble = '<path fill="#fff" d="M0-18c12 0 21 7.500 21 17S12 16 0 16c-3 0-5.500-.4-8-1.200-2.500 2.200-6 3.700-10 3.700 2-2 3.300-4.200 3.600-6.500C-18.700 9-21 4.300-21-1c0-9.500 9-17 21-17z"/>';
const handset = 'M-7.500-9.500l3.300 4.800-2 2.400c1.200 2.700 3.300 4.800 6 6l2.400-2 4.800 3.300-.8 3.400c-.3 1-1.200 1.600-2.200 1.500C-4.500 9-9 4.300-10.500-5c-.1-1 .4-1.900 1.400-2.200z';
export const APPS = {
  messages: tile('#34c759', bubble),
  // On Android: white speech bubbles on blue, in a circle.
  'messages g': tile('#1a73e8', '<path fill="#fff" d="M-15-13h23a5 5 0 0 1 5 5V5a5 5 0 0 1-5 5H-9l-8 7V-8z"/><path stroke="#1a73e8" stroke-width="3.400" stroke-linecap="round" d="M-9-5.500H6M-9 2H2"/>', 30),
  mail: tile('#1d8ff5', `${mail('#fff')}<path fill="none" stroke="#1d8ff5" stroke-width="2.600" d="M-18-11L0 4l18-15"/>`),
  gmail: tile('#fff', '<path fill="#4285f4" d="M-20 14V-9l8 6v17z"/><path fill="#34a853" d="M20 14V-9l-8 6v17z"/><path fill="#ea4335" d="M-20-9c0-5 5-7 8-4.500L0-4.500l12-9c3-2.500 8-.5 8 4.500v2L0 8-20-7z"/>', 30),
  whatsapp: tile('#25d366', `<path fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" d="M-19 19l3-9.500A18.500 18.500 0 1 1-9 16.200z"/><path fill="#fff" d="${handset}"/>`),
  airdrop: tile('#fff', '<g fill="none" stroke="#1d8ff5" stroke-width="3.400" stroke-linecap="round"><path d="M-6.500 9a9 9 0 1 1 13 0M-11.500 14.500a16.500 16.500 0 1 1 23 0"/></g><circle cy="3" r="4" fill="#1d8ff5"/>', 30),
  notes: tile('#fff', '<path fill="#ffcc02" d="M-30-12v-4a14 14 0 0 1 14-14h32a14 14 0 0 1 14 14v4z"/><path stroke="#c9ced3" stroke-width="2.600" d="M-20 0H20M-20 9H20M-20 18H8"/>'),
};
APPS['whatsapp g'] = APPS.whatsapp.replace('rx="14"', 'rx="30"');

// The front of the phone. The outline follows the maker: a rounded square on iPhone, rounder on Samsung, a circle on Pixel.
const ROUND = { iphone: 14, samsung: 21, google: 30 };
const petals = (colours, d) => colours.map((c, i) => `<path fill="${c}" fill-opacity=".9" transform="rotate(${(360 / colours.length) * i})" d="${d}"/>`).join('');
const PETAL = 'M0-3c-6-4-8-9-7-14a7 7 0 0 1 14 0c1 5-1 10-7 14z', SAIL = 'M0 0V-20a10 10 0 0 1 0 20z';
const gear = (c, hole) => `<circle r="15.500" fill="none" stroke="${c}" stroke-width="6" stroke-dasharray="6.087 6.087"/><circle r="11" fill="none" stroke="${c}" stroke-width="6"/><circle r="4" fill="${hole}"/>`;
const call = (c) => `<path fill="${c}" transform="scale(1.650)" d="${handset}"/>`;
const face = (c, hands) => `<circle r="22" fill="${c}"/><path fill="none" stroke="${hands}" stroke-width="3.400" stroke-linecap="round" d="M0-14V0l9 6"/>`;
const who = (c) => `<circle cy="-7" r="8" fill="${c}"/><path fill="${c}" d="M-16 17a16 14 0 0 1 32 0z"/>`;
const shot = (c, eye) => `<path fill="${c}" d="M-7-15H7l4 5h6a5 5 0 0 1 5 5V11a5 5 0 0 1-5 5h-34a5 5 0 0 1-5-5V-5a5 5 0 0 1 5-5h6z"/><circle cy="3" r="8" fill="${eye}"/><circle cy="3" r="4.500" fill="${c}"/>`;
const folder = (c, front) => `<path fill="${c}" d="M-20-11a4 4 0 0 1 4-4h10l5 5h17a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4h-32a4 4 0 0 1-4-4z"/><path fill="${front}" d="M-20-3h40v15a4 4 0 0 1-4 4h-32a4 4 0 0 1-4-4z"/>`;
const LOOKS = {
  phone: { iphone: ['#34c759', call('#fff')], samsung: ['#1db954', call('#fff')], google: ['#fff', call('#1a73e8')] },
  messages: { iphone: ['#34c759', bubble], samsung: ['#2f7cf6', bubble], google: ['#1a73e8', bubble] },
  photos: { iphone: ['#fff', petals(['#f7a11a', '#f4d21f', '#9ccb3b', '#4fb99f', '#4a9be0', '#8a7bd0', '#d56aa6', '#ef5f4b'], PETAL)], samsung: ['#e5397d', petals(Array(5).fill('#fff'), PETAL)], google: ['#fff', petals(['#ea4335', '#4285f4', '#34a853', '#fbbc04'], SAIL)] },
  clock: { iphone: ['#10161c', face('#fff', '#10161c')], samsung: ['#2c3566', face('#2c3566', '#fff')], google: ['#fff', face('#cfe0fc', '#1a56c4')] },
  settings: { iphone: ['#9a9ea6', gear('#33363b', '#33363b')], samsung: ['#5f6f93', gear('#fff', '#fff')], google: ['#dfe6f2', gear('#3c4a63', '#3c4a63')] },
  weather: { all: ['#3b93ea', '<circle cx="-6" cy="-5" r="9.500" fill="#ffd34d"/><path fill="#fff" d="M-9 15a8 8 0 0 1 0-16 11 11 0 0 1 20-1A8.500 8.500 0 0 1 12 15z"/>'] },
  whatsapp: { all: ['#25d366', APPS.whatsapp.replace(/^<rect[^>]*>/, '')] },
  gmail: { all: ['#fff', APPS.gmail.replace(/^<rect[^>]*>/, '')] },
  google_photos: { all: ['#fff', petals(['#ea4335', '#4285f4', '#34a853', '#fbbc04'], SAIL)] },
  play_store: { all: ['#fff', '<path fill="#00a0ff" d="M-14-19L4 0-14 19z"/><path fill="#32bb52" d="M-14-19L9-6 4 0z"/><path fill="#ea4335" d="M-14 19L9 6 4 0z"/><path fill="#fbbc04" d="M9-6l10 6L9 6 4 0z"/>'] },
  app_store: { all: ['#1d8ff5', '<path fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" d="M4-17L-12 12M-4-17L12 12M-19 6H4M12 6h7"/>'] },
  contacts: { iphone: ['#e6e3de', who('#7d7a75')], samsung: ['#f08a24', who('#fff')], google: ['#fff', who('#1a73e8')] },
  chrome: { all: ['#fff', '<circle r="22" fill="#34a853"/><path fill="#ea4335" d="M0 0L-19-11A22 22 0 0 1 19-11z"/><path fill="#fbbc04" d="M0 0L19-11A22 22 0 0 1 0 22z"/><path fill="#ea4335" d="M0-10h19.600A22 22 0 0 0-19-11L-9 5z"/><circle r="11" fill="#fff"/><circle r="8.500" fill="#4285f4"/>'] },
  google_maps: { all: ['#fff', '<path fill="#34a853" d="M0 22C-3 12-14 5-14-7H0z"/><path fill="#fbbc04" d="M0 22C3 12 14 5 14-7H0z"/><path fill="#4285f4" d="M14-7A14 14 0 0 0 0-21V-7z"/><path fill="#ea4335" d="M-14-7A14 14 0 0 1 0-21V-7z"/><circle cy="-7" r="5.500" fill="#fff"/>'] },
  youtube: { all: ['#fff', '<rect x="-21" y="-15" width="42" height="30" rx="9" fill="#f00"/><path fill="#fff" d="M-5-8L9 0-5 8z"/>'] },
  camera: { iphone: ['#d5d7db', shot('#26282c', '#d5d7db')], samsung: ['#e23b3b', shot('#fff', '#e23b3b')], google: ['#fff', shot('#3c4a63', '#fff')] },
  files: { iphone: ['#fff', folder('#63b8f7', '#1d8ff5')], google: ['#fff', folder('#1a56c4', '#4285f4')], samsung: ['#f5a623', folder('#ffe3ad', '#fff')] },
  safari: { all: ['#1d8ff5', '<circle r="22" fill="#fff"/><circle r="19" fill="#1d8ff5"/><path fill="#ff3b30" d="M13-13L3.500 3.500-3.500-3.500z"/><path fill="#fff" d="M-13 13L3.500 3.500-3.500-3.500z"/>'] },
  bhim: { all: ['#fff', '<path fill="#138808" d="M2-20L19 0 2 20z"/><path fill="#f47216" d="M-12-20L5 0-12 20z"/>'] },
  health: { all: ['#fff', '<path fill="#ff2d55" d="M8 1C-3-7-6-11-1-17c3-3 7-3 9 1 2-4 6-4 9-1 5 6 2 10-9 18z"/>'] },
  google_translate: { all: ['#4285f4', '<path fill="none" stroke="#fff" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round" d="M-19-12H1M-9-17v5M-3-12c-2 7-8 13-15 16M-14-6c3 5 7 8 11 10M2 17L10-4l8 21M5 10h10"/>'] },
};
const NAMES = { 'My Files': 'files', Gallery: 'photos' };
// An app by its name or key: its icon, 60 wide around 0,0, or nothing when we have no true picture of it.
export function appIcon(name, os = 'iphone') {
  const key = NAMES[name] || String(name).toLowerCase().replaceAll(' ', '_'), look = LOOKS[key]?.[os] || LOOKS[key]?.all;
  return look && tile(look[0], look[1], ROUND[os]);
}
