// 2014: tiles and flat colour. WhatsApp, Vine, 2048, a flappy duck and the year of the selfie.
const flat = (bg, body) => svg(`<rect width="32" height="32" rx="7" fill="${bg}"/>${body}`);
Object.assign(ICON, {
  wa: flat('#1f9d63', '<path d="M5 7h22v15H15l-7 5v-5H5z" fill="#fff"/><path d="M9 15l3 3 6-7M15 17l1 1 6-7" fill="none" stroke="#2b8fd6" stroke-width="2"/>'),
  vine: flat('#00856a', '<path d="M8 14a8 8 0 0 1 14-4M24 18a8 8 0 0 1-14 4" fill="none" stroke="#fff" stroke-width="3"/><path d="M24 5v7h-7zM8 27v-7h7z" fill="#fff"/>'),
  duck: flat('#4ec0ca', '<circle cx="15" cy="17" r="8" fill="#ffd62e"/><circle cx="18" cy="14" r="3" fill="#fff"/><circle cx="19" cy="14" r="1.4"/><path d="M22 17h7v4h-7z" fill="#f5821f"/><path d="M4 27h24" stroke="#5c9e31" stroke-width="4"/>'),
  grid: flat('#edc22e', '<text x="16" y="21" font-size="13" font-weight="700" text-anchor="middle" fill="#fff" font-family="sans-serif">2048</text>'),
  camera: flat('#5b6ee1', '<rect x="5" y="10" width="22" height="15" rx="3" fill="#fff"/><path d="M11 10l2-4h6l2 4" fill="#fff"/><circle cx="16" cy="17.5" r="5" fill="#5b6ee1"/>'),
  stream: flat('#3b2f6b', '<path d="M7 20v-4a9 9 0 0 1 18 0v4" fill="none" stroke="#fff" stroke-width="2.6"/><rect x="5" y="18" width="6" height="9" rx="2" fill="#ffd166"/><rect x="21" y="18" width="6" height="9" rx="2" fill="#ffd166"/>'),
});

/* ---------- WhatsApp: blue ticks arrive this year ---------- */
function whatsapp() {
  const [log, replies] = chatBody('Chloe', [
    ['did u see the blue ticks?? now u know ive read it', [['this is the end of privacy', 'u cant ignore me anymore 😂'], ['ill just never open ur msgs', 'i can see ur last seen also']]],
    ['ok do the ice bucket thing. i nominated u', [['its literally december', 'no excuses. 24 hours'], ['ill donate instead', 'boring but fine']]],
    ['send pic of ur office fit', [['📷 (mirror selfie)', 'why is the flash on'], ['no', 'ok then i send mine. 14 of them']]],
  ], 'good morning ☀️🌹 (forwarded)');
  appWindow('wa', 'WhatsApp - Chloe', 'wa', 'wawin', 400, el('div', { className: 'bar2 wahead' }, el('span', {}, el('b', {}, 'Chloe'), el('small', {}, ' last seen today at 9:12 AM')), el('small', {}, 'Old classmates (187 unread)')), log, replies);
}

/* ---------- Vine: six seconds, forever ---------- */
function vine() {
  const c = el('canvas', { width: 160, height: 160, className: 'video square', role: 'img', 'aria-label': 'A six second looping clip of a dog jumping into a pile of leaves' });
  const g = c.getContext('2d');
  const loops = el('b', {}, '2,310,004');
  let t = 0, n = 2310004, sound = false;
  const hear = button('🔇 Tap for sound', () => { sound = !sound; hear.textContent = sound ? '🔊 Sound on' : '🔇 Tap for sound'; });
  const made = appWindow('vine', 'Vine', 'vine', '', 380, pane('vine', 'Vine', el('p', {}, el('b', {}, 'omar_does_vines'), ' when mum says the guests are leaving ', el('i', {}, '#relatable')), c, el('p', {}, loops, ' loops'), hear));
  if (!made) return;
  every(() => {
    if (!open.has('vine')) return false;
    t = (t + 1) % 60;
    g.fillStyle = '#9fd3f0'; g.fillRect(0, 0, 160, 160); g.fillStyle = '#6ea84a'; g.fillRect(0, 120, 160, 40);
    const x = Math.min(t * 3.2, 112), y = t < 35 ? 100 - Math.sin(t / 35 * Math.PI) * 62 : 108;
    g.fillStyle = '#8a5a30'; g.fillRect(x - 12, y, 28, 14); g.fillRect(x + 10, y - 9, 12, 12); g.fillRect(x - 10, y + 14, 5, 7); g.fillRect(x + 8, y + 14, 5, 7);
    for (let i = 0; i < 40; i += 1) { const burst = t >= 35 ? (t - 35) * (i % 5) * 0.7 : 0; g.fillStyle = ['#e2721f', '#c9431c', '#e8b12a'][i % 3]; g.fillRect(95 + (i * 13) % 44 + (i % 2 ? burst : -burst), 112 + (i * 7) % 16 - burst, 6, 4); }
    if (t === 0) { n += 1; loops.textContent = n.toLocaleString('en-US'); }
    if (sound && t % 15 === 0) note([60, 64, 67, 72][t / 15], 0, 0.2, 'square', 0.04);
    return true;
  }, 100);
}

