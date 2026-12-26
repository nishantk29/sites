// Reading a claim: which clubs, players, managers, seasons and numbers it names, and whether it says "not".
// Plain rules, no guessing by a language model, so the same words always get the same answer.

export const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/gi, 'o').replace(/ł/gi, 'l').replace(/ı/g, 'i').replace(/ß/g, 'ss').toLowerCase()
  .replace(/[’‘`]/g, "'").replace(/\b(\w+)'s\b/g, '$1').replace(/n't\b/g, 'nt').replace(/'/g, '').replace(/&/g, ' and ').replace(/[–—]/g, '-')
  .replace(/[^a-z0-9./%-]+/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/(?<!\d)-|-(?!\d)/g, ' ').replace(/\s+/g, ' ').trim();

const CLUBS = {
  Arsenal: 'arsenal|the gunners|gunners|gooners|afc', 'Aston Villa': 'aston villa|villa|avfc|villans', Barnsley: 'barnsley', 'Birmingham City': 'birmingham city|birmingham|brum',
  'Blackburn Rovers': 'blackburn rovers|blackburn', Blackpool: 'blackpool', 'Bolton Wanderers': 'bolton wanderers|bolton', Bournemouth: 'afc bournemouth|bournemouth|cherries',
  'Bradford City': 'bradford city|bradford', Brentford: 'brentford|the bees', Brighton: 'brighton and hove albion|brighton hove albion|brighton|seagulls|bhafc', Burnley: 'burnley|clarets',
  'Cardiff City': 'cardiff city|cardiff', 'Charlton Athletic': 'charlton athletic|charlton', Chelsea: 'chelsea|cfc|the blues', 'Coventry City': 'coventry city|coventry|sky blues',
  'Crystal Palace': 'crystal palace|palace|cpfc', 'Derby County': 'derby county|derby', Everton: 'everton|toffees|efc', Fulham: 'fulham|cottagers', 'Huddersfield Town': 'huddersfield town|huddersfield',
  'Hull City': 'hull city|hull', 'Ipswich Town': 'ipswich town|ipswich|tractor boys', 'Leeds United': 'leeds united|leeds utd|leeds|lufc', 'Leicester City': 'leicester city|leicester|foxes|lcfc',
  Liverpool: 'liverpool|lfc|the reds|the kop', 'Luton Town': 'luton town|luton', 'Manchester City': 'manchester city|man city|man c|mcfc|cityzens|citeh', 
  'Manchester United': 'manchester united|manchester utd|man united|man utd|man u|manu|mufc|red devils', Middlesbrough: 'middlesbrough|middlesborough|boro', 'Newcastle United': 'newcastle united|newcastle utd|newcastle|magpies|nufc|the toon|toon',
  'Norwich City': 'norwich city|norwich|canaries', 'Nottingham Forest': 'nottingham forest|nottm forest|notts forest|notts|forest|nffc', 'Oldham Athletic': 'oldham athletic|oldham', Portsmouth: 'portsmouth|pompey',
  'Queens Park Rangers': 'queens park rangers|qpr', Reading: 'reading', 'Sheffield United': 'sheffield united|sheffield utd|sheff united|sheff utd|blades', 'Sheffield Wednesday': 'sheffield wednesday|sheff wednesday|sheff wed|wednesday',
  Southampton: 'southampton|saints', 'Stoke City': 'stoke city|stoke|potters', Sunderland: 'sunderland|black cats|mackems|safc', 'Swansea City': 'swansea city|swansea', 'Swindon Town': 'swindon town|swindon',
  'Tottenham Hotspur': 'tottenham hotspur|tottenham|spurs|thfc|the lilywhites', Watford: 'watford|hornets', 'West Bromwich Albion': 'west bromwich albion|west bromwich|west brom|wba|baggies',
  'West Ham United': 'west ham united|west ham utd|west ham|hammers|whufc|the irons', 'Wigan Athletic': 'wigan athletic|wigan', Wimbledon: 'wimbledon|crazy gang', 'Wolverhampton Wanderers': 'wolverhampton wanderers|wolverhampton|wolves|wwfc',
};
export const SHORT = {
  'Manchester United': 'Man United', 'Manchester City': 'Man City', 'Tottenham Hotspur': 'Spurs', 'Wolverhampton Wanderers': 'Wolves', 'Newcastle United': 'Newcastle', 'West Ham United': 'West Ham', 'Nottingham Forest': 'Forest',
  'Leicester City': 'Leicester', 'Leeds United': 'Leeds', 'West Bromwich Albion': 'West Brom', 'Queens Park Rangers': 'QPR', 'Sheffield United': 'Sheff United', 'Sheffield Wednesday': 'Sheff Wed', 'Blackburn Rovers': 'Blackburn',
  'Bolton Wanderers': 'Bolton', 'Wigan Athletic': 'Wigan', 'Charlton Athletic': 'Charlton', 'Coventry City': 'Coventry', 'Derby County': 'Derby', 'Huddersfield Town': 'Huddersfield', 'Hull City': 'Hull', 'Ipswich Town': 'Ipswich',
  'Luton Town': 'Luton', 'Norwich City': 'Norwich', 'Oldham Athletic': 'Oldham', 'Stoke City': 'Stoke', 'Swansea City': 'Swansea', 'Swindon Town': 'Swindon', 'Birmingham City': 'Birmingham', 'Bradford City': 'Bradford', 'Cardiff City': 'Cardiff',
};
const DERBIES = [['north london derby', 'Arsenal', 'Tottenham Hotspur'], ['merseyside derby', 'Liverpool', 'Everton'], ['manchester derby', 'Manchester United', 'Manchester City'],
  ['tyne wear derby', 'Newcastle United', 'Sunderland'], ['tyne-wear derby', 'Newcastle United', 'Sunderland'], ['second city derby', 'Aston Villa', 'Birmingham City'], ['steel city derby', 'Sheffield United', 'Sheffield Wednesday'], ['m23 derby', 'Brighton', 'Crystal Palace'], ['east anglian derby', 'Ipswich Town', 'Norwich City']];
const NICK = {
  eze: 'Eberechi Eze', white: 'Ben White', alisson: 'Alisson Becker',   kdb: 'Kevin De Bruyne', 'de bruyne': 'Kevin De Bruyne', rvp: 'Robin van Persie', 'van persie': 'Robin van Persie', cr7: 'Cristiano Ronaldo', ronaldo: 'Cristiano Ronaldo', taa: 'Trent Alexander-Arnold', trent: 'Trent Alexander-Arnold',
  vvd: 'Virgil van Dijk', 'van dijk': 'Virgil van Dijk', 'van nistelrooy': 'Ruud van Nistelrooy', 'de gea': 'David de Gea', bruno: 'Bruno Fernandes', 'son heung min': 'Son Heung-Min', 'heung min son': 'Son Heung-Min', son: 'Son Heung-Min', sonny: 'Son Heung-Min',
  'le tissier': 'Matt Le Tissier', auba: 'Pierre-Emerick Aubameyang', hernandez: 'Chicharito', henry: 'Thierry Henry', cole: 'Andy Cole', silva: 'Bernardo Silva', 'king kenny': '', thiago: 'Igor Thiago', gabriel: 'Gabriel Magalhães', jesus: 'Gabriel Jesus',
  isak: 'Alexander Isak', rice: 'Declan Rice', kane: 'Harry Kane', owen: 'Michael Owen', keane: 'Robbie Keane', saka: 'Bukayo Saka', palmer: 'Cole Palmer', foden: 'Phil Foden', gerrard: 'Steven Gerrard', wright: 'Ian Wright', bent: 'Darren Bent', walker: 'Kyle Walker',
};
// surnames that are also everyday words: they need a capital letter, or the first name
const WORDS = new Set(('long young king best white black brown green wood woods hall cash rice price bridge cook cooper day may march short little small good england scotland wales ireland france holland field park cross ward hill moore more west east north south '
  + 'home away win won wins lose draw score scored goal goals ball shot most least early late last first top bottom big great real reading bent carr case chambers marshall archer fisher butler baker mason james thomas daniel david paul john mark robert martin taylor '
  + 'rose reid read kept keeper man men city united villa town forest palace albion rovers county ham old new have will been they team side club league season points table title cup final finish wing round square stone stones lamb wolf fox power speed gray grey silva '
  + 'lucky boring gordon henderson all any ever never under over since after before than better worse fell gain drop banks waters sharp smart love hope faith christmas king kings dawson robins hughes sessions winks bale fry dier alli ings pack battle chance').split(' '));
const NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, hundred: 100 };
const TYPOS = { arsenel: 'arsenal', aresnal: 'arsenal', chelsee: 'chelsea', liverpol: 'liverpool', tottenam: 'tottenham', totenham: 'tottenham', haland: 'haaland', halaand: 'haaland', newcaslte: 'newcastle', leauge: 'league', leage: 'league', premiership: 'premier league', prem: 'premier league', epl: 'premier league', releagted: 'relegated', relagated: 'relegated', releagated: 'relegated', relegeted: 'relegated', gaurdiola: 'guardiola', xmas: 'christmas', gd: 'goal difference', ppg: 'points per game', cs: 'clean sheets' };

const GROUNDS = { anfield: 'liverpool', 'old trafford': 'manchester united', 'the emirates': 'arsenal', emirates: 'arsenal', highbury: 'arsenal', 'the etihad': 'manchester city', etihad: 'manchester city', 'maine road': 'manchester city', 'stamford bridge': 'chelsea', 'the bridge': 'chelsea',
  'goodison park': 'everton', goodison: 'everton', 'st james park': 'newcastle', 'villa park': 'aston villa', 'white hart lane': 'tottenham', 'selhurst park': 'crystal palace', selhurst: 'crystal palace', 'elland road': 'leeds', 'the city ground': 'nottingham forest', 'the amex': 'brighton', 'molineux': 'wolves', 'turf moor': 'burnley', 'craven cottage': 'fulham', 'upton park': 'west ham', 'stadium of light': 'sunderland' };
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const near = (a, b) => { // one letter wrong, missing, extra or swapped
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const x = a.slice(i), y = b.slice(i);
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
};

export function createReader(L, P) {
  const clubs = Object.entries(CLUBS).flatMap(([name, words]) => words.split('|').map((w) => [w, L.teams.indexOf(name)])).filter((x) => x[1] >= 0).sort((a, b) => b[0].length - a[0].length);
  const single = [...new Set(clubs.map((c) => c[0]).filter((w) => !w.includes(' ') && w.length > 5))];
  const full = new Map(), last = new Map(), weight = (p) => P.career(p).goals * 6 + P.career(p).apps + (P.players[p].s?.at(-1)?.[0] === L.now ? 40 : 0);
  P.players.forEach((p, id) => {
    const n = plain(p.n), put = (m, k) => (m.get(k) || m.set(k, []).get(k)).push(id);
    put(full, n);
    const w = n.split(' ');
    for (let i = 1; i < w.length; i++) { const tail = w.slice(i).join(' '); if (tail.length > 3) put(last, tail); }
    if (w.length > 2) put(full, `${w[0]} ${w.at(-1)}`);
  });
  for (const m of [full, last]) for (const l of m.values()) l.sort((a, b) => weight(b) - weight(a));
  const bosses = new Map();
  const years = new Map(); for (const m of P.managers) years.set(m[0], (years.get(m[0]) || 0) + m[5]);
  for (const [name] of [...years].sort((a, b) => a[1] - b[1])) { const n = plain(name); bosses.set(n, name); const w = n.split(' '); if (w.length > 1) bosses.set(w.slice(1).join(' '), name); } // the longest serving keeps a shared surname
  for (const [k, v] of [['fergie', 'Alex Ferguson'], ['sir alex', 'Alex Ferguson'], ['pep', 'Pep Guardiola'], ['jose', 'José Mourinho'], ['mourinho', 'José Mourinho'], ['poch', 'Mauricio Pochettino'], ['ole', 'Ole Gunnar Solskjær'], ['big sam', 'Sam Allardyce'], ['ange', 'Ange Postecoglou'], ['arteta', 'Mikel Arteta'], ['amorim', 'Ruben Amorim'], ['slot', 'Arne Slot']]) bosses.set(k, P.managers.find((m) => plain(m[0]) === plain(v))?.[0] || v);
  const whistles = new Map();
  P.refs.forEach((r, i) => { const n = plain(r[0]), w = n.split(' '); whistles.set(n, i); if (!last.has(w.at(-1)) || ['dean', 'clattenburg', 'atkinson', 'dowd', 'webb', 'coote', 'moss', 'tierney', 'pawson', 'kavanagh', 'marriner'].includes(w.at(-1))) whistles.set(w.at(-1), i); });
  const yy = (n) => (n < 100 ? n + (n > 60 ? 1900 : 2000) : n);

  return function read(raw) {
    let t = ` ${plain(raw).split(' ').map((w) => TYPOS[w] || w).join(' ')} `;
    const caps = new Set((raw.match(/\b\p{Lu}[\p{L}'’-]*/gu) || []).slice(0).map(plain));
    const c = { raw: raw.trim(), clubs: [], players: [], others: {}, bosses: [], refs: [], nums: [], guessed: [] };
    const take = (re, fn) => { t = t.replace(re, (...a) => { const r = fn(...a); return r === undefined ? a[0] : ` ${r} `; }).replace(/\s+/g, ' '); };
    // a ground is its club: "at Anfield" is "at home" for Liverpool and "at Liverpool" for anyone else
    for (const [g, k] of Object.entries(GROUNDS)) t = t.replace(new RegExp(` at ${g} `), () => { const own = clubs.filter((x) => L.teams.indexOf(FULL[k]) === x[1]).some((x) => t.includes(` ${x[0]} `)); return own ? ' at home ' : ` at ${k} `; });
    if (/ fergie time /.test(t)) { t = `${t.replace(/(the )?fergie time/, 'late goals')}${/ man(chester)? /.test(t) ? '' : 'manchester united '}`; c.fergie = true; }
    const boss = /\b(manager|managers|boss|coach|sack|sacked|win rate|win percentage|points per game|under|gaffer|tactic|appointed|in charge)\b/.test(t);

    // seasons first, so that their digits are not read as goals or points
    const scope = { from: L.first, to: L.now, kind: 'open' }, set = (from, to, kind) => { Object.assign(scope, { from: Math.max(L.first, from), to: Math.min(L.now, to), kind, asked: [from, to] }); return ''; };
    take(/\b(?:in |during |of |the )*(\d{4}|\d\d)\s?[-/]\s?(\d{4}|\d\d)\b(?: season)?/g, (m, a, b) => { const x = yy(+a), y = yy(+b); return y === x + 1 && x >= 1888 && x <= L.now + 1 ? set(x, x, 'season') : undefined; });
    take(/\b(?:between|from)? ?((?:19|20)\d\d) (?:and|to|until|till) ((?:19|20)\d\d)\b/g, (m, a, b) => set(+a, +b - 1, 'range'));
    take(/\bsince (?:the )?(?:start of )?((?:19|20)\d\d)\b/g, (m, a) => set(+a, L.now, 'range'));
    take(/\bbefore ((?:19|20)\d\d)\b/g, (m, a) => set(1888, +a - 1, 'range'));
    take(/\bafter ((?:19|20)\d\d)\b/g, (m, a) => set(+a, L.now, 'range'));
    take(/\b(?:in |during |of )?(?:the )?(19[0-8]0|1990|2000|2010|2020|90|00|10|20|nineties|noughties|twenty tens)s\b|\b(?:in )?the (nineties|noughties)\b/g, (m, a, b) => {
      const d = { nineties: 1990, noughties: 2000 }[a || b] ?? yy(+a); return set(d, d + 9, 'range');
    });
    take(/\b(?:in |over |during )?(?:the )?(?:last|past) (\w+) (?:seasons|years|premier league seasons|campaigns)\b/g, (m, a) => { const n = NUM[a] ?? +a; return n ? set(L.now - n, L.now - 1, 'range') : undefined; });
    take(/\b(?:in |over |during )?(?:the )?(?:last|past) decade\b/g, () => set(L.now - 10, L.now - 1, 'range'));
    take(/\b(?:in )?this decade\b/g, () => set(2020, L.now, 'range'));
    take(/\b(?:in |for )?(?:the )?(?:last|previous) (?:season|year|campaign)\b/g, () => set(L.now - 1, L.now - 1, 'season'));
    take(/\b(?:by )?(?:the )?(?:next) (?:season|year|campaign)\b/g, () => { c.next = true; return ''; });
    take(/\b(?:in |for )?(?:this|the current) (?:premier league )?(?:season|year|campaign|term)\b|\bcurrently\b|\bright now\b|\bat the moment\b|\bso far\b|\bas it stands\b|\btoday\b/g, () => set(L.now, L.now, 'now'));
    take(/\binvincibles?\b/g, () => { c.invincible = true; return set(2003, 2003, 'season') || 'invincible'; });
    take(/\b(?:in |from |by |season )(?:the )?((?:19|20)\d\d)\b/g, (m, a) => set(+a - 1, +a - 1, 'year'));
    if (/\b(ever|all time|history|premier league era|of all time|always|never|since the start)\b/.test(t) && scope.kind === 'open') scope.kind = 'ever';
    if (c.fergie && scope.kind === 'open') set(2010, 2012, 'range');
    c.scope = scope;

    for (const [w, a, b] of DERBIES) take(new RegExp(`\\b(?:the )?${w}\\b`, 'g'), () => { for (const n of [a, b]) c.clubs.push(L.teams.indexOf(n)); c.derby = w; return 'derbygame'; });
    // whole player names before clubs ("Harry Kane"), then clubs, then bare surnames
    const man = (id, word) => { if (!c.players.includes(id)) { c.players.push(id); c.others[id] = (last.get(word) || full.get(word) || []).filter((x) => x !== id); } return `player${c.players.indexOf(id) + 1}`; };
    const words = () => t.trim().split(' ');
    const scan = (find, sizes) => { for (const n of sizes) for (let w = words(), i = 0; i + n <= w.length; i++) { const k = w.slice(i, i + n).join(' '), r = find(k, w, i); if (r) { t = ` ${[...w.slice(0, i), r, ...w.slice(i + n)].join(' ')} `; w = words(); } } };
    const chief = (k) => { const n = bosses.get(k); if (!n) return; if (!c.bosses.includes(n)) c.bosses.push(n); return 'boss'; };
    if (boss) scan((k) => chief(k), [4, 3, 2, 1]);
    scan((k) => { if (whistles.has(k) && !(k.split(' ').length === 1 && !/\b(ref|referee|referees|refs|against|cards|penalties|hates|bias|biased|yellow)\b/.test(t))) { c.refs.push(whistles.get(k)); return 'whistle'; } }, [3, 2, 1]);
    // Arteta, Lampard, Guardiola: a manager unless the claim is about goals
    const coach = (id) => bosses.has(plain(P.players[id].n)) && !/\b(goals?|scor\w*|boot|penalt\w*|hat tricks?|player|midfielder|striker|played|cards?)\b/.test(t);
    scan((k) => { const id = (full.get(k) || last.get(k) || [])[0]; return bosses.has(k) && id !== undefined && coach(id) ? chief(k) : undefined; }, [3, 2, 1]);
    if (/\b(titles?|league|trophies|champions?|won)\b/.test(t) && !/\b(goals?|scor\w*|boot)\b/.test(t)) scan((k) => (!full.has(k) || !P.players[full.get(k)[0]].t ? chief(k) : undefined), [2, 1]);
    scan((k) => (full.has(k) && k.includes(' ') ? man(full.get(k)[0], k) : undefined), [5, 4, 3, 2]);
    scan((k) => (!boss && bosses.has(k) && k.includes(' ') && !full.has(k) ? chief(k) : undefined), [4, 3, 2]);
    const seen = (id) => { if (!c.clubs.includes(id)) c.clubs.push(id); return `club${c.clubs.indexOf(id) + 1}`; };
    const hits = [];
    for (const [w, id] of clubs) t = t.replace(new RegExp(`(?<= )(?:the )?${esc(w)}(?= )`, 'g'), () => { hits.push(id); return `§${hits.length - 1}§`; });
    t = t.replace(/(?<= )(?:the )?united(?= )/g, () => { hits.push(L.teams.indexOf('Manchester United')); c.guessed.push('united'); return `§${hits.length - 1}§`; })
      .replace(/(?<= )city(?= )/g, () => { hits.push(L.teams.indexOf('Manchester City')); c.guessed.push('city'); return `§${hits.length - 1}§`; });
    t = t.replace(/§(\d+)§/g, (m, i) => seen(hits[i])); // numbered in the order they are said
    scan((k, w, i) => {
      if (/^(club|player|boss|whistle)\d?$/.test(k) || /^\d/.test(k)) return;
      if (NICK[k] && full.has(plain(NICK[k])) && !(k === 'cole' && w[i + 1]?.startsWith('palmer'))) return man(full.get(plain(NICK[k]))[0], k);
      const list = k.includes(' ') || k.length > 3 ? last.get(k) || full.get(k) : full.get(k);
      if (!list || (WORDS.has(k) && !(caps.has(k) && (i > 0 || /^(is|isnt|has|will|plays)$/.test(w[1]))))) return;
      return bosses.has(k) && !P.players[list[0]].t && weight(list[0]) < 60 ? chief(k) : man(list[0], k);
    }, [3, 2, 1]);
    scan((k) => chief(k), [3, 2, 1]);
    // one letter out: "Haalland", "Chelsae"
    scan((k) => {
      if (k.length < 6 || /\d|(?:ing|ed|er|est|ly|s)$/.test(k) || KNOWN.has(k)) return;
      const cl = single.find((x) => near(k, x)); if (cl) return seen(clubs.find((x) => x[0] === cl)[1]);
      let best; for (const [n, l] of last) if (!n.includes(' ') && n.length > 5 && near(k, n) && weight(l[0]) > 150 && (!best || weight(l[0]) > weight(best))) best = l[0];
      return best === undefined ? undefined : man(best, plain(P.players[best].n).split(' ').at(-1));
    }, [1]);

    // players count in the order they are named, however they were found
    const order = [...new Set([...t.matchAll(/\bplayer(\d+)\b/g)].map((m) => +m[1] - 1))];
    if (order.length === c.players.length) { c.players = order.map((i) => c.players[i]); t = t.replace(/\bplayer(\d+)\b/g, (m, i) => `player${order.indexOf(+i - 1) + 1}`); }

    // "nobody has more titles than United" is "United have the most titles"
    c.nobody = /\b(nobody|no one|no team|no club|no side|no player|no other \w+|no striker|no manager)\b.*\b(more|better|higher|bigger)\b.*\bthan\b/.test(t);
    if (c.nobody) t = `${t.replace(/\b(nobody|no one|no team|no club|no side|no player|no other \w+|no striker|no manager)\b/g, '').replace(/\bmore\b/, 'the most').replace(/\bbetter\b/, 'the best').replace(/\b(higher|bigger)\b/, 'the most').replace(/\bthan\b/, '')} `;
    t = t.replace(/ (\w+)(?= )/g, (m, w) => (w in NUM && !['one'].includes(w) ? ` ${NUM[w]}` : m)).replace(/ half the /g, ' 50% of the ').replace(/ a hundred /g, ' 100 ');
    for (const m of t.matchAll(/(?<![\w.])(\d+(?:\.\d+)?)(%|\+| percent)?(?![\w])/g)) c.nums.push(+m[1]);
    c.neg = /\b(wont|not|cant|cannot|never|didnt|doesnt|dont|havent|hasnt|isnt|arent|wasnt|werent|no longer|nobody|no one|no team|no way|aint|wouldnt|couldnt|fail|fails|failed|fail to|unable|impossible)\b/.test(t);
    c.future = /\b(will|wont|going to|gonna|can|cant|cannot|could|might|shall|win the league|to win|bound to|set to|safe|staying up|stay up|will be|ll|going down|get relegated|getting|(?:is|isnt|are|arent|not) (?:winning|finishing|going)|are winning|be relegated|this season|chance|destined|favourites?)\b/.test(t) && !/\b(has|have|havent|hasnt|had|won|were|was|did|didnt|ever)\b/.test(t);
    c.t = t.trim();
    return c;
  };
}
const FULL = { liverpool: 'Liverpool', 'manchester united': 'Manchester United', arsenal: 'Arsenal', 'manchester city': 'Manchester City', chelsea: 'Chelsea', everton: 'Everton', newcastle: 'Newcastle United', 'aston villa': 'Aston Villa', tottenham: 'Tottenham Hotspur', 'crystal palace': 'Crystal Palace', leeds: 'Leeds United', 'nottingham forest': 'Nottingham Forest', brighton: 'Brighton', wolves: 'Wolverhampton Wanderers', burnley: 'Burnley', fulham: 'Fulham', 'west ham': 'West Ham United', sunderland: 'Sunderland' };
const KNOWN = new Set(('league season always better scored scorer points finish christmas titles winning champions relegated between against without history manager players possession penalty penalties referee record highest lowest longest average minutes defence defense attack '
  + 'conceded unbeaten matches played season expected chance during double single before second should assists started strikers striker keeper keepers famous biggest bigger longer second closer really nearly certain almost ending finished finishes winner winners promoted '
  + 'defending attacks teams season dropped easier harder number overall premier division football likely survive survived stronger weaker weakest greatest modern keeping sheets english british spanish french points current currently streak twenty thirty').split(' '));
