// 2009: the same person, five years on. Facebook, farms, BBM and an iPod to sync.
Object.assign(ICON, {
  fb: svg('<rect width="32" height="32" rx="6" fill="#3b5998"/><circle cx="16" cy="12" r="6" fill="#fff"/><path d="M5 29c0-14 22-14 22 0z" fill="#fff"/>'),
  farm: svg('<rect width="32" height="32" rx="6" fill="#8ec94a"/><path d="M5 16l11-9 11 9v11H5z" fill="#c8392f"/><path d="M13 27v-8h6v8z" fill="#fff"/><path d="M4 17L16 7l12 10" fill="none" stroke="#fff" stroke-width="2"/>'),
  tube: svg('<path d="M10 3l6 6 6-6" fill="none" stroke="#667" stroke-width="2"/><rect x="3" y="8" width="26" height="21" rx="4" fill="#8b8f98" stroke="#444"/><rect x="6" y="11" width="16" height="15" rx="2" fill="#dfe9f5"/><path d="M11 14l7 4.5-7 4.5z" fill="#333"/><circle cx="25.5" cy="14" r="1.5" fill="#fff"/><circle cx="25.5" cy="20" r="1.5" fill="#fff"/>'),
  bbm: svg('<rect x="7" y="2" width="18" height="28" rx="4" fill="#1b1d22"/><rect x="9" y="5" width="14" height="11" fill="#7fd0ff"/><path d="M10 19h12M10 22h12M10 25h12" stroke="#aab" stroke-dasharray="2 1.4" stroke-width="2"/><circle cx="25" cy="6" r="4" fill="#e33"/>'),
  ipod: svg('<rect x="8" y="2" width="16" height="28" rx="3" fill="#dfe3ea" stroke="#667"/><rect x="10" y="5" width="12" height="10" fill="#3c6fb8"/><circle cx="16" cy="22" r="5.5" fill="#fff" stroke="#889"/><circle cx="16" cy="22" r="2" fill="#dfe3ea"/>'),
});

// Songs are real titles as text; each links to a search for the real recording.
function songList(songs) {
  return songs.map(([title, artist], i) => el('li', {}, el('span', {}, `${i + 1}. ${title}`, el('small', {}, artist)),
    el('a', { href: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${artist}`)}`, target: '_blank', rel: 'noopener', 'aria-label': `Hear ${title} on YouTube` }, 'hear it')));
}

// A window that sits in the middle of a laptop and fills a phone.
function appWindow(id, title, icon, cls, width, ...body) {
  return makeWindow(id, title, icon,
    (W, H) => (phone() ? [4, 30, W - 8, H - 34] : [Math.max(20, W / 2 - width / 2), 40, width, Math.min(620, H - 60)]), cls, ...body);
}
const pane = (cls, label, ...kids) => el('div', { className: `pane scroll ${cls}`, tabIndex: 0, 'aria-label': label }, ...kids);
const button = (label, fn, cls = 'btn') => el('button', { type: 'button', className: cls, onclick: fn }, label);

// A chat where each turn offers two things to say. lines: [their opener or null, [[mine, their answer]]]
function chatBody(who, script, opener) {
  const log = el('div', { className: 'pane bubbles', tabIndex: 0, 'aria-live': 'polite', 'aria-label': `Chat with ${who}` });
  const replies = el('div', { className: 'replies' });
  const add = (mine, text) => { const b = el('p', { className: mine ? 'mine' : 'theirs' }, text); log.append(b); log.scrollTop = log.scrollHeight; return b; };
  let at = 0;
  function offer() {
    const step = script[at];
    if (!step) { replies.replaceChildren(el('p', { className: 'seen' }, `${who} has gone offline`)); return; }
    if (step[0]) { add(false, step[0]); message(); }
    replies.replaceChildren(...step[1].map(([mine, back]) => button(mine, () => {
      replies.replaceChildren(el('p', { className: 'seen' }, `${who} is typing...`));
      const sent = add(true, mine);
      click();
      later(() => { sent.classList.add('read'); add(false, back); message(); at += 1; offer(); }, 1100);
    })));
  }
  if (opener) add(false, opener);
  offer();
  return [log, replies];
}