/* ---------- The flappy duck ---------- */
function flappy() {
  const c = el('canvas', { width: 160, height: 220, className: 'video tall', tabIndex: 0, 'aria-label': 'Flappy duck game. Tap or press space to flap.' });
  const g = c.getContext('2d');
  const score = el('div', { className: 'status', 'aria-live': 'polite' }, 'Tap to flap');
  let y = 100, v = 0, pipes = [], points = 0, best = 0, on = false;
  const draw = () => {
    g.fillStyle = '#70c5ce'; g.fillRect(0, 0, 160, 220); g.fillStyle = '#5c9e31';
    pipes.forEach(([x, gap]) => { g.fillRect(x, 0, 26, gap); g.fillRect(x, gap + 70, 26, 220); });
    g.fillStyle = '#ded895'; g.fillRect(0, 206, 160, 14);
    g.fillStyle = '#ffd62e'; g.fillRect(36, y, 14, 12); g.fillStyle = '#fff'; g.fillRect(44, y + 1, 5, 5); g.fillStyle = '#111'; g.fillRect(46, y + 2, 2, 2); g.fillStyle = '#f5821f'; g.fillRect(47, y + 7, 8, 4);
    g.fillStyle = '#fff'; g.font = '700 22px sans-serif'; g.fillText(String(points), 74, 30);
  };
  const flap = (e) => {
    e?.preventDefault();
    if (!on) { y = 100; pipes = [[180, 60]]; points = 0; on = true; }
    v = -4.2; note(76, 0, 0.05, 'square', 0.04);
  };
  c.addEventListener('pointerdown', flap);
  c.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'ArrowUp') flap(e); });
  const made = appWindow('flap', 'Flappy Duck', 'duck', 'flappy', 340, el('div', { className: 'stage' }, c), score);
  if (!made) return;
  draw();
  every(() => {
    if (!open.has('flap')) return false;
    if (!on || open.get('flap').node.hidden) return true;
    v += 0.42; y += v;
    pipes.forEach((p) => { p[0] -= 2.2; if (p[0] < 36 && !p[2]) { p[2] = true; points += 1; note(88, 0, 0.08); } });
    if (pipes[pipes.length - 1][0] < 80) pipes.push([170, 25 + Math.random() * 90]);
    pipes = pipes.filter(([x]) => x > -30);
    if (y > 194 || y < -10 || pipes.some(([x, gap]) => x < 50 && x + 26 > 36 && (y < gap || y + 12 > gap + 70))) { on = false; best = Math.max(best, points); buzz(); score.textContent = `Score ${points}. Best ${best}. Tap to try again.`; }
    draw();
    return true;
  }, 33);
}

/* ---------- 2048 ---------- */
function game2048() {
  let cells = Array(16).fill(0), points = 0;
  const board = el('div', { className: 'board', role: 'img' });
  const score = el('b', {}, '0');
  const add = () => { const free = cells.flatMap((v, i) => (v ? [] : [i])); if (free.length) cells[free[Math.random() * free.length | 0]] = Math.random() < 0.9 ? 2 : 4; };
  const draw = () => {
    board.replaceChildren(...cells.map((v) => el('span', { className: v ? `t${Math.min(v, 2048)}` : '' }, v ? String(v) : '')));
    board.setAttribute('aria-label', `2048 board: ${[0, 4, 8, 12].map((r) => cells.slice(r, r + 4).join(' ')).join(', ')}`);
    score.textContent = points;
  };
  function slide(dir) {
    const before = cells.join();
    for (let n = 0; n < 4; n += 1) {
      const idx = [0, 1, 2, 3].map((k) => (dir === 'left' ? n * 4 + k : dir === 'right' ? n * 4 + 3 - k : dir === 'up' ? k * 4 + n : (3 - k) * 4 + n));
      const line = idx.map((i) => cells[i]).filter(Boolean);
      for (let i = 0; i < line.length - 1; i += 1) if (line[i] === line[i + 1]) { line[i] *= 2; points += line[i]; line.splice(i + 1, 1); }
      idx.forEach((i, k) => { cells[i] = line[k] || 0; });
    }
    if (cells.join() !== before) { add(); click(); draw(); }
  }
  let from = null;
  board.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; board.setPointerCapture(e.pointerId); });
  board.addEventListener('pointerup', (e) => { if (!from) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; from = null; if (Math.max(Math.abs(dx), Math.abs(dy)) > 20) slide(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); });
  const made = appWindow('g2048', '2048', 'grid', '', 340,
    el('div', { className: 'bar2' }, el('span', {}, 'Score ', score), button('New game', () => { cells.fill(0); points = 0; add(); add(); draw(); })),
    el('div', { className: 'stage' }, board),
    el('div', { className: 'seeds' }, ...[['left', '←'], ['up', '↑'], ['down', '↓'], ['right', '→']].map(([d, sign]) => { const b = button(sign, () => slide(d)); b.setAttribute('aria-label', `Slide ${d}`); return b; })));
  if (!made) return;
  made.node.addEventListener('keydown', (e) => { const d = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key]; if (d) { e.preventDefault(); slide(d); } });
  add(); add(); draw();
}

