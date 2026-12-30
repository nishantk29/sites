// 2019: everything lives in tabs, in the dark, and it never stops pinging. Ends on New Year's Eve.
Object.assign(ICON, {
  globe: flat('#1a73e8', '<circle cx="16" cy="16" r="10" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M6 16h20M16 6c-7 6-7 14 0 20M16 6c7 6 7 14 0 20" fill="none" stroke="#fff" stroke-width="1.8"/>'),
  shorts: flat('#35214f', '<rect x="9" y="4" width="14" height="24" rx="3" fill="#fff"/><path d="M13 11l8 5-8 5z" fill="#35214f"/>'),
  movie: flat('#2b2d42', '<path d="M9 14h14l-2 14H11z" fill="#fff"/><path d="M12 15v12M16 15v12M20 15v12" stroke="#d1495b" stroke-width="2"/><circle cx="11" cy="11" r="4" fill="#ffe08a"/><circle cx="17" cy="8" r="4.5" fill="#ffe08a"/><circle cx="22" cy="12" r="4" fill="#ffe08a"/>'),
  dino: flat('#f1f3f4', '<path d="M13 27V8a3 3 0 0 1 6 0v19zM7 13h4v7h3v3h-4q-3 0-3-3zM25 10h-4v7h-3v3h4q3 0 3-3z" fill="#535353"/><path d="M4 28h24" stroke="#535353" stroke-width="2"/>'),
});

/* ---------- The group chat ---------- */
function groupchat() {
  const [log, replies] = chatBody('the group', [
    ['Chloe: who is free for NYE. reply in 5 mins or ur not invited', [['im in 🙋', 'Omar: bro u said that last year'], ['maybe (means no)', 'Sam: removing u from the group']]],
    ['Omar: send ur best meme of 2019', [['this is fine 🐶🔥', 'Chloe: that one is from like 2013'], ['ok boomer', 'Sam: 😂😂😂 ok that wins']]],
    ['Sam: whats everyones goal for 2020', [['travel more!!', 'Chloe: yes!! 2020 is going to be OUR year'], ['go to the gym', 'Omar: see u there never']]],
  ], 'Mum added you to "Family NYE 2019"');
  appWindow('group', 'the group 🎉 (5)', 'wa', 'wawin darkwin', 420, el('div', { className: 'bar2' }, el('span', {}, el('b', {}, 'the group 🎉'), el('small', {}, ' Chloe, Omar, Sam, Diego, you'))), log, replies);
}

/* ---------- A browser with too many tabs ---------- */
function tabs() {
  const news = [['Twitter', '#Chandrayaan2 · Endgame spoilers · ok boomer'], ['YouTube', 'recommended: 10 hours of rain sounds'], ['Netflix', 'Sacred Games S2 · Stranger Things 3'], ['Amazon', 'your cart misses you: air fryer'], ['Docs', 'final_FINAL_v7 - last edit 3 months ago'], ['Recipe', 'banana bread (saved for later)']];
  const body = el('div', { className: 'pane scroll tabbody', tabIndex: 0, 'aria-live': 'polite' });
  const strip = el('div', { className: 'strip' });
  const show = ([name, text], b) => { body.replaceChildren(el('h3', {}, name), el('p', {}, text)); [...strip.children].forEach((x) => x.setAttribute('aria-pressed', String(x === b))); };
  news.forEach((n) => { const b = button(n[0], () => show(n, b), 'tab'); strip.append(b); });
  appWindow('tabs', 'Chrome - 47 tabs', 'globe', 'darkwin', 620, strip, body, el('div', { className: 'status' }, 'This page is using significant memory.'));
  if (strip.isConnected) show(news[0], strip.firstChild);
}

