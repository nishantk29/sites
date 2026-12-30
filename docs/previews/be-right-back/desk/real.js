// The first two computers drawn close to the real thing: the 2004 Mac and 2009 Windows.
// Shapes, proportions and colours follow screenshots of the time; every drawing is ours.
const mine = (name, x, y, w) => { const n = el(name); n.className = `extra ${x}`; return n; };

/* =================== 2004 Mac =================== */
const gloss = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const big = (body) => `<svg viewBox="0 0 48 48" aria-hidden="true">${body}</svg>`;
const AQUA = {
  finder: big(`<defs>${gloss('af', '#bfe0ff', '#3f86d8')}</defs><path d="M4 10h15l4 5h21v27H4z" fill="url(#af)" stroke="#2a5c99"/><path d="M15 31v-7l9-7 9 7v7h-6v-5h-6v5z" fill="#fff" opacity=".9"/>`),
  compass: big(`<defs>${gloss('ac', '#d9efff', '#2f7fd6')}</defs><circle cx="24" cy="24" r="21" fill="#c9ced6" stroke="#666"/><circle cx="24" cy="24" r="17" fill="url(#ac)"/><path d="M36 12L27 27l-6-6z" fill="#e33"/><path d="M12 36l9-15 6 6z" fill="#fff"/>`),
  mail: big(`<g transform="rotate(-8 24 24)"><path d="M7 8h34v32H7z" fill="#fff" stroke="#777" stroke-dasharray="3 2" stroke-width="2"/><defs>${gloss('am', '#8fc3ff', '#e8f4ff')}</defs><path d="M11 12h26v24H11z" fill="url(#am)"/><path d="M13 26q8-12 14-4 4-6 8-4-5 1-7 9-5 6-15-1z" fill="#3a3f55"/></g>`),
  ichat: big(`<defs>${gloss('ai', '#bfe3ff', '#2b7be0')}</defs><path d="M24 5c12 0 21 7 21 16s-9 16-21 16c-3 0-5 0-8-1l-10 7 3-11c-4-3-6-7-6-11C3 12 12 5 24 5z" fill="url(#ai)" stroke="#1e5aa8"/><ellipse cx="24" cy="13" rx="15" ry="6" fill="#fff" opacity=".55"/>`),
  itunes: big(`<defs>${gloss('at', '#f4f6fa', '#aab3c4')}</defs><circle cx="23" cy="25" r="20" fill="url(#at)" stroke="#667"/><circle cx="23" cy="25" r="5" fill="#fff" stroke="#889"/><path d="M27 6l15-3v23a5.5 4.5 0 1 1-4-4V11l-7 1.500v19a5.5 4.5 0 1 1-4-4z" fill="#2fae3e" stroke="#146a22"/>`),
  iphoto: big('<path d="M5 8h34v27H5z" fill="#fff" stroke="#888"/><path d="M8 11h28v21H8z" fill="#f59a2e"/><path d="M8 32l10-13 7 8 4-4 7 9z" fill="#3b2a50"/><rect x="24" y="27" width="21" height="15" rx="3" fill="#cfd3da" stroke="#555"/><circle cx="34" cy="34.500" r="5" fill="#334" stroke="#889" stroke-width="2"/>'),
  trash: big('<path d="M11 10h26l-3 33H14z" fill="#e7ebf0" opacity=".85" stroke="#555"/><path d="M15 12l2 29M21 12l1 29M27 12l-1 29M33 12l-2 29M12 19h24M13 27h22M14 35h20" stroke="#778" fill="none"/><ellipse cx="24" cy="10" rx="14" ry="4" fill="#c8ced8" stroke="#555"/>'),
  drive: big(`<defs>${gloss('ad', '#eef0f4', '#9aa2ae')}</defs><path d="M10 6h28l5 26H5z" fill="url(#ad)" stroke="#555"/><path d="M5 32h38v10H5z" fill="#7d848f" stroke="#444"/><circle cx="37" cy="37" r="2" fill="#9f8"/>`),
  disc: big('<circle cx="24" cy="24" r="21" fill="#d9e2f5" stroke="#667"/><path d="M24 24L8 11A21 21 0 0 1 21 3z" fill="#a8ecd9"/><path d="M24 24l16 13a21 21 0 0 1-13 8z" fill="#f4bfe4"/><circle cx="24" cy="24" r="6" fill="#fff" stroke="#667"/>'),
};
const aqua = (key, inner) => { ICON[key] = AQUA[inner]; };

