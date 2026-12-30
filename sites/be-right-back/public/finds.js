// Hidden stickers. Each is earned by doing something people did then; the album keeps them on this device
// and gives a dated, sourced line for each one found, and a hint for each one not found yet.
const WIKI = 'https://en.wikipedia.org/wiki/';
const fact2004 = (title) => { const f = window.FACTS.find((x) => x[3] === title); return { when: `${f[1]} 2004`, text: f[4], source: f[5], url: f[6] }; };
const wiki = (when, text, page) => ({ when, text, source: 'Wikipedia', url: WIKI + page });
// id, year, name, colour, hint, what it is about.
const FINDS = [
  ['invincible', 2004, 'The Invincibles', '#db0007', 'Look through your Orkut communities.', () => fact2004('Arsenal finish unbeaten')],
  ['dialup', 2004, 'Get off the line', '#2f6fd0', 'Keep checking the time.', () => wiki('1990s and 2000s', 'Dial-up ran over the phone line, so a call and the internet could not share it.', 'Dial-up_Internet_access')],
  ['nudge', 2004, 'Nudge', '#e8a400', 'Sam is not answering. Shake them.', () => wiki('2000s', 'MSN Messenger let you nudge a friend, which shook their window.', 'Windows_Live_Messenger')],
  ['virus', 2004, 'Who did this?', '#3b8f2a', 'Some downloads are not what they say.', () => wiki('2004', 'LimeWire shared files straight between home computers, and not all of them were songs.', 'LimeWire')],
  ['popup', 2004, 'Lucky visitor', '#b0359c', 'Stay on a web page a while.', () => fact2004('Firefox 1.0')],
  ['snake', 2004, 'Snake charmer', '#55751c', 'Eat five on the phone.', () => wiki('1997 onwards', 'Snake came built into Nokia phones.', 'Snake_(video_game_genre)')],
  ['secret', 2004, 'Do not open', '#666a75', 'Go through the rubbish.', () => wiki('2004', 'Deleted files waited in the Recycle Bin until someone emptied it.', 'Trash_(computing)')],
  ['ringtone', 2004, 'Ringtone chart', '#0f8a8a', 'Read the cheat codes, then keep reading.', () => fact2004('Ringtones get their own chart')],
  ['poke', 2009, 'Poked back', '#3b5998', 'Somebody is waiting on your feed.', () => wiki('2009', 'A poke said nothing at all, and people poked back for months.', 'Facebook_features')],
  ['harvest', 2009, 'First harvest', '#8a5a2b', 'Grow something and come back for it.', () => wiki('June 2009', 'FarmVille launched on Facebook and filled feeds with requests from neighbours.', 'FarmVille')],
  ['ping', 2009, 'PING!!!', '#111318', 'Be impatient on BBM.', () => wiki('2009', 'BlackBerry Messenger users swapped PIN codes instead of phone numbers.', 'BBM_(software)')],
  ['synced', 2009, 'OK to disconnect', '#6b6f7a', 'Put your songs on your iPod, and wait.', () => wiki('2000s', 'An iPod took its music from iTunes on the computer, over a cable.', 'IPod')],
  ['keyboardcat', 2009, 'Play him off', '#c0601a', 'Watch the video you have seen before.', () => wiki('2009', 'Keyboard Cat became the way to play someone off after a mistake.', 'Keyboard_Cat')],
];
const FOUND_KEY = 'brb-finds';
let got = new Set();
try { got = new Set((localStorage.getItem(FOUND_KEY) || '').split(',').filter((id) => FINDS.some((f) => f[0] === id))); } catch { /* no storage: kept until the page closes */ }

const sticker = (colour, on) => svg(`<path d="M16 2l4 9 10 1-7.500 7 2 10L16 24l-8.500 5 2-10L2 12l10-1z" fill="${on ? colour : 'none'}" stroke="${on ? '#fff' : '#8a8a92'}" stroke-width="2" stroke-linejoin="round"/>`);
ICON.star = sticker('#ffc61a', true);