/* ---------- Facebook ---------- */
function facebook() {
  const post = (who, when, text, likes, extra) => {
    let n = likes, mine = false;
    const count = el('small', {}, `👍 ${n} people like this`);
    const like = button('Like', () => { mine = !mine; n += mine ? 1 : -1; like.textContent = mine ? 'Unlike' : 'Like'; count.textContent = `👍 ${mine ? 'You and ' : ''}${likes} people like this`; click(); }, 'link');
    return el('article', {}, el('p', {}, el('b', {}, who), ` ${text}`), ...(extra ? [extra] : []), el('div', { className: 'under' }, like, el('span', {}, when), count));
  };
  const feed = pane('fb', 'News feed');
  const input = el('input', { maxLength: 90, placeholder: "What's on your mind?", 'aria-label': 'Your status' });
  feed.append(
    el('div', { className: 'fbhead' }, el('b', {}, 'Facebook'), el('span', {}, 'Home · Profile · Friends · Inbox (3)')),
    el('form', { onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; feed.querySelector('form').after(post('Me', 'just now', input.value.trim(), 0)); input.value = ''; signedIn(); later(() => toast('Mum', 'commented on your status: "who is this"'), 2000); } }, input, el('button', { type: 'submit', className: 'btn' }, 'Share')),
    post('Chloe', '2 minutes ago', 'is finally done with final exams!!! ✈️ Barcelona here i come', 14),
    post('Sam', '1 hour ago', 'added 47 photos to the album "farewell party!!! (dont judge)"', 6, el('div', { className: 'album' }, photo('cake', ''), photo('fireworks', ''), photo('beach', ''))),
    post('Omar', '3 hours ago', 'just took the first ride on the Dubai Metro. no driver. NO DRIVER.', 32),
    post('Diego', 'yesterday', 'is watching 2012 for the 3rd time', 21),
    el('article', {}, el('p', {}, el('b', {}, 'Mei'), ' poked you.'), button('Poke back', (e) => { found('poke'); e.target.textContent = 'You poked Mei. This never ends.'; e.target.disabled = true; click(); }, 'link')),
    el('article', {}, el('p', {}, el('b', {}, 'Omar'), ' needs a fence post for his farm.'), button('Open FarmTown', farm, 'link')));
  appWindow('fb', 'Facebook', 'fb', '', 520, feed);
}

/* ---------- The farm everyone's feed begged you to visit ---------- */
const CROPS = [['Wheat', '🌾', 4, 12], ['Tomato', '🍅', 7, 25], ['Pumpkin', '🎃', 11, 45]];
function farm() {
  let coins = 50, crop = 0;
  const purse = el('b', {}, '50');
  const pay = (n) => { coins += n; purse.textContent = coins; };
  const plots = Array.from({ length: 16 }, () => {
    let state = null;
    const plot = button('', () => {
      if (!state) {
        const [name, sign, secs, worth] = CROPS[crop];
        if (coins < 5) { toast('FarmTown', 'Not enough coins. Ask your friends!'); return; }
        pay(-5); state = { sign, worth }; plot.textContent = '🌱'; plot.setAttribute('aria-label', `${name} growing`); click();
        later(() => { if (state) { state.ripe = true; plot.textContent = sign; plot.setAttribute('aria-label', `${name} ready to harvest`); } }, secs * 1000);
      } else if (state.ripe) { pay(state.worth); found('harvest'); state = null; plot.textContent = ''; plot.setAttribute('aria-label', 'Empty plot'); signedIn(); }
    }, 'plot');
    plot.setAttribute('aria-label', 'Empty plot');
    return plot;
  });
  const seeds = CROPS.map(([name, sign, secs, worth], i) => { const b = button(`${sign} ${name}`, () => { crop = i; seeds.forEach((s) => s.setAttribute('aria-pressed', String(s === b))); }); b.setAttribute('aria-pressed', String(i === 0)); return b; });
  appWindow('farm', 'FarmTown', 'farm', '', 420,
    el('div', { className: 'bar2' }, el('span', {}, '🪙 ', purse, ' coins'), button('Ask friends', () => { toast('FarmTown', 'You posted on 212 walls. Everyone is thrilled.'); pay(20); })),
    el('div', { className: 'field' }, ...plots),
    el('div', { className: 'seeds' }, ...seeds),
    el('div', { className: 'status' }, 'Tap soil to plant (5 coins). Come back to harvest.'));
}