function finder() {
  const items = [['folder', 'Pictures', pictures], ['folder', 'Music', () => itunes04(false)], ['folder', 'Documents', cheats], ['folder', 'Movies', limewire], ['folder', 'Sites', browser], ['folder', 'Public', bin]];
  const side = [['drive', 'Family HD'], ['disc', 'SUMMER MIX'], ['finder', 'Me'], ['compass', 'Network'], ['iphoto', 'Pictures'], ['itunes', 'Music']].map(([icon, name]) => {
    const li = el('li', {}); li.innerHTML = AQUA[icon]; li.append(name); if (name === 'Me') li.className = 'on'; return li;
  });
  const grid = el('div', { className: 'pane icons', tabIndex: 0 }, ...items.map(([, name, fn]) => { const b = el('button', { type: 'button', onclick: fn }); b.innerHTML = AQUA.finder; b.append(el('span', {}, name)); return b; }));
  makeWindow('finder', 'Me', 'folder',
    (W) => (phone() ? [6, 14, W - 12, 360] : [Math.max(20, W / 2 - 580), 90, 560, 360]), 'metal finder',
    el('div', { className: 'ftools', 'aria-hidden': 'true' }, el('span', { className: 'seg' }, el('i', {}, '◀'), el('i', {}, '▶')), el('span', { className: 'seg' }, el('i', { className: 'on' }, '▦'), el('i', {}, '≡'), el('i', {}, '▥')), el('span', { className: 'seg' }, el('i', {}, '⚙▾')), el('span', { className: 'find' }, '⌕')),
    el('div', { className: 'fbody' }, el('ul', { className: 'side' }, ...side), grid),
    el('div', { className: 'status' }, `${items.length} items, 4.45 GB available`));
}

// The music program of the time: brushed metal, round buttons, a little screen and a striped list.
function itunes04(start) {
  const name = el('b', {}), sub = el('span', {}, 'Elapsed time 0:00'), bar = el('progress', { max: 100, value: 0, 'aria-label': 'Song position' });
  const rows = el('ul', { className: 'pane tracks', tabIndex: 0 });
  let secs = 0;
  const show = () => {
    name.textContent = TUNES[current][0];
    play.textContent = playing >= 0 ? '❚❚' : '▶';
    play.setAttribute('aria-label', playing >= 0 ? 'Stop' : 'Play');
    [...rows.querySelectorAll('button')].forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
  };
  const go = (i) => { secs = 0; playTune(i); show(); };
  const round = (label, aria, fn) => el('button', { type: 'button', 'aria-label': aria, onclick: fn }, label);
  const play = round('▶', 'Play', () => { if (playing >= 0) { stopMusic(); show(); } else go(current); });
  rows.append(...TUNES.map((t, i) => el('li', {}, el('button', { type: 'button', onclick: () => go(i) }, el('span', {}, t[0]), el('span', {}, `3:${String(12 + i * 9).padStart(2, '0')}`), el('span', {}, ['DJ Homework', 'The Lunchboxes', 'Room 14', 'Sam’s cousin'][i])))));
  const made = makeWindow('music', 'iTunes', 'music',
    (W, H) => (phone() ? [6, 40, W - 12, Math.min(430, H - 60)] : [Math.min(W - 520, W / 2 + 60), 120, 500, 360]), 'metal itunes',
    el('div', { className: 'deck' }, round('◀◀', 'Previous song', () => go((current + TUNES.length - 1) % TUNES.length)), play, round('▶▶', 'Next song', () => go((current + 1) % TUNES.length)), el('div', { className: 'lcd04' }, name, sub, bar)),
    el('div', { className: 'libs' }, el('span', { className: 'on' }, 'Library'), el('span', {}, 'Party Shuffle'), el('span', {}, 'SUMMER MIX')),
    el('div', { className: 'cols', 'aria-hidden': 'true' }, el('span', {}, 'Song Name'), el('span', {}, 'Time'), el('span', {}, 'Artist')),
    rows,
    el('div', { className: 'status' }, `${TUNES.length} songs, 13.5 minutes, 12.4 MB`));
  if (!made) return;
  made.done = stopMusic;
  if (start) go(current); else show();
  every(() => {
    if (!open.has('music')) return false;
    if (playing >= 0) { secs += 1; sub.textContent = `Elapsed time ${secs / 60 | 0}:${String(secs % 60).padStart(2, '0')}`; bar.value = (secs % 200) / 2; }
    return true;
  }, 1000);
}

COMPUTERS[2004] = {
  ...COMPUTERS[2004],
  mac: {
    apps() {
      Object.entries({ chat: 'ichat', mail: 'mail', web: 'compass', music: 'itunes', folder: 'iphoto', bin: 'trash' }).forEach(([k, v]) => aqua(`m-${k}`, v));
      aqua('m-finder', 'finder');
      const keep = APPS_2004.filter(([i]) => !['chat', 'mail', 'web', 'music', 'folder', 'bin'].includes(i));
      return [['m-finder', 'Finder', finder], ['m-web', 'Safari', browser], ['m-mail', 'Hotmail', hotmail], ['m-chat', 'iChat', messenger], ['m-music', 'iTunes', () => itunes04(false)], ['m-folder', 'iPhoto', pictures], ...keep, ['m-bin', 'Trash', bin]];
    },
    start() {
      finder();
      later(() => { messenger(); signedIn(); }, phone() ? 2600 : 600);
      if (!phone()) later(() => { itunes04(false); front('chat'); }, 900);
      later(() => toast('chloe (in London)', 'is now available.'), 5000);
    },
    desktop() {
      const drives = el('ul', { className: 'extra drives' }, ...[['drive', 'Family HD', finder], ['disc', 'SUMMER MIX', mymusic]].map(([icon, name, fn]) => {
        const b = el('button', { type: 'button', onclick: fn }); b.innerHTML = AQUA[icon]; b.append(el('span', {}, name)); return el('li', {}, b);
      }));
      $('#desk').insertBefore(drives, $('#windows'));
    },
    login() {
      $('.hello').textContent = 'Family Mac';
      $('#login small').textContent = 'Tap your name to log in';
    },
  },
};

