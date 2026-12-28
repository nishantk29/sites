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