/* ---------- Short videos, one after another ---------- */
const CLIPS = [['@dance.with.omar', 'doing the #hillbillies walk in the office 🤠', '#2d1b4e', '1.2M'], ['@mei.cooks', 'dalgona coming soon (not yet, its still 2019)', '#4e2d1b', '88K'], ['@catvibes', 'billu vs cucumber', '#1b4e3a', '4.5M']];
function shorts() {
  const c = el('canvas', { width: 90, height: 140, className: 'video tall', role: 'img', 'aria-label': 'A short vertical video of a person dancing' });
  const g = c.getContext('2d');
  const text = el('p', {}), likes = el('span', {});
  let at = 0, t = 0;
  const show = () => { text.replaceChildren(el('b', {}, CLIPS[at][0]), ` ${CLIPS[at][1]}`); likes.textContent = `♥ ${CLIPS[at][3]}`; c.setAttribute('aria-label', `Short video: ${CLIPS[at][1]}`); };
  const made = appWindow('shorts', 'TikTok', 'shorts', 'darkwin', 360, pane('vine', 'Short videos', el('div', { className: 'stage' }, c), text, el('div', { className: 'seeds' }, button('♥ Like', () => { likes.textContent = `♥ ${CLIPS[at][3]} + you`; signedIn(); }), button('Next ↓', () => { at = (at + 1) % CLIPS.length; show(); click(); })), likes));
  if (!made) return;
  show();
  every(() => {
    if (!open.has('shorts')) return false;
    t += 1;
    g.fillStyle = CLIPS[at][2]; g.fillRect(0, 0, 90, 140);
    const sway = Math.sin(t / 2) * 9, up = Math.abs(Math.sin(t / 2)) * 5;
    g.fillStyle = '#c98a62'; g.fillRect(36 + sway / 2, 32 - up, 18, 18);
    g.fillStyle = ['#ff4d7a', '#25f4ee', '#ffd23f'][at]; g.fillRect(32 + sway / 3, 52 - up, 26, 40);
    g.fillRect(16 + sway, 56 - up - (t % 8 < 4 ? 16 : 0), 16, 8); g.fillRect(58 + sway, 56 - up - (t % 8 < 4 ? 0 : 16), 16, 8);
    g.fillStyle = '#eee'; g.fillRect(34 - sway / 3, 92, 8, 34); g.fillRect(50 - sway / 3, 92, 8, 34);
    return true;
  }, 140);
}

function netflix() {
  const body = el('div', { className: 'pane still' });
  const ask = () => { body.replaceChildren(el('h3', {}, 'Are you still watching?'), el('p', {}, 'Stranger Things · 6 episodes in a row'), button('Continue watching', () => { body.replaceChildren(el('p', {}, '▶ playing... it is 2:14 AM')); later(() => { if (open.has('netflix')) ask(); }, 5000); }), button('I should sleep', () => close('netflix'), 'link')); };
  if (appWindow('netflix', 'Netflix', 'movie', 'darkwin', 420, body)) ask();
}

/* ---------- The offline runner ---------- */
function dino() {
  const c = el('canvas', { width: 220, height: 90, className: 'video wide', tabIndex: 0, 'aria-label': 'Offline running game. Tap or press space to jump.' });
  const g = c.getContext('2d');
  const score = el('div', { className: 'status', 'aria-live': 'polite' }, 'No internet. Tap to run.');
  let y = 0, v = 0, x = 240, n = 0, on = false;
  const draw = () => { g.fillStyle = '#202124'; g.fillRect(0, 0, 220, 90); g.fillStyle = '#9aa0a6'; g.fillRect(0, 74, 220, 1); g.fillRect(20, 56 - y, 14, 14); g.fillRect(28, 48 - y, 12, 10); g.fillRect(22, 70 - y, 3, 5); g.fillRect(29, 70 - y, 3, 5); g.fillStyle = '#81c995'; g.fillRect(x, 54, 7, 20); g.fillRect(x - 4, 60, 15, 4); g.fillStyle = '#e8eaed'; g.font = '10px monospace'; g.fillText(String(n / 6 | 0).padStart(5, '0'), 180, 14); };
  const jump = (e) => { e?.preventDefault(); if (!on) { on = true; x = 240; n = 0; } if (y === 0) { v = 8.5; note(81, 0, 0.05, 'square', 0.04); } };
  c.addEventListener('pointerdown', jump);
  c.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'ArrowUp') jump(e); });
  if (!appWindow('dino', 'No internet', 'dino', 'darkwin', 520, el('div', { className: 'stage' }, c), score)) return;
  draw();
  every(() => {
    if (!open.has('dino')) return false;
    if (!on) return true;
    n += 1; y = Math.max(0, y + v); v = y ? v - 0.8 : 0; x -= 4 + n / 500;
    if (x < -10) x = 220 + Math.random() * 120;
    if (x < 38 && x > 16 && y < 16) { on = false; buzz(); score.textContent = `Game over: ${n / 6 | 0}. Tap to run again.`; }
    draw();
    return true;
  }, 33);
}