/* =================== 2009 Windows =================== */
function startMenu7() {
  const left = el('div', { className: 'left' }, ...APPS.slice(0, 9).map(appButton),
    el('div', { className: 'all', 'aria-hidden': 'true' }, '▸ All Programs'),
    el('input', { type: 'search', placeholder: 'Search programs', 'aria-label': 'Search programs and files', oninput: (e) => { const q = e.target.value.toLowerCase(); left.querySelectorAll('button').forEach((b) => { b.hidden = !b.textContent.toLowerCase().includes(q); }); } }));
  const link = (name, fn) => el('button', { type: 'button', onclick: () => { $('#startmenu').hidden = true; fn(); } }, name);
  const pic = el('canvas', { 'aria-hidden': 'true' }); avatar(pic, 'me');
  const right = el('div', { className: 'right' }, pic, link('Me', photos2009), link('Documents', help2009), link('Pictures', photos2009), link('Music', itunes), link('Games', farm), link('Computer', photos2009), el('button', { type: 'button', className: 'down', onclick: shutDown }, 'Shut down ▸'));
  $('#startmenu').replaceChildren(left, right);
}

COMPUTERS[2009] = {
  ...COMPUTERS[2009],
  win: {
    desktop() {
      startMenu7();
      const pins = el('div', { className: 'extra pins' }, ...[['web7', 'Internet', youtube], ['dir7', 'Explorer', photos2009], ['wmp7', 'Media Player', itunes]].map(([icon, name, fn]) => {
        const b = el('button', { type: 'button', 'aria-label': name, onclick: fn }); b.innerHTML = ICON7[icon]; return b;
      }));
      $('#taskbar').insertBefore(pins, $('#tasks'));
      const flag = el('span', { className: 'extra flags', 'aria-hidden': 'true' }); flag.innerHTML = ICON7.flag + ICON7.net;
      $('#tray').insertBefore(flag, $('#mute'));
      $('#tray').append(el('span', { className: 'extra date' }, '20/11/2009'), el('span', { className: 'extra peek', 'aria-hidden': 'true' }));
    },
    login() {
      $('.hello').textContent = '';
      $('#login small').textContent = 'Tap to log on';
    },
  },
};
const ICON7 = {
  web7: big(`<defs>${gloss('w7', '#8fdcff', '#1565c8')}</defs><circle cx="24" cy="25" r="18" fill="url(#w7)"/><path d="M13 27h23c0-8-5-12-11.500-12S13 19 13 27zm6-4c1-4 9-4 11 0z" fill="#fff"/><path d="M14 30c2 9 15 12 21 4h-7c-4 3-8 1-8-4z" fill="#fff"/><path d="M6 34C0 40 14 34 27 26S47 6 36 10" fill="none" stroke="#ffd23f" stroke-width="3"/>`),
  dir7: big(`<defs>${gloss('d7', '#fff1b8', '#e7b648')}</defs><path d="M5 9h14l4 4h20v28H5z" fill="#d9a83c"/><path d="M8 15h32v24H8z" fill="#fff"/><path d="M5 20h38v21H5z" fill="url(#d7)"/><path d="M13 41v-8q0-4 4-4h14q4 0 4 4v8h-5v-6H18v6z" fill="#5aa7e8" opacity=".85"/>`),
  wmp7: big(`<defs>${gloss('p7', '#ffc46b', '#e0620d')}</defs><rect x="5" y="9" width="30" height="30" rx="3" fill="#3f8fd8"/><circle cx="29" cy="27" r="16" fill="url(#p7)" stroke="#fff" stroke-width="2"/><path d="M24 19l13 8-13 8z" fill="#fff"/>`),
  flag: svg('<path d="M9 4v25" stroke="#fff" stroke-width="3"/><path d="M11 6q6-3 9 0t8 0v12q-5 3-8 0t-9 0z" fill="#fff"/>'),
  net: svg('<path d="M4 28h4v-6H4zm7 0h4V17h-4zm7 0h4V11h-4zm7 0h4V4h-4z" fill="#fff"/>'),
};
