// More of 2004. Service and song names are real and appear as text only; every drawing and sound is ours.
// Nothing here asks for a password or sends anything anywhere.
Object.assign(ICON, {
  mail: svg('<rect x="3" y="7" width="26" height="18" fill="#fff" stroke="#24488c" stroke-width="2"/><path d="M3 8l13 10L29 8" fill="none" stroke="#24488c" stroke-width="2"/><circle cx="25" cy="24" r="6" fill="#f08a1d"/>'),
  people: svg('<rect x="2" y="3" width="28" height="26" rx="6" fill="#c8327d"/><circle cx="12" cy="13" r="5" fill="#fff"/><circle cx="21" cy="13" r="4" fill="#ffd1e6"/><path d="M5 27c0-9 14-9 14 0zM18 27c0-7 10-7 10 0z" fill="#fff"/>'),
  share: svg('<circle cx="16" cy="16" r="14" fill="#86c93a" stroke="#3b6b0e"/><path d="M16 6v14M9 14l7 8 7-8" fill="none" stroke="#fff" stroke-width="4"/>'),
  paint: svg('<path d="M4 17C4 7 28 3 29 15c.5 7-8 3-9 8s-2 7-8 5S4 24 4 17z" fill="#e8c58a" stroke="#7a5a20"/><circle cx="11" cy="13" r="3" fill="#d22"/><circle cx="19" cy="10" r="3" fill="#2a5"/><circle cx="25" cy="15" r="2.5" fill="#24c"/><circle cx="10" cy="21" r="2.5" fill="#fc0"/>'),
  snake: svg('<rect x="8" y="2" width="16" height="28" rx="5" fill="#33415e"/><rect x="10" y="6" width="12" height="11" fill="#9bbc5a"/><path d="M12 14h6v-4h2" fill="none" stroke="#23320f" stroke-width="2"/><path d="M11 21h2m3 0h2m3 0h0M11 25h2m3 0h2" stroke="#cfd6e6" stroke-width="2"/>'),
  note: svg('<path fill="#fff" stroke="#556" d="M7 3h14l5 5v21H7z"/><path d="M10 11h13M10 15h13M10 19h13M10 23h8" stroke="#4a6fc4" stroke-width="1.5"/>'),
});

function toolbar() {
  return el('div', { className: 'toolbar', 'aria-hidden': 'true' },
    ...[['←', 'Back'], ['→', ''], ['✕', ''], ['↻', ''], ['⌂', ''], ['★', 'Favourites']].map(([sign, name]) => el('span', {}, el('i', {}, sign), name)));
}
function webWindow(id, title, address, icon, cls, page) {
  return makeWindow(id, title, icon,
    (W, H) => (phone() ? [4, 30, W - 8, H - 34] : [Math.max(120, W / 2 - 340), 24, Math.min(680, W - 140), H - 40]), cls,
    menubar('File', 'Edit', 'View', 'Favourites', 'Help'), toolbar(),
    el('div', { className: 'address' }, 'Address', el('span', {}, address)),
    page, el('div', { className: 'status' }, 'Done'));
}