const SONGS_2019 = [['Old Town Road', 'Lil Nas X'], ['bad guy', 'Billie Eilish'], ['Señorita', 'Shawn Mendes, Camila Cabello'], ['Apna Time Aayega', 'Gully Boy'], ['Dance Monkey', 'Tones and I'], ['Sunflower', 'Post Malone, Swae Lee'], ['3 Daqat', 'Abu, Yousra'], ['Ghungroo', 'Arijit Singh, Shilpa Rao']];
const wrapped = () => appWindow('wrap', 'Spotify - Your 2019 Wrapped', 'stream', 'darkwin', 440,
  pane('songs', 'Playlist', el('h3', {}, 'Your top songs of the decade’s last year'), el('ol', {}, ...songList(SONGS_2019))),
  el('div', { className: 'status' }, 'You listened for 41,207 minutes. Are you okay?'));

const mail2019 = () => mailbox('mail19', 'Gmail - Inbox (4,812)', 'me@gmail.example', [
  ['Mei', 'Flights for 2020?? Japan in April', ['Booking it this week. Nothing can go wrong.']],
  ['Calendar', 'Reminder: cancel free trial', ['You will not.']],
  ['Zara', 'END OF YEAR SALE', ['Unsubscribe (does not work)']],
  ['Mum', 'how to make text bigger on phone', ['Call me.']],
], 'You are using 14.8 GB of your 15 GB. Buy more storage.');
const photos2019 = () => album('pics', 'Photos - 11,402 items', [['cat', 'billu (portrait mode).heic'], ['beach', 'plane_window_47.jpg'], ['cake', 'brunch_flatlay.jpg'], ['fireworks', 'blurry_concert.mov']]);
const help2019 = () => helpWindow('help19', '2019', [
  ['April: the first picture of a black hole', 'Astronomers show the shadow of the black hole in galaxy M87.', 'Event_Horizon_Telescope'],
  ['July: England win the Cricket World Cup', 'A final tied twice over, settled on boundaries.', '2019_Cricket_World_Cup_final'],
  ['September: the first Emirati in space', 'Hazza Al Mansouri flies to the International Space Station.', 'Hazza_Al_Mansouri'],
  ['September: Chandrayaan-2', 'India’s orbiter reaches the Moon; contact with its lander is lost.', 'Chandrayaan-2'],
  ['November: “OK boomer”', 'The reply that ended a thousand arguments online.', 'OK_boomer'],
]);

COMPUTERS[2019] = {
  clock: '11:58 PM', date: 'Tue 31 Dec', foot: 'New Year’s Eve, 2019',
  apps: () => [['wa', 'WhatsApp', groupchat], ['globe', 'Chrome', tabs], ['shorts', 'TikTok', shorts], ['movie', 'Netflix', netflix], ['stream', 'Spotify', wrapped],
    ['mail', 'Gmail', mail2019], ['folder', 'Photos', photos2019], ['dino', 'No internet', dino], ['grid', '2048', game2048], ['help', 'About 2019', help2019]],
  start() {
    groupchat();
    const pings = [['WhatsApp', '187 new messages in 6 chats'], ['Instagram', 'mei and 41 others liked a story'], ['Screen Time', 'You averaged 6 h 12 min a day'], ['Calendar', 'Tomorrow: nothing. 2020 is wide open.']];
    pings.forEach(([who, what], i) => later(() => { message(); toast(who, what); }, 2000 + i * 3500));
    later(() => { $('#clock').textContent = '12:00 AM'; $('#macclock').textContent = 'Wed 1 Jan  12:00 AM'; [72, 76, 79, 84, 88].forEach((n, i) => note(n, i * 0.12, 0.6)); toast('Happy New Year!! 🎆', '2020 is going to be a great year.', 'tip'); }, 40000);
  },
};