/* ---------- Selfies, with filters ---------- */
function selfie() {
  const c = el('canvas', { width: 24, height: 24, className: 'video square', role: 'img', 'aria-label': 'Your selfie' });
  avatar(c, 'me');
  let likes = 3;
  const count = el('p', {}, '♥ 3 likes');
  const filters = [['Normal', 'none'], ['Valencia', 'sepia(.35) saturate(1.4) brightness(1.08)'], ['Nashville', 'sepia(.25) hue-rotate(-20deg) contrast(.9) brightness(1.15)'], ['Inkwell', 'grayscale(1) contrast(1.15)']]
    .map(([name, css]) => button(name, () => { c.style.filter = css; }));
  appWindow('selfie', 'Camera - selfie', 'camera', '', 380, pane('vine', 'Selfie', c, el('div', { className: 'seeds' }, ...filters),
    button('Post it  #nofilter #selfie', () => { signedIn(); every(() => { likes += 7; count.textContent = `♥ ${likes} likes`; return likes < 87 && open.has('selfie'); }, 300); }), count));
}

/* ---------- Music that is no longer yours ---------- */
const SONGS_2014 = [['Happy', 'Pharrell Williams'], ['Let It Go', 'Idina Menzel'], ['Boshret Kheir', 'Hussain Al Jassmi'], ['Baby Doll', 'Meet Bros, Kanika Kapoor'], ['Shake It Off', 'Taylor Swift'], ['All About That Bass', 'Meghan Trainor'], ['Tum Hi Ho', 'Arijit Singh'], ['Rather Be', 'Clean Bandit']];
function stream() {
  appWindow('stream', 'Spotify', 'stream', 'darkwin', 440,
    pane('songs', 'Playlist', el('h3', {}, 'songs for the metro'), el('ol', {}, ...songList(SONGS_2014))),
    el('div', { className: 'status' }, 'Free plan. An advert plays after the next song.'));
}

const mail2014 = () => mailbox('mail14', 'Gmail - Inbox', 'me@gmail.example', [
  ['LinkedIn', 'You appeared in 3 searches this week', ['See who is looking. (Premium only.)']],
  ['Mei', 'save the date!!!', ['June. Lisbon. Three days. Start practising the group dance.']],
  ['HR', 'Welcome to your first week', ['Your lanyard is at reception.']],
  ['Candy Crush', 'Sam sent you a life', ['You did not ask for this life.']],
], 'You are using 4.1 GB of your 15 GB.');
const photos2014 = () => album('pics', 'Photos', [['beach', 'IMG_2041 (Valencia).jpg'], ['cake', 'IMG_2042.jpg'], ['cat', 'IMG_2043 billu, senior.jpg'], ['fireworks', 'IMG_2044 NYE.jpg']]);
const help2014 = () => helpWindow('help14', '2014', [
  ['February: Flappy Bird is pulled', 'Its maker took the hit game out of the app stores at its height.', 'Flappy_Bird'],
  ['March: a selfie from the Oscars', 'A group selfie posted by Ellen DeGeneres became the most shared tweet of its time.', 'Ellen%27s_Oscar_selfie'],
  ['Summer: the Ice Bucket Challenge', 'People soaked themselves and nominated friends to raise money for ALS.', 'Ice_Bucket_Challenge'],
  ['September: India reaches Mars', 'The Mars Orbiter Mission reaches orbit on the first try.', 'Mars_Orbiter_Mission'],
  ['November: blue ticks', 'WhatsApp starts showing when a message has been read.', 'WhatsApp'],
]);

COMPUTERS[2014] = {
  clock: '9:15 AM', date: 'Thu 11 Dec', foot: 'first job, 2014',
  apps: () => [['globe', os === 'mac' ? 'Safari' : 'Chrome', () => browse(2014, os === 'mac' ? 'Safari' : 'Chrome')], ['wa', 'WhatsApp', whatsapp], ['vine', 'Vine', vine], ['camera', os === 'mac' ? 'Photo Booth' : 'Camera', selfie], ['duck', 'Flappy Duck', flappy],
    ['grid', '2048', game2048], ['stream', 'Spotify', stream], ['mail', 'Gmail', mail2014], ['folder', 'Photos', photos2014], ['tube', 'YouTube', youtube], ['help', 'About 2014', help2014]],
  start() {
    whatsapp();
    later(() => { message(); toast('Family group', 'Mum: 🌹🌹 good morning sweetheart'); }, 3000);
    later(() => toast('Updates are ready', 'Your computer will restart. Probably mid-sentence.'), 9000);
  },
};