function found(id) {
  if (got.has(id)) return;
  const find = FINDS.find((f) => f[0] === id);
  got.add(id);
  try { localStorage.setItem(FOUND_KEY, [...got].join(',')); } catch { /* see above */ }
  [[76, 0], [83, 0.09], [88, 0.18]].forEach(([n, at]) => note(n, at, 0.25, 'sine', 0.09));
  const node = el('button', { type: 'button', className: 'toast earned', onclick: () => { node.remove(); openStickers(); } });
  node.innerHTML = sticker(find[3], true);
  node.append(el('span', {}, el('b', {}, `Sticker: ${find[2]}`), el('br'), `${got.size} of ${FINDS.length}. Tap to see it.`));
  $('#toasts').append(node);
  setTimeout(() => node.remove(), 5200);
  if (open.has('stickers')) { close('stickers'); stickers(); }
}

function stickers() {
  const page = el('div', { className: 'pane stickers', tabIndex: 0, 'aria-label': 'Stickers' },
    el('p', {}, el('b', {}, `${got.size} of ${FINDS.length} found.`), ' Kept on this device.'),
    ...[2004, 2009].flatMap((y) => [el('h3', {}, `Hidden in ${y}`), el('ul', {}, ...FINDS.filter((f) => f[1] === y).map(([id, , name, colour, hint, about]) => {
      const on = got.has(id), item = el('li', { className: on ? 'on' : '' });
      item.innerHTML = sticker(colour, on);
      if (!on) item.append(el('div', {}, el('b', {}, 'Not found yet'), el('p', {}, hint)));
      else { const a = about(); item.append(el('div', {}, el('b', {}, name), el('p', {}, `${a.when}. ${a.text} `, el('a', { href: a.url, target: '_blank', rel: 'noopener' }, a.source)))); }
      return item;
    }))]));
  makeWindow('stickers', 'My stickers', 'star', (W, H) => (phone() ? [6, 40, W - 12, H - 46] : [W / 2 - 230, 30, 460, H - 60]), '', page);
}
const openStickers = () => { if (open.has('stickers')) front('stickers'); else stickers(); };

/* ---------- The one for the Arsenal ---------- */
function invincibles() {
  found('invincible');
  [[67, 0], [67, 0.18], [72, 0.36], [72, 0.72], [69, 0.9], [72, 1.08]].forEach(([n, at]) => note(n, at, 0.3, 'square', 0.05));
  if (!calm) {
    const sky = el('div', { className: 'extra confetti', 'aria-hidden': 'true' }, ...Array.from({ length: 60 }, (_, i) => {
      const bit = el('i');
      bit.style.left = `${(i * 37) % 100}%`; bit.style.animationDelay = `${(i % 12) / 10}s`; bit.style.background = i % 2 ? '#db0007' : '#fff';
      return bit;
    }));
    $('#desk').append(sky);
    setTimeout(() => sky.remove(), 4200);
  }
  makeWindow('arsenal', 'Arsenal - The Invincibles', 'people', (W) => (phone() ? [16, 120, W - 32] : [W / 2 - 170, 100, 340]), '',
    el('div', { className: 'pane invincible' }, el('b', {}, '38 played'), el('b', {}, '26 won'), el('b', {}, '12 drawn'), el('b', {}, '0 lost'),
      el('p', {}, 'The league title, 2003 to 2004, without losing a game.')));
}

/* ---------- The clock: look at it three times and somebody needs the phone ---------- */
let looks = 0;
function lookAtClock() {
  looks += 1;
  if (looks < 3 || year !== 2004) return;
  looks = 0;
  [[50, 0], [45, 0.25], [38, 0.5]].forEach(([n, at]) => note(n, at, 0.3, 'sawtooth', 0.05));
  toast('Connection lost', 'Mum picked up the phone. Dinner is ready.', 'tip');
  found('dialup');
}
['#clock', '#macbar'].forEach((sel) => $(sel).addEventListener('click', (e) => { if (e.target.closest('time')) lookAtClock(); }));