/* ---------- Hotmail, then the Gmail invite ---------- */
const MAIL = [
  { from: 'Sam', subject: 'i got u a gmail invite!!!', size: 4, body: ['ok so it is 1 GB. ONE. GIGABYTE. u never have to delete anything again', 'its invite only so dont tell omar'], invite: true },
  { from: 'Chloe', subject: 'FW: FW: FW: send this to 10 ppl or else', size: 310, body: ['>>>> THIS IS NOT A JOKE', '>>>> a girl in Ohio did not forward this and her crush never msged her again', '>>>> send 2 10 ppl in 5 minutes and ur name will apear on screen', '>>>> sorry i had to :('] },
  { from: 'Mum', subject: 'DONT DELETE (recipe)', size: 12, body: ['Sweetheart, this is your gran’s lasagne recipe. Print it. Also is the computer switched off?'] },
  { from: 'Diego', subject: 'pics from the beach!!!', size: 940, body: ['attached: DSC00012.jpg, DSC00013.jpg, DSC00014.jpg', 'took 40 mins to send. say thank u'], attach: true },
  { from: 'Birthday e-card', subject: 'Someone sent u an e-card!', size: 220, body: ['🎂 HAPPY BIRTHDAY!!! (the cake is animated, please wait)', 'love, Sam xoxo'] },
  { from: 'MSN Hotmail Staff', subject: 'Your mailbox is almost full', size: 6, body: ['You are using most of your 2 MB. Messages sent to you may be returned. Delete old mail to make room.'] },
  { from: 'orkut', subject: 'mei wrote in your scrapbook', size: 3, body: ['You have 1 new scrap. Open Orkut from the desktop to read it.'] },
];
let mail = MAIL.slice();
function hotmail() {
  const page = el('div', { className: 'pane page hm', tabIndex: 0, 'aria-label': 'Hotmail' });
  function inbox() {
    const used = mail.reduce((sum, m) => sum + m.size, 210);
    const meter = el('div', { className: 'meter', role: 'img', 'aria-label': `${Math.round(used / 20.48)} percent of 2 MB used` }, el('i'));
    meter.firstChild.style.width = `${Math.min(100, used / 20.48)}%`;
    page.replaceChildren(el('div', { className: 'hmhead' }, el('b', {}, 'MSN Hotmail'), el('span', {}, 'me@hotmail.example')),
      el('div', { className: 'tabs' }, el('span', { className: 'on' }, 'Inbox'), el('span', {}, 'Compose'), el('span', {}, 'Contacts')),
      el('div', { className: 'quota' }, `${Math.round(used / 20.48)}% of 2 MB`, meter),
      ...(mail.length ? mail.map((m) => el('button', { type: 'button', className: 'mail', onclick: () => read(m) },
        el('b', {}, m.from), el('span', {}, m.subject), el('small', {}, `${m.size} KB`))) : [el('p', { className: 'empty' }, 'Your inbox is empty. 0% full. Enjoy it, it will not last.')]));
  }
  function read(m) {
    click();
    page.replaceChildren(
      el('div', { className: 'hmhead' }, el('b', {}, 'MSN Hotmail')),
      el('div', { className: 'acts' },
        el('button', { type: 'button', className: 'btn', onclick: inbox }, 'Back to Inbox'),
        el('button', { type: 'button', className: 'btn', onclick: () => { mail = mail.filter((x) => x !== m); inbox(); } }, 'Delete')),
      el('h3', {}, m.subject), el('p', { className: 'from' }, `From: ${m.from}`),
      ...m.body.map((line) => el('p', {}, line)),
      ...(m.attach ? [photo('beach', '18/07/04'), photo('cake', '02/03/04')] : []),
      ...(m.invite ? [el('button', { type: 'button', className: 'btn', onclick: gmail }, 'Accept the Gmail invite')] : []));
    page.scrollTop = 0;
  }
  if (!webWindow('hotmail', 'MSN Hotmail - Inbox', 'http://www.hotmail.com', 'mail', '', page)) return;
  inbox();
}
function gmail() {
  const page = el('div', { className: 'pane page gm', tabIndex: 0, 'aria-label': 'Gmail' });
  const rows = [['Gmail Team', 'Gmail is different. Here’s what you need to know.'], ['Sam (3)', 'did u get in?? — is it actually 1 gb'], ['Mei', 'INVITE ME INVITE ME — please please please'], ['me, Diego (12)', 'Re: Re: Re: football on saturday?']];
  const left = el('b', {}, '6');
  page.append(
    el('div', { className: 'gmhead' }, el('b', {}, 'Gmail'), el('small', {}, 'BETA'), el('span', {}, 'me@gmail.example')),
    el('div', { className: 'search' }, el('span', {}, ''), el('button', { type: 'button', className: 'btn', onclick: () => toast('Search Mail', 'Found everything. That is the whole point.') }, 'Search Mail')),
    el('p', { className: 'labels' }, el('b', {}, 'Inbox (4)'), ' · Starred · Sent Mail · All Mail · Spam'),
    ...rows.map(([who, what], i) => el('p', { className: i < 2 ? 'conv new' : 'conv' }, el('span', { 'aria-hidden': 'true' }, i === 0 ? '★' : '☆'), el('b', {}, who), el('em', {}, what))),
    el('p', { className: 'store' }, 'You are using 0 MB (0%) of your 1000 MB.'),
    el('p', { className: 'store' }, 'Invite a friend to Gmail: ', left, ' left '),
    el('button', { type: 'button', className: 'btn', onclick: () => { if (+left.textContent > 0) { left.textContent -= 1; signedIn(); toast('Invite sent', 'You are now very popular.'); } } }, 'Send an invite'));
  webWindow('gmail', 'Gmail - Inbox', 'http://gmail.google.com', 'mail', '', page);
}