/* ---------- YouTube at 240p ---------- */
function youtube() {
  const video = el('canvas', { width: 160, height: 90, className: 'video', role: 'img', 'aria-label': 'A low resolution video of a cat on a keyboard' });
  const g = video.getContext('2d');
  const bar = el('progress', { max: 100, value: 0, 'aria-label': 'Video position' });
  let t = 0, playing = false, buffering = 0;
  function frame() {
    g.fillStyle = '#6b4a3a'; g.fillRect(0, 0, 160, 90); g.fillStyle = '#222'; g.fillRect(20, 60, 120, 22);
    for (let i = 0; i < 14; i += 1) { g.fillStyle = playing && (t + i * 3) % 7 === 0 ? '#ffd24a' : '#eee'; g.fillRect(24 + i * 8, 64, 6, 14); }
    const bob = playing ? Math.abs(Math.sin(t / 2)) * 4 : 0;
    g.fillStyle = '#d88b2f'; g.fillRect(58, 26 + bob, 44, 34); g.fillRect(60, 18 + bob, 10, 10); g.fillRect(90, 18 + bob, 10, 10);
    g.fillStyle = '#111'; g.fillRect(68, 36 + bob, 5, 5); g.fillRect(87, 36 + bob, 5, 5); g.fillRect(76, 46 + bob, 8, 3);
    if (buffering > 0) { g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, 160, 90); for (let i = 0; i < 8; i += 1) { g.fillStyle = `rgba(255,255,255,${((i + buffering) % 8) / 8})`; g.fillRect(78 + Math.cos(i * 0.785) * 12, 43 + Math.sin(i * 0.785) * 12, 4, 4); } }
  }
  const play = button('▶ Play', () => { playing = !playing; play.textContent = playing ? '❚❚ Pause' : '▶ Play'; });
  const page = pane('yt', 'YouTube',
    el('div', { className: 'ythead' }, el('b', {}, 'You', el('i', {}, 'Tube')), el('small', {}, 'Broadcast Yourself')),
    el('h3', {}, 'keyboard cat plays my ringtone (ORIGINAL!!)'), video, bar, play,
    el('p', {}, el('b', {}, '2,041,118'), ' views · ★★★★★'),
    el('h3', {}, 'Comments'), ...[['xX_omar_Xx', 'first!!!'], ['mei92', 'who is watching in 2009??'], ['diego_rockz', 'thumbs up if ur sister showed u this'], ['mum', 'Why are you watching a cat. Exam tomorrow.']].map(([who, text]) => el('p', { className: 'comment' }, el('b', {}, who), ` ${text}`)));
  const made = appWindow('yt', 'YouTube - Broadcast Yourself', 'tube', '', 480, page);
  if (!made) return;
  frame();
  every(() => {
    if (!open.has('yt')) return false;
    if (buffering > 0) buffering -= 1;
    else if (playing) { t += 1; if (t === 30) found('keyboardcat'); bar.value = (bar.value + 1) % 100; if (t % 4 === 0 && !muted) note([72, 76, 79, 84][(t / 4) % 4], 0, 0.2, 'square', 0.03); if (t % 45 === 20) buffering = 16; }
    frame();
    return true;
  }, 160);
}

/* ---------- BlackBerry Messenger ---------- */
function bbm() {
  const [log, replies] = chatBody('Sam', [
    ['whats ur BB pin', [['its 2A9F41C7', 'added u. dont give it to rahul'], ['why should i tell u', 'bc i can see u read my msg. R means read']]],
    ['u coming saturday? match at mine', [['only if theres pizza', 'obviously theres pizza'], ['parents say no', 'tell them its group study']]],
    ['did u see the news about michael jackson', [['yeah cant believe it', 'been playing thriller all day'], ['my status says RIP', 'saw it. everyones does']]],
  ]);
  const win = appWindow('bbm', 'BlackBerry Messenger - Sam', 'bbm', 'bbmwin', 360,
    el('div', { className: 'bar2' }, el('span', {}, el('b', {}, 'Sam'), ' ~ "stuck in traffic" 🔴'), button('PING!!!', () => { found('ping'); buzz(); const w = open.get('bbm').node; w.classList.remove('shake'); void w.offsetWidth; w.classList.add('shake'); log.append(el('p', { className: 'ping' }, 'PING!!!')); log.scrollTop = log.scrollHeight; })),
    log, replies);
  return win;
}

/* ---------- The iPod, syncing ---------- */
const SONGS_2009 = [['I Gotta Feeling', 'The Black Eyed Peas'], ['Poker Face', 'Lady Gaga'], ['Jai Ho', 'A.R. Rahman'], ['Masakali', 'A.R. Rahman, Mohit Chauhan'], ['Love Story', 'Taylor Swift'], ['Use Somebody', 'Kings of Leon'], ['All Izz Well', '3 Idiots'], ['Empire State of Mind', 'Jay-Z, Alicia Keys']];
function itunes() {
  const bar = el('progress', { max: 100, value: 0, 'aria-label': 'Sync progress' });
  const state = el('span', {}, 'iPod connected. 7.4 GB free.');
  const sync = button('Sync iPod', () => {
    sync.disabled = true;
    every(() => {
      if (!open.has('itunes')) return false;
      bar.value += 4; state.textContent = `Copying song ${Math.ceil(bar.value * 2.14)} of 214. Do not disconnect.`;
      if (bar.value < 100) return true;
      found('synced'); state.textContent = 'iPod sync is complete. OK to disconnect.'; signedIn(); return false;
    }, 250);
  });
  appWindow('itunes', 'iTunes', 'music', '', 480,
    el('div', { className: 'bar2' }, sync, state), bar,
    pane('songs', 'Songs', el('h3', {}, 'Recently added, 2009'), el('ol', {}, ...songList(SONGS_2009))),
    el('div', { className: 'status' }, '214 songs, 13.2 hours. Some with no album art.'));
}

