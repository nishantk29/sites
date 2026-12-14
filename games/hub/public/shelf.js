// Shelf logic, shared by the page (app.js) and the no-JavaScript prerender (scripts/prerender-games.mjs).
// Pure functions only: no DOM, no network. Classic script; tests load it with node:vm.
(() => {
  'use strict';
  const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  // Filter choices. Ids are what games.js uses; labels are what people read.
  const SITUATIONS = [
    { id: 'all', label: 'All' },
    { id: 'living-room', label: 'Living room' },
    { id: 'road-trip', label: 'Road trip' },
    { id: 'dinner', label: 'Dinner' },
    { id: 'big-group', label: 'Big group' },
  ];
  // null is "Any". The last choice (12) means 12 or more: a game fits when 12 is inside its range.
  const COUNTS = [null, 1, 2, 3, 4, 5, 6, 8, 10, 12];
  const STYLES = [
    { id: 'all', label: 'All' },
    { id: 'one-phone', label: 'One phone' },
    { id: 'own-phones', label: "Everyone's own phone" },
    { id: 'secret-roles', label: 'Secret roles' },
    { id: 'no-setup', label: 'No setup' },
  ];
  const LABEL = {};
  for (const c of [...SITUATIONS, ...STYLES]) LABEL[c.id] = c.label;

  const ANY = Object.freeze({ sit: 'all', n: null, style: 'all', q: '' });

  // A game fits a group of n when n is inside its player range (max null means no upper limit).
  function fitsPlayers(g, n) {
    if (n == null) return true;
    return n >= g.min && (g.max == null || n <= g.max);
  }

  // Only games (kind 'game') are ever filtered or picked; helper tools (kind 'helper') sit on their own shelf.
  const isGame = (g) => g.kind === 'game';
  const gamesOf = (list) => list.filter(isGame);
  const helpersOf = (list) => list.filter((g) => g.kind === 'helper');

  // All filters must pass. The search matches the name or an alternate name, case-insensitively.
  function matches(g, s) {
    if (!isGame(g)) return false;
    if (s.sit && s.sit !== 'all' && !g.situations.includes(s.sit)) return false;
    if (s.style && s.style !== 'all' && !g.styles.includes(s.style)) return false;
    if (!fitsPlayers(g, s.n)) return false;
    const q = String(s.q || '').trim().toLowerCase();
    if (q && ![g.name, ...(g.alt || [])].some((t) => t.toLowerCase().includes(q))) return false;
    return true;
  }

  const filterGames = (games, s) => games.filter((g) => matches(g, s));

  const pick = (list, random = Math.random) => {
    const games = gamesOf(list);
    return games.length ? games[Math.floor(random() * games.length)] : null;
  };

  // Pick over the shelf's boxes (app.js has DOM boxes, not game objects): each box's data-id names its game, so the
  // pick sees only games, then hands back the box to mark and focus.
  const pickBox = (els, games, random = Math.random) => {
    const chosen = pick(els.map((el) => games.find((g) => g.id === el.dataset.id)).filter(Boolean), random);
    return chosen ? els.find((el) => el.dataset.id === chosen.id) : null;
  };

  // The live count line. Reads as a sentence: "6 games fit 5 people", "2 games for dinner with one phone". The number is
  // the number of game cards on the games shelf. With no filter on, a visible helper tool is named too ("11 games, plus 1
  // helper tool"), so the line never disagrees with the cards on the page (helpers are never filtered, so they are
  // only mentioned when nothing else is).
  function describe(shown, s, helpers = 0) {
    let out = shown === 0 ? 'No games' : `${shown} ${shown === 1 ? 'game' : 'games'}`;
    if (s.n != null) {
      const who = s.n === 12 ? '12 or more' : String(s.n);
      out += `${shown === 1 ? ' fits' : ' fit'} ${who} ${s.n === 1 ? "person" : "people"}`;
    }
    if (s.sit && s.sit !== 'all') out += ` for ${LABEL[s.sit].toLowerCase()}`;
    if (s.style && s.style !== 'all') out += ` with ${LABEL[s.style].toLowerCase()}`;
    const q = String(s.q || '').trim();
    if (q) out += ` matching "${q}"`;
    const unfiltered = (!s.sit || s.sit === 'all') && (!s.style || s.style === 'all') && s.n == null && !q;
    if (unfiltered && helpers > 0) out += `, plus ${helpers} helper ${helpers === 1 ? 'tool' : 'tools'}`;
    return out;
  }

  // How many columns the last card should span so a shelf of `shown` cards in `cols` columns has no empty slot at the
  // end of its last row (1 means it already fills its cell).
  const lastSpan = (shown, cols) => (shown > 0 && cols > 1 ? cols - ((shown - 1) % cols) : 1);

  // One shelf box, for games and helper tools alike. Every box has the same markup and the same CSS size; colour
  // arrives as two custom properties. The about line is the link's title. A helper's kicker line says what it is for.
  function box(g) {
    const kicker = g.kicker ? `<span class="kicker">${esc(g.kicker)}</span>` : '';
    const chips = `<span class="chip chip--n">${esc(g.players)}</span>` + g.situations.slice(0, 2).map((x) => `<span class="chip">${esc(LABEL[x].toLowerCase())}</span>`).join('');
    return `<li class="item"><a class="box" href="${esc(g.href)}" data-id="${esc(g.id)}" title="${esc(g.about)}" style="--c:${esc(g.color)};--t:${esc(g.ink)}">` +
      `<span class="head"><svg class="mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">${g.mark}</svg>` +
      `<span class="name">${esc(g.name)}</span></span>` +
      `${kicker}<span class="tag-line">${esc(g.tag)}</span>` +
      `<span class="meta">${chips}</span>` +
      '</a></li>';
  }

  const api = { SITUATIONS, COUNTS, STYLES, ANY, LABEL, isGame, gamesOf, helpersOf, fitsPlayers, matches, filterGames, pick, pickBox, describe, lastSpan, box, esc };
  if (typeof window !== 'undefined') window.gnShelf = api;
})();