/* ---------- Orkut ---------- */
function orkut() {
  const page = el('div', { className: 'pane page ok', tabIndex: 0, 'aria-label': 'Orkut' });
  const scraps = el('div');
  const scrap = (who, text) => el('p', { className: 'scrap' }, el('b', {}, `${who}: `), text);
  scraps.append(
    scrap('mei', 'hiiiii!!! long time no scrap. scrap me back ok'),
    scrap('diego', 'frandship? (joking. its diego)'),
    scrap('tom_the_rockstar', 'nice profile dude, plz write testimonial 4 me'));
  const input = el('input', { maxLength: 80, placeholder: 'write a scrap...', 'aria-label': 'Your scrap' });
  page.append(
    el('div', { className: 'okhead' }, el('b', {}, 'orkut'), el('span', {}, 'Home · Friends · Communities')),
    el('p', { className: 'fort' }, el('b', {}, 'Today’s fortune: '), 'A good time to finish up old tasks.'),
    el('p', {}, 'fans: 3 · trusty 🙂🙂🙂 · cool 🧊🧊 · sexy (hidden, parents use this computer)'),
    el('h3', {}, 'Scrapbook'), scraps,
    el('form', { onsubmit: (e) => { e.preventDefault(); if (!input.value.trim()) return; scraps.prepend(scrap('me', input.value.trim())); input.value = ''; signedIn(); } }, input, el('button', { type: 'submit', className: 'btn' }, 'post scrap')),
    el('h3', {}, 'My communities'),
    el('ul', {}, ...['I hate waking up early (2,41,338)', 'Ronaldinho fan club (9,02,115)', 'I love my mom (but not her forwards)', 'Expat kids of Dubai (1,204)', 'Arsenal - The Invincibles (38,000)', 'I sleep in class'].map((name) => el('li', {}, name.startsWith('Arsenal') ? el('button', { type: 'button', className: 'link', onclick: invincibles }, name) : name))),
    el('p', { className: 'bad' }, 'Bad, bad server. No donut for you.'));
  webWindow('orkut', 'orkut - home', 'http://www.orkut.com', 'people', '', page);
}

/* ---------- LimeWire ---------- */
// [title and artist as the file was named, size, speed in KB/s, what it turns out to be]
const SHARE = [
  ['Usher feat. Lil Jon, Ludacris - Yeah!.mp3', 3900, 46],
  ['OutKast - Hey Ya!.mp3', 3700, 31],
  ['Britney Spears - Toxic (real).mp3', 3100, 22],
  ['O-Zone - Dragostea Din Tei numa numa.wma', 2800, 58],
  ['Linkin Park - Numb (not really, its Evanescence).mp3', 2900, 12],
  ['Dhoom Machale - Dhoom.mp3', 4600, 27],
  ['Nancy Ajram - Ah W Noss.mp3', 3300, 9],
  ['Amr Diab - Leily Nahary.mp3', 4100, 18],
  ['Strings - Najane Kyun (Spider-Man 2 Hindi).mp3', 3800, 5],
  ['Shrek 2 FULL MOVIE dvdrip.exe', 640, 90, 'virus'],
];
function limewire() {
  const rows = SHARE.map(([name, kb, speed, bad]) => {
    const bar = el('progress', { max: kb, value: 0, 'aria-label': `Downloading ${name}` });
    const state = el('small', {}, `${(kb / 1000).toFixed(1)} MB · ${speed > 40 ? 'T1' : speed > 15 ? 'Cable' : 'Modem'}`);
    const get = el('button', { type: 'button', className: 'btn', 'aria-label': `Download ${name}`, onclick: () => {
      get.disabled = true;
      let done = 0;
      const tick = setInterval(() => {
        if (!open.has('lime')) { clearInterval(tick); return; }
        done = Math.min(kb * (bad ? 1 : 0.99), done + speed * 3);
        bar.value = done;
        if (bad && done >= kb) { clearInterval(tick); state.textContent = 'Complete. Oh no.'; found('virus'); buzz(); toast('Norton AntiVirus', 'Virus detected in the family computer. Who did this?', 'tip'); return; }
        const secs = Math.round((kb - done) / speed);
        if (done >= kb * 0.99) { clearInterval(tick); state.textContent = 'Stuck at 99%. Need more sources.'; return; }
        state.textContent = `${speed} KB/s · ${secs > 60 ? `${Math.ceil(secs / 60)} min` : `${secs} sec`} left`;
      }, 400);
    } }, 'Get');
    const find = el('a', { href: `https://www.youtube.com/results?search_query=${encodeURIComponent(name.replace(/\.\w+$|\(.*?\)/g, ''))}`, target: '_blank', rel: 'noopener' }, 'hear the real one');
    return el('li', {}, el('div', {}, el('b', {}, name), state, bar, ...(bad ? [] : [find])), get);
  });
  makeWindow('lime', 'LimeWire: search results for "songs 2004"', 'share',
    (W, H) => (phone() ? [4, 40, W - 8, H - 44] : [W / 2 - 220, 40, 520, H - 60]), '',
    menubar('File', 'View', 'Navigation', 'Resources', 'Help'),
    el('ul', { className: 'pane share', tabIndex: 0 }, ...rows),
    el('div', { className: 'status' }, 'Turbo-Charged connection · sharing 3 files'));
}