/* ---------- Mail, photos, what happened ---------- */
function mailbox(id, title, address, rows, foot) {
  const page = pane('gm', title);
  const list = () => page.replaceChildren(el('div', { className: 'gmhead' }, el('b', {}, 'Gmail'), el('span', {}, address)),
    ...rows.map((m) => button('', () => page.replaceChildren(button('← Inbox', list), el('h3', {}, m[1]), el('p', {}, el('b', {}, m[0])), ...m[2].map((t) => el('p', {}, t))), 'mail')),
    el('p', { className: 'store' }, foot));
  list();
  [...page.querySelectorAll('.mail')].forEach((b, i) => b.append(el('b', {}, rows[i][0]), el('span', {}, rows[i][1])));
  const again = () => { list(); [...page.querySelectorAll('.mail')].forEach((b, i) => b.append(el('b', {}, rows[i][0]), el('span', {}, rows[i][1]))); };
  page.addEventListener('click', (e) => { if (e.target.textContent === '← Inbox') again(); });
  appWindow(id, title, 'mail', '', 520, page);
}
const mail2009 = () => mailbox('mail9', 'Gmail - Inbox', 'me@gmail.example', [
  ['Chloe', 'FLIGHT BOOKED!!!', ['landing terminal 1, 14 December. bring snacks']],
  ['Facebook', 'Sam tagged you in 23 photos', ['Untag yourself before your relatives see.']],
  ['University of Life', 'Your application has been received', ['Please do not reply to this email.']],
  ['Mum', 'fwd: fwd: drinking warm water in the morning', ['Beta please read. Very important.']],
], 'You are using 312 MB of your 7400 MB.');

const album = (id, title, shots) => folder(id, title, ...shots.map(([kind, name]) => el('figure', {}, photo(kind, ''), el('figcaption', {}, name))));
const photos2009 = () => album('pics', 'Photos', [['fireworks', 'farewell_001.JPG'], ['cake', 'farewell_002.JPG (red eye)'], ['beach', 'JBR.JPG'], ['cat', 'billu_still_fat.JPG']]);

const W = 'https://en.wikipedia.org/wiki/';
function helpWindow(id, when, facts) {
  appWindow(id, `What happened in ${when}`, 'help', '', 480, pane('help', 'Facts',
    el('p', {}, 'Names of real services, games, songs and events are here because they were part of the time. This page is not made by or connected with any of them. The people and messages are invented, and every drawing and sound is our own.'),
    ...facts.flatMap(([title, text, page]) => [el('h3', {}, title), el('p', {}, `${text} `, el('a', { href: W + page, target: '_blank', rel: 'noopener' }, 'Read more'))])));
}
const help2009 = () => helpWindow('help9', '2009', [
  ['25 June: Michael Jackson dies', 'News of his death swamped search engines and social sites.', 'Death_of_Michael_Jackson'],
  ['9 September: the Dubai Metro opens', 'Driverless trains start running on the Red Line on 9/9/09.', 'Dubai_Metro'],
  ['February: Jai Ho wins an Oscar', 'A.R. Rahman wins for the music of Slumdog Millionaire.', '81st_Academy_Awards'],
  ['FarmVille', 'Launched on Facebook in June, it filled feeds with requests from neighbours.', 'FarmVille'],
  ['BlackBerry Messenger', 'Friends swapped PIN codes instead of phone numbers.', 'BBM_(software)'],
]);

COMPUTERS[2009] = {
  clock: '9:41 PM', date: 'Fri 20 Nov', foot: 'college applications, 2009',
  apps: () => [['web', os === 'mac' ? 'Safari' : 'Internet', () => browse(2009, os === 'mac' ? 'Safari' : 'Internet')], ['fb', 'Facebook', facebook], ['farm', 'FarmTown', farm], ['tube', 'YouTube', youtube], ['bbm', 'BBM', bbm],
    ['ipod', 'iTunes', itunes], ['mail', 'Gmail', mail2009], ['folder', os === 'mac' ? 'iPhoto' : 'Photos', photos2009],
    ['paint', os === 'mac' ? 'Paintbrush' : 'Paint', paint], ['help', 'About 2009', help2009]],
  start() {
    facebook();
    later(() => { signedIn(); toast('Sam is online', 'and wants help with a fence.'); }, 2500);
    later(() => { message(); toast('BBM', 'Sam: PING!!!'); }, 7000);
  },
};