/* ---------- My Music: the CDs burned for friends ---------- */
const CDS = [
  ['SUMMER MIX 04 !!', '#cfe3ff', ['Yeah! - Usher', 'Toxic - Britney Spears', 'Hey Ya! - OutKast', 'This Love - Maroon 5', 'Dragostea Din Tei - O-Zone', 'In the Shadows - The Rasmus']],
  ['desi hits (dont touch)', '#ffe0b8', ['Dhoom Machale', 'Main Hoon Na', 'Kal Ho Naa Ho', 'Kaanta Laga (remix)', 'Najane Kyun - Strings']],
  ['road trip, arabic mix', '#d8f5c8', ['Leily Nahary - Amr Diab', 'Ah W Noss - Nancy Ajram', 'Didi - Khaled', 'Akhasmak Ah - Nancy Ajram']],
];
const mymusic = () => makeWindow('cds', 'My Music', 'folder',
  (W, H) => (phone() ? [8, 40, W - 16, H - 50] : [170, 50, 520, H - 80]), '',
  menubar('File', 'Edit', 'View', 'Favourites', 'Tools'),
  el('div', { className: 'pane cds', tabIndex: 0 },
    el('button', { type: 'button', className: 'btn', onclick: () => player(false) }, 'Open the music player'),
    ...CDS.map(([label, tint, tracks]) => {
      const disc = el('div', { className: 'disc' }, el('span', {}, label));
      disc.style.setProperty('--tint', tint);
      return el('section', {}, disc, el('ol', {}, ...tracks.map((t) => el('li', {}, t))));
    })),
  el('div', { className: 'status' }, `${CDS.length} burned CDs`));

/* ---------- Paint ---------- */
function paint() {
  const c = el('canvas', { width: 240, height: 200, className: 'sheet', 'aria-label': 'Drawing area' });
  const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 240, 200);
  let colour = '#000', last = null;
  const at = (e) => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * 240 / r.width | 0, (e.clientY - r.top) * 200 / r.height | 0]; };
  const dab = ([x, y]) => {
    const [px, py] = last || [x, y];
    const steps = Math.max(Math.abs(x - px), Math.abs(y - py), 1);
    g.fillStyle = colour;
    for (let i = 0; i <= steps; i += 1) g.fillRect(px + (x - px) * i / steps - 1 | 0, py + (y - py) * i / steps - 1 | 0, colour === '#fff' ? 9 : 2, colour === '#fff' ? 9 : 2);
    last = [x, y];
  };
  c.addEventListener('pointerdown', (e) => { c.setPointerCapture(e.pointerId); last = null; dab(at(e)); });
  c.addEventListener('pointermove', (e) => { if (e.buttons) dab(at(e)); });
  const names = { '#000': 'black', '#f00': 'red', '#ff0': 'yellow', '#0a0': 'green', '#00f': 'blue', '#f0f': 'pink', '#fff': 'eraser' };
  const swatches = Object.entries(names).map(([hex, name]) => {
    const b = el('button', { type: 'button', 'aria-label': name, 'aria-pressed': String(hex === colour), onclick: () => { colour = hex; swatches.forEach((s) => s.setAttribute('aria-pressed', String(s === b))); } }, hex === '#fff' ? '▭' : '');
    b.style.background = hex;
    return b;
  });
  makeWindow('paint', 'untitled - Paint', 'paint',
    (W) => (phone() ? [4, 60, W - 8] : [W / 2 - 250, 60, 500]), '',
    menubar('File', 'Edit', 'View', 'Image', 'Colors', 'Help'), el('div', { className: 'easel' }, c), el('div', { className: 'swatches' }, ...swatches),
    el('div', { className: 'status' }, 'For Help, click Help Topics on the Help Menu.'));
}

/* ---------- Snake, on the family's spare phone ---------- */
function snake() {
  const lcd = el('canvas', { width: 84, height: 64, className: 'lcd', 'aria-label': 'Snake game' });
  const g = lcd.getContext('2d');
  const score = el('div', { className: 'status', 'aria-live': 'polite' }, 'Press a key to start');
  let body, way, next, food, timer = 0, points = 0;
  const cell = (x, y) => g.fillRect(x * 4 + 1, y * 4 + 1, 3, 3);
  function draw() {
    g.fillStyle = '#9bbc5a'; g.fillRect(0, 0, 84, 64);
    g.fillStyle = '#23320f';
    body.forEach(([x, y]) => cell(x, y));
    cell(...food);
  }
  const reset = () => { body = [[6, 8], [5, 8], [4, 8]]; way = next = [1, 0]; food = [14, 8]; points = 0; draw(); };
  function step() {
    if (!open.has('snake')) { clearInterval(timer); timer = 0; return; }
    if (open.get('snake').node.hidden) return;
    way = next;
    const head = [(body[0][0] + way[0] + 20) % 20, (body[0][1] + way[1] + 15) % 15];
    if (body.some(([x, y]) => x === head[0] && y === head[1])) { clearInterval(timer); timer = 0; buzz(); score.textContent = `Game over! Score: ${points}`; return; }
    body.unshift(head);
    if (head[0] === food[0] && head[1] === food[1]) {
      points += 9; if (points >= 45) found('snake'); note(88, 0, 0.06, 'square', 0.05); score.textContent = `Score: ${points}`;
      do food = [Math.random() * 20 | 0, Math.random() * 15 | 0]; while (body.some(([x, y]) => x === food[0] && y === food[1]));
    } else body.pop();
    draw();
  }
  function turn(dx, dy) {
    click();
    if (!timer) { reset(); score.textContent = 'Score: 0'; timer = setInterval(step, 190); }
    if (dx !== -way[0] || dy !== -way[1]) next = [dx, dy];
  }
  const key = (label, name, dx, dy, area) => { const b = el('button', { type: 'button', 'aria-label': name, onclick: () => turn(dx, dy) }, label); b.style.gridArea = area; return b; };
  const win = makeWindow('snake', 'Snake', 'snake',
    (W) => (phone() ? [W / 2 - 135, 50, 270] : [W / 2 - 40, 50, 270]), 'handset',
    el('div', { className: 'glass' }, lcd),
    el('div', { className: 'pad' }, key('2 ▲', 'up', 0, -1, '1 / 2'), key('◀ 4', 'left', -1, 0, '2 / 1'), key('6 ▶', 'right', 1, 0, '2 / 3'), key('8 ▼', 'down', 0, 1, '3 / 2')),
    score);
  if (!win) return;
  win.done = () => { clearInterval(timer); };
  win.node.addEventListener('keydown', (e) => { const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (d) { e.preventDefault(); turn(...d); } });
  reset();
}

/* ---------- Cheat codes, in Notepad ---------- */
const cheats = () => {
  const win = makeWindow('cheats', 'cheats.txt - Notepad', 'note',
  (W) => (phone() ? [16, 110, W - 32] : [200, 120, 360]), '',
  menubar('File', 'Edit', 'Format', 'View', 'Help'),
  el('pre', { className: 'pane txt', tabIndex: 0 }, 'GTA VICE CITY (pc) - type while playing\n\nASPIRINE           = health\nPRECIOUSPROTECTION = armour\nLEAVEMEALONE       = cops forget u\nPANZER             = TANK!!!\n\nDO NOT SAVE AFTER (omar did)\n\ntom says press L1 L2 for flying cars.\ntom lies.'));
  // The note at the very bottom is only for people who scroll that far.
  const text = win && $('pre', win.node);
  text?.addEventListener('scroll', () => { if (text.scrollTop + text.clientHeight >= text.scrollHeight - 4) found('ringtone'); });
  if (win) later(() => { if (open.has('cheats') && text.scrollHeight <= text.clientHeight + 4) found('ringtone'); }, 4000);
};

const APPS_2004 = [
  ['chat', 'Messenger', messenger], ['mail', 'Hotmail', hotmail], ['people', 'Orkut', orkut], ['web', 'Internet', browser],
  ['share', 'LimeWire', limewire], ['music', 'My Music', mymusic], ['folder', 'My Pictures', pictures], ['paint', 'Paint', paint],
  ['snake', 'Snake', snake], ['note', 'cheats.txt', cheats], ['help', 'Help 2004', help], ['bin', 'Recycle Bin', bin]];
