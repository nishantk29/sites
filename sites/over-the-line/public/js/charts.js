// Every picture on the page, drawn on the grass in white chalk with the thing that matters in orange.
// draw(chart, ctx, width) returns { svg, say, tips, how }: say describes the picture for a screen reader, tips are the points a
// reader can move along, and how is one line on reading it, shown to people who are new to football.
import { seasonName } from './league.js';
import { nth } from './tools.js';

const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...kids) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== false) e.setAttribute(k, v);
  e.append(...kids.filter((k) => k !== null && k !== undefined).map((k) => (typeof k === 'number' ? String(k) : k)));
  return e;
}
const pen = document.createElement('canvas').getContext('2d');
const wide = (t, w = 500, z = 15) => { pen.font = `${w} ${z}px "Sofia Sans", system-ui, sans-serif`; return pen.measureText(t).width; };
const text = (x, y, t, cls = '', anchor = 'start') => s('text', { x, y, class: `t ${cls}`, 'text-anchor': anchor }, t);
const rect = (x, y, w, h, cls) => s('rect', { x, y, width: Math.max(0, w), height: Math.max(0, h), class: cls });
const line = (x1, y1, x2, y2, cls = 'ln') => s('line', { x1, y1, x2, y2, class: cls });
const dot = (cx, cy, r, cls) => s('circle', { cx, cy, r, class: cls });
const board = (w, h, ...kids) => s('svg', { viewBox: `0 0 ${w} ${h}`, width: w, height: h, focusable: 'false' }, ...kids.flat(9));
const fmt = (n) => n.toLocaleString('en-GB', { maximumFractionDigits: 2 });
const short = (y) => `${String(y % 100).padStart(2, '0')}/${String((y + 1) % 100).padStart(2, '0')}`;
const cut = (t, room) => { if (wide(t) <= room) return t; let k = t.length; while (k > 3 && wide(`${t.slice(0, k)}.`) > room) k--; return `${t.slice(0, k).trim()}.`; };
const steps = (max, want = 4) => { const raw = max / want, p = 10 ** Math.floor(Math.log10(raw)), k = [1, 2, 5, 10].find((m) => m * p >= raw) * p; const out = []; for (let v = 0; v <= max + 1e-9; v += k) out.push(+v.toFixed(6)); return out; };

const D = {
  // the season played a hundred times: a hundred balls
  hundred(c, x, w) {
    const across = w < 520 ? 10 : 20, gap = Math.min(w / across, 34), r = gap * 0.36, n = c.p > 0 && c.p < 0.005 ? 0 : Math.round(c.p * 100), rows = 100 / across;
    const balls = Array.from({ length: 100 }, (_, i) => dot(gap * (i % across) + gap / 2, gap * Math.floor(i / across) + gap / 2, r, i < n ? 'hi' : 'ring'));
    return { svg: board(w, gap * rows, balls), key: [['hi', `${c.yes}: ${n}`], ['ring', `${c.no}: ${100 - n}`]], say: `${n} of 100 seasons: ${c.yes}. ${100 - n}: ${c.no}.`, how: 'Each ball is one way the season could end. Orange means the claim comes true.' };
  },
  // chance of each finishing place
  finish(c, x, w) {
    const h = c.from ? 250 : 220, base = h - 52, head = c.from ? 56 : 26, max = Math.max(...c.probs), k = w / 20, b = Math.min(k - 3, 40), in100 = (p) => (p >= 10 ? Math.round(p / 10) : p > 0 ? 'under 1' : 0), g = [], tips = [];
    const free = !c.from, need = free ? '' : `The claim needs ${c.from === c.to ? nth(c.from) : `${nth(c.from)} to ${nth(c.to)}`}`, x0 = k * (c.from - 1), x1 = k * c.to;
    if (!free) g.push(rect(x0, 24, x1 - x0, base - 24, 'band'), x0 + wide(need, 700) < w ? text(x0, 15, need, 'b') : text(x1, 15, need, 'b', 'end'));
    c.probs.forEach((p, i) => {
      const cx = k * i + k / 2, y = p ? Math.max(2, (p / max) * (base - head)) : 0, on = free ? p === max : i + 1 >= c.from && i + 1 <= c.to;
      g.push(rect(cx - b / 2, base - y, b, y, on ? 'hi' : 'mark'));
      if (p === max) { const t = `${in100(p)} in 100`, half = wide(t, 700) / 2; g.push(text(Math.min(w - half, Math.max(half, cx)), base - y - 8, t, 'b', 'middle')); }
      if ([1, 4, 10, 17, 20].includes(i + 1)) g.push(text(i ? Math.min(cx, w - 14) : 0, base + 20, nth(i + 1), '', i ? 'middle' : 'start'));
      tips.push([cx, `${nth(i + 1)}: ${in100(p)} in 100`]);
    });
    const nx = k * (c.now - 0.5), t = `${nth(c.now)} today`, tw = wide(t, 700) / 2;
    g.push(line(0, base, w, base), s('path', { d: `M${nx} ${base + 27}l6 8h-12z`, class: 'mark' }), text(Math.min(w - tw, Math.max(tw, nx)), base + 50, t, 'b', 'middle'));
    return { svg: board(w, h, g), tips, say: `Most likely finish: ${nth(c.probs.indexOf(max) + 1)}, ${in100(max)} times in 100. ${nth(c.now)} today.${need && ` ${need}.`}`, how: 'Left is the top of the table. The taller the column, the more often they finish there.' };
  },
  table(c, x, w, o) {
    const n = c.rows.length, hi = new Set(c.hi || []), keep = new Set(), all = o.detail > 2;
    c.rows.forEach((r, i) => { if (all || i < 4 || i >= n - 3) keep.add(i); if (hi.has(r.t)) [i - 1, i, i + 1].forEach((j) => keep.add(j)); });
    const rows = c.rows.map((r, i) => [r, i]).filter(([, i]) => keep.has(i)), max = Math.max(...c.rows.map((r) => r.n)), lab = Math.min(150, Math.max(...rows.map(([r]) => wide(x.N(r.t), 700))) + 34), rh = 30, g = [];
    let y = 0, last = -1;
    for (const [r, i] of rows) {
      if (i !== last + 1) { for (const q of [0, 1, 2]) g.push(dot(12 + q * 8, y + 8, 2, 'mark')); y += 18; }
      const on = hi.has(r.t), len = (r.n / max) * (w - lab - 44);
      g.push(text(24, y + 20, i + 1, on ? 'b' : 'dim', 'end'), text(34, y + 20, x.N(r.t), on ? 'b' : ''), rect(lab + 6, y + 5, len, 20, on ? 'hi' : 'soft'), text(lab + 14 + len, y + 20, r.n, on ? 'b' : ''));
      y += rh; last = i;
    }
    return { svg: board(w, y, g), say: rows.map(([r, i]) => `${nth(i + 1)} ${x.N(r.t)} ${r.n}`).join(', '), how: 'Three points for a win, one for a draw. The longer the bar, the more points.' };
  },
  rank(c, x, w) {
    const name = (r) => r.label || x.N(r.t), max = Math.max(...c.rows.map((r) => Math.abs(r.n)), 1e-9), g = [], rh = c.rows.length < 6 ? 56 : 48;
    c.rows.forEach((r, i) => {
      const y = i * rh, on = r.hi, len = (Math.abs(r.n) / max) * (w - wide(fmt(r.n), 700, 17) - 12);
      const label = r.tail ? `${name(r)}, ${r.tail}` : name(r);
      g.push(text(0, y + 15, cut(label, w), on ? 'b' : ''), rect(0, y + 21, len, rh - 28, on ? 'hi' : 'soft'), text(len + 8, y + 21 + (rh - 28) / 2 + 6, fmt(r.n), on ? 'b' : ''));
    });
    return { svg: board(w, rh * c.rows.length, g), unit: c.unit, note: c.note, say: c.rows.map((r) => `${name(r)}${r.tail ? ` ${r.tail}` : ''} ${fmt(r.n)}`).join(', ') + ` ${c.unit || ''}` };
  },
  // a chance before and after: an empty ring where it was, an orange ball where it is now
  shift(c, x, w) {
    const max = Math.max(10, ...c.rows.flatMap((r) => [r.a, r.b])), rh = 58, l = 8, px = (v) => l + (v / max) * (w - l - 12), g = [];
    c.rows.forEach((r, i) => {
      const y = rh * i;
      g.push(text(0, y + 16, x.N(r.t), 'b'), text(w, y + 16, `${r.a || 'under 1'} to ${r.b || 'under 1'} in 100`, '', 'end'), line(l, y + 36, w - 12, y + 36, 'grid'), line(px(r.a), y + 36, px(r.b), y + 36, 'run a'), dot(px(r.a), y + 36, 7, 'ring'), dot(px(r.b), y + 36, 7, 'hi rim'));
    });
    return { svg: board(w, rh * c.rows.length, g), key: [['ring', 'Before the round'], ['hi', 'After it']], say: c.rows.map((r) => `${x.N(r.t)} from ${r.a} to ${r.b} in 100`).join(', ') };
  },
  // two numbers for each club on one scale: goals scored and goals let in
  gap(c, x, w) {
    const lab = Math.min(150, Math.max(...c.rows.map((r) => wide(x.N(r.t), 700))) + 14), max = Math.ceil(Math.max(...c.rows.flatMap((r) => [r.a, r.b])) * 2) / 2, px = (v) => lab + 8 + (v / max) * (w - lab - 18), rh = 28, top = 26, h = top + rh * c.rows.length, g = [];
    for (let v = 0; v <= max; v += 1) g.push(line(px(v), top - 4, px(v), h, 'grid'), text(px(v), 14, v, 'dim', 'middle'));
    c.rows.forEach((r, i) => {
      const y = top + rh * i + rh / 2;
      g.push(text(lab, y + 5, cut(x.N(r.t), lab), '', 'end'), line(px(r.a), y, px(r.b), y, r.a > r.b ? 'run a' : 'run'), dot(px(r.b), y, 6, 'mark'), dot(px(r.a), y, 7, 'hi rim'));
    });
    return { svg: board(w, h, g), key: [['hi', c.a], ['mark', c.b]], say: c.rows.map((r) => `${x.N(r.t)} ${fmt(+r.a.toFixed(1))} and ${fmt(+r.b.toFixed(1))}`).join(', '), how: 'The further the orange dot is to the right of the white one, the stronger the club.' };
  },
  // one ball for each past season: orange where the favourite won
  past(c, x, w) {
    const n = c.rows.length, across = w < 520 ? 7 : 8, k = Math.min(w / across, 76), r = 11, rh = 54, g = [];
    c.rows.forEach(([s, ok], i) => { const cx = k * (i % across) + k / 2, y = rh * Math.floor(i / across); g.push(dot(cx, y + 14, r, ok ? 'hi' : 'ring'), text(cx, y + 43, short(s), '', 'middle')); });
    const yes = c.rows.filter((q) => q[1]).length;
    return { svg: board(w, rh * Math.ceil(n / across), g), key: [['hi', `Its favourite won: ${yes}`], ['ring', `Somebody else won: ${n - yes}`]], say: `Its favourite won ${yes} of ${n} seasons.` };
  },
  // where clubs finished, season by season
  seasons(c, x, w, o) {
    const L = x.L, ss = L.seasons, h = 250, l = 34, top = 12, bot = h - 30, k = (w - l - 12) / (ss.length - 1), py = (p) => top + ((p - 1) / 21) * (bot - top), px = (i) => l + i * k, g = [], tips = [], marks = new Set(c.marks || []), names = [];
    for (const p of [1, 5, 10, 15, 20]) g.push(line(l, py(p), w, py(p), 'grid'), text(l - 8, py(p) + 5, p, 'dim', 'end'));
    c.teams.slice(0, 3).forEach((t, n) => {
      const cls = ['a', 'b2', 'c2'][n]; let d = '', on = false;
      ss.forEach((q, i) => {
        const r = L.row(q, t); if (!r) { on = false; return; }
        const lone = !L.inLeague(q - 1, t) && !L.inLeague(q + 1, t);
        d += `${on ? 'L' : 'M'}${px(i).toFixed(1)} ${py(r.pos).toFixed(1)}`; on = true;
        if (r.pos === 1 && q !== L.now) g.push(dot(px(i), py(1), 6, n ? 'mark' : 'hi')); else if (lone || (marks.has(q) && !n) || q === L.now) g.push(dot(px(i), py(r.pos), 4.5, n ? 'mark' : 'hi'));
      });
      g.push(s('path', { d, class: `run ${cls}` })); names.push([cls, x.N(t)]);
    });
    ss.forEach((q, i) => tips.push([px(i), `${seasonName(q)}: ${c.teams.slice(0, 3).map((t) => { const r = L.row(q, t); return `${x.N(t)} ${r ? `${nth(r.pos)}${q === L.now ? ' so far' : ''}, ${r.pts} points` : 'not in the league'}`; }).join('; ')}`]));
    for (const q of w < 520 ? [1992, 2002, 2012, 2022] : [1992, 1997, 2002, 2007, 2012, 2017, 2022]) g.push(text(px(ss.indexOf(q)), h - 6, short(q), 'dim', q === 1992 ? 'start' : 'middle'));
    return { svg: board(w, h, g), tips, key: names.length > 1 ? names : null, say: tips.map((t) => t[1]).slice(-5).join('. '), how: 'The top line is first place. A filled ball there is a title. A gap means they were not in the Premier League.' };
  },
  // every meeting: up for one side, down for the other, by the size of the win
  h2h(c, x, w) {
    const big = Math.min(5, Math.max(...c.ms.map((m) => Math.abs(m.f - m.a)))), h = 210, mid = h / 2, k = Math.min(w / c.ms.length, 22), b = Math.max(2, k - 2), u = (mid - 30) / big, g = [line(0, mid, w, mid)], tips = [], W = { W: 0, D: 0, L: 0 };
    c.ms.forEach((m, i) => {
      const cx = k * i + k / 2, d = Math.min(big, Math.abs(m.f - m.a)); W[m.r]++;
      g.push(m.r === 'D' ? dot(cx, mid, Math.min(4, b / 2 + 0.5), 'mark') : m.r === 'W' ? rect(cx - b / 2, mid - 3 - d * u, b, d * u, 'hi') : rect(cx - b / 2, mid + 3, b, d * u, 'mark'));
      tips.push([cx, `${seasonName(m.s)}: ${x.N(m.g.h)} ${m.g.hg}-${m.g.ag} ${x.N(m.g.a)}`]);
    });
    g.push(text(0, 16, `${x.N(c.a)} won ${W.W}`, 'b'), text(0, h - 6, `${x.N(c.b)} won ${W.L}`, 'b'), text(w, h - 6, `${W.D} drawn`, '', 'end'));
    return { svg: board(w, h, g), tips, say: `${x.N(c.a)} won ${W.W}, ${x.N(c.b)} won ${W.L}, ${W.D} drawn.`, how: `Oldest on the left. Up is a win for ${x.N(c.a)}, down a win for ${x.N(c.b)}, and a taller column is a bigger win.` };
  },
  // six quarter hours, with half-time in the middle
  minutes(c, x, w) {
    const h = 210, base = h - 30, gap = 18, k = (w - gap) / 6, max = Math.max(...c.bands), sum = c.bands.reduce((a, b) => a + b, 0), g = [line(0, base, w, base)], tips = [], names = w < 520 ? ['0-15', '-30', '-45', '-60', '-75', '-90'] : ['1 to 15', '16 to 30', '31 to 45', '46 to 60', '61 to 75', '76 to 90'];
    c.bands.forEach((n, i) => { const x0 = k * i + (i > 2 ? gap : 0) + 3, y = (n / max) * (base - 28), cx = x0 + (k - 6) / 2; g.push(rect(x0, base - y, k - 6, y, i === 5 ? 'hi' : 'mark'), text(cx, base - y - 8, fmt(n), 'b', 'middle'), text(cx, h - 8, names[i].replace('-', w < 520 && !i ? ' to ' : 'to '), '', 'middle')); tips.push([cx, `Minutes ${['1 to 15', '16 to 30', '31 to 45', '46 to 60', '61 to 75', '76 to the end'][i]}: ${fmt(n)} goals, ${Math.round((n / sum) * 100)} in 100`]); });
    g.push(line(k * 3 + gap / 2, 24, k * 3 + gap / 2, base, 'dash'));
    return { svg: board(w, h, g), tips, say: tips.map((t) => t[1]).join('. '), how: 'A match in six quarter hours. The gap is half-time, and stoppage time counts in the quarter it follows.' };
  },
  trend(c, x, w) {
    const h = 230, l = 40, base = h - 30, top = 26, vs = c.pts.map((p) => p.v), hiV = Math.max(...vs, c.line ?? -1e9), loV = c.bars ? 0 : Math.min(...vs, c.line ?? 1e9), pad = c.bars ? 0 : (hiV - loV) * 0.12 || 1, lo = loV - pad, hi = hiV + (hiV - lo) * 0.06, y = (v) => base - ((v - lo) / (hi - lo)) * (base - top), n = c.pts.length, k = (w - l - 10) / Math.max(1, n - 1 + (c.bars ? 1 : 0)), px = (i) => l + (c.bars ? k / 2 : 4) + i * k, g = [], tips = [];
    const gap = steps(hi - lo, 3)[1], ticks = []; for (let v = Math.ceil(lo / gap) * gap; v <= hi; v += gap) ticks.push(+v.toFixed(6));
    for (const v of ticks) g.push(line(l, y(v), w, y(v), 'grid'), text(l - 8, y(v) + 5, fmt(v), 'dim', 'end'));
    if (c.bars) c.pts.forEach((p, i) => g.push(rect(px(i) - Math.max(2, k - 3) / 2, y(p.v), Math.max(2, k - 3), base - y(p.v), p.hi ? 'hi' : 'mark')));
    else { g.push(s('path', { d: c.pts.map((p, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${y(p.v).toFixed(1)}`).join(''), class: 'run w' })); c.pts.forEach((p, i) => g.push(dot(px(i), y(p.v), Math.min(4.5, k / 2.6), c.line !== undefined && p.v >= c.line ? 'hi' : 'mark'))); }
    if (c.line !== undefined) g.push(line(l, y(c.line), w, y(c.line), 'lim'), ...(() => { const lab = c.lineLabel || '', room = wide(lab, 700) + 10, near = (a, b) => Math.min(1e9, ...c.pts.map((p, i) => (px(i) >= a && px(i) <= b ? Math.min(Math.abs(y(p.v) - y(c.line) + 13), 60) : 1e9))), spots = []; for (let q = l; q + room <= w; q += k) spots.push([near(q - 6, q + room), q]); const at = spots.sort((a, b) => b[0] - a[0])[0]; return at ? [text(at[1] + 4, y(c.line) - 8, lab, 'b halo')] : []; })());
    if (c.mark) { const i = c.pts.findIndex((p) => p.s >= c.mark); if (i > 0) { const mx = px(i) - k / 2; g.push(line(mx, top - 8, mx, base, 'dash'), text(mx - 6, top - 10, c.markLabel, 'b', mx > w * 0.35 ? 'end' : 'start')); } }
    const every = Math.ceil(56 / k); c.pts.forEach((p, i) => { if (i % every === 0 && i <= n - 1) g.push(text(Math.min(px(i), w - 18), h - 8, short(p.s), 'dim', 'middle')); tips.push([px(i), `${seasonName(p.s)}: ${fmt(p.v)}${c.unit ? ` ${c.unit}` : ''}${p.tip ? `, ${p.tip}` : ''}`]); });
    return { svg: board(w, h, g), tips, unit: c.unit, say: `From ${tips[0][1]} to ${tips.at(-1)[1]}.`, how: c.line !== undefined ? `Each dot is a season. Orange dots reached the line at ${c.lineLabel || c.line}.` : 'One mark for each season, oldest on the left.' };
  },
  // where a player had the ball, seen from above and attacking to the right
  pitch(c, x, w) {
    const pw = Math.min(w, 760), ph = (pw * 68) / 105, g = [], cw = pw / c.cols, ch = ph / c.rows, max = Math.max(...c.grid), grid = c.grid.length === c.cols * c.rows ? c.grid : [];
    grid.forEach((v, i) => { const col = i % c.cols, row = Math.floor(i / c.cols), a = v / max; if (a > 0.03) g.push(s('rect', { x: col * cw, y: row * ch, width: cw + 0.4, height: ch + 0.4, class: 'heat', 'fill-opacity': (a * 0.95).toFixed(2) })); });
    const m = pw / 105, L = (d) => s('path', { d, class: 'chalk' });
    g.push(s('rect', { x: 1, y: 1, width: pw - 2, height: ph - 2, class: 'chalk' }), L(`M${pw / 2} 0V${ph}`), s('circle', { cx: pw / 2, cy: ph / 2, r: 9.15 * m, class: 'chalk' }));
    for (const q of [0, 1]) { const X = (d) => (q ? pw - d * m : d * m); g.push(L(`M${X(0)} ${13.84 * m}H${X(16.5)}V${54.16 * m}H${X(0)}`), L(`M${X(0)} ${24.84 * m}H${X(5.5)}V${43.16 * m}H${X(0)}`)); }
    const shots = []; for (let i = 0; i < c.shots.length; i += 3) shots.push(c.shots.slice(i, i + 3));
    for (const [sx, sy, goal] of shots.sort((a, b) => a[2] - b[2])) g.push(dot((sx / 100) * pw, (sy / 100) * ph, goal ? 5 : 3.5, goal ? 'goal' : 'shot'));
    const goals = shots.filter((q) => q[2]).length;
    g.push(s('path', { d: `M${pw / 2 - 40} ${ph + 18}h74m-8 -6l8 6l-8 6`, class: 'chalk' }), text(pw / 2 - 50, ph + 23, 'Attacking', '', 'end'));
    return { svg: board(w, ph + 32, g), key: [['heat', 'More touches where it is brighter'], ['shot', `Shot: ${shots.length - goals}`], ['goal', `Goal: ${goals}`]], say: `${shots.length} shots, ${goals} goals, drawn on a pitch.`, how: 'The pitch from above. He attacks the goal on the right, so his right wing is along the bottom.' };
  },
  // results in a row: a win stands up, a draw sits on the line, a defeat hangs down
  form(c, x, w) {
    const by = new Map(); c.ms.forEach((m) => { if (!by.has(m.s)) by.set(m.s, []); by.get(m.s).push(m); });
    const rows = by.size > 1 && c.ms.length > 38 ? [...by.entries()] : [[null, c.ms]], l = rows.length > 1 ? 54 : 0, k = Math.min((w - l) / Math.max(...rows.map((r) => r[1].length)), 44), rh = 64, g = [], tips = [], W = { W: 0, D: 0, L: 0 };
    const key = (q) => q.s * 1000 + q.i, order = c.ms.map((m) => key(m.g)), a = c.from ? order.indexOf(key(c.from)) : 0, b = c.to ? order.indexOf(key(c.to)) : c.ms.length - 1; let n = 0;
    rows.forEach(([q, ms], j) => {
      const mid = rh * j + 32; if (q) g.push(text(0, mid + 5, short(q), 'dim')); g.push(line(l, mid, l + k * ms.length, mid, 'grid'));
      ms.forEach((m, i) => { const cx = l + k * i + k / 2, bw = Math.max(3, k - 3), on = n >= a && n <= b; n++; W[m.r]++; g.push(rect(cx - bw / 2, m.r === 'W' ? mid - 24 : m.r === 'D' ? mid - 4 : mid, bw, m.r === 'D' ? 8 : 24, m.r === 'L' ? 'mark' : on ? 'hi' : 'soft')); if (rows.length === 1) tips.push([cx, `${seasonName(m.s)}: ${x.N(m.g.h)} ${m.g.hg}-${m.g.ag} ${x.N(m.g.a)}`]); });
    });
    return { svg: board(w, rh * rows.length, g), tips, say: `${c.ms.length} matches: ${W.W} won, ${W.D} drawn, ${W.L} lost.`, note: `${W.W} won, ${W.D} drawn, ${W.L} lost.`, how: 'One block for each match, oldest first. Up is a win, on the line is a draw, down is a defeat.' };
  },
  split(c, x, w) {
    let at = 0; const g = [], h = 64, in100 = (p) => Math.round(p.n * 100);
    c.parts.forEach((p, i) => { const len = p.n * w; g.push(rect(at + (i ? 1.5 : 0), 0, len - 1.5, h, p.hi ? 'hi' : i % 2 ? 'soft' : 'mark')); if (len > 34) g.push(text(at + 10, 40, in100(p), 'big on')); at += len; });
    return { svg: board(w, h, g), key: c.parts.map((p, i) => [p.hi ? 'hi' : i % 2 ? 'soft' : 'mark', `${p.label}: ${in100(p)}`]), say: `In every 100: ${c.parts.map((p) => `${p.label} ${in100(p)}`).join(', ')}.`, note: c.note ?? 'In every 100.' };
  },
  versus(c, x, w) {
    const g = [], mid = w / 2, rh = 58; let y = 26;
    g.push(text(mid - 10, 16, cut(c.a, mid - 14), 'b', 'end'), text(mid + 10, 16, cut(c.b, mid - 14), 'b'));
    for (const r of c.rows) {
      const max = c.max || Math.max(r.a, r.b, 1e-9), room = mid - 58, A = (r.a / max) * room, B = (r.b / max) * room;
      g.push(text(mid, y + 18, r.label, '', 'middle'), rect(mid - 1 - A, y + 26, A, 22, 'hi'), rect(mid + 1, y + 26, B, 22, 'mark'), text(mid - 9 - A, y + 43, fmt(r.a), 'b', 'end'), text(mid + 9 + B, y + 43, fmt(r.b), 'b')); y += rh;
    }
    return { svg: board(w, y + 4, g), say: c.rows.map((r) => `${r.label}: ${c.a} ${fmt(r.a)}, ${c.b} ${fmt(r.b)}`).join('. ') };
  },
  // a season on each side of the line
  tally(c, x, w, o) {
    const n = c.items.length, h = 150, mid = h / 2 - 8, k = Math.min(w / n, 40), r = Math.min(k * 0.42, 12), g = [line(0, mid, k * n, mid, 'thick')], tips = [], yes = c.items.filter((i) => i.yes), name = (i) => i.label || (i.t !== undefined ? x.N(i.t) : '');
    c.items.forEach((i, j) => { const cx = k * j + k / 2; g.push(dot(cx, i.yes ? mid - 26 : mid + 26, r, i.yes ? 'hi' : 'ring')); tips.push([cx, `${i.s ? `${seasonName(i.s)}: ` : ''}${[name(i), i.yes ? c.yes : c.no, i.sub].filter(Boolean).join(', ')}`]); });
    if (c.items[0].s) g.push(text(0, h - 6, short(c.items[0].s), 'dim'), text(k * n, h - 6, short(c.items.at(-1).s), 'dim', 'end'));
    const rest = c.items.filter((i) => !i.yes), few = (rest.length <= yes.length ? rest : yes), lab = rest.length <= yes.length ? c.no : c.yes;
    return { svg: board(w, h, g), tips, key: [['hi', `${c.yes}: ${yes.length}`], ['ring', `${c.no}: ${rest.length}`]], note: o.detail > 2 && few.length && c.items[0].s ? `${lab}: ${few.map((i) => `${name(i)} ${short(i.s)}`.trim()).join(', ')}.` : '', say: `${c.yes}: ${yes.length}. ${c.no}: ${rest.length}.`, how: 'One ball for each season. Above the line it happened, below the line it did not.' };
  },
  columns(c, x, w) {
    const h = 210, base = h - 30, n = c.cols.length, k = Math.min(w / n, 74), max = Math.max(...c.cols.map((q) => q.n), 1e-9), b = Math.max(2, k - Math.min(8, k * 0.2)), g = [line(0, base, k * n, base)], tips = [], every = Math.ceil((wide(c.cols.reduce((a, q) => (q.label.length > a.length ? q.label : a), '')) + 10) / k);
    c.cols.forEach((q, i) => { const cx = k * i + k / 2, y = (q.n / max) * (base - 28); g.push(rect(cx - b / 2, base - y, b, y, q.hi ? 'hi' : 'mark')); if (k >= 30 || q.n === max) g.push(text(cx, base - y - 8, q.n > 0 && q.n < 1 ? 'under 1' : fmt(q.n < 20 && c.unit === 'times in 100' ? Math.round(q.n) : q.n), 'b', 'middle')); if (i % every === 0) g.push(text(cx, h - 8, q.label, '', i || k > 40 ? 'middle' : 'start')); tips.push([cx, `${q.label}: ${fmt(q.n)} ${c.unit || ''}`.trim()]); });
    return { svg: board(w, h, g), tips, unit: c.unit, say: tips.map((t) => t[1]).join(', ') };
  },
  // league titles since 1888
  years(c, x, w) {
    const h = 112, y0 = 1888, y1 = 2027, px = (y) => 6 + ((y - y0) / (y1 - y0)) * (w - 12), mid = 56, all = [...c.old.map((y) => [y, 0]), ...c.pl.map((y) => [y, 1])], g = [rect(px(1992), mid - 26, px(y1) - px(1992) + 6, 52, 'band'), line(0, mid, w, mid, 'thick'), text(w, 18, 'Premier League', '', 'end')];
    for (const y of [1888, 1914, 1939, 1965, 1992]) g.push(text(y === 1888 ? 0 : px(y), h - 4, y, 'dim', y === 1888 ? 'start' : 'middle'));
    all.forEach(([y, pl]) => g.push(dot(px(y + 0.5), mid, 6, pl ? 'hi rim' : 'mark rim')));
    if (!all.length) g.push(text(0, 18, 'None', 'b'));
    return { svg: board(w, h, g), tips: all.map(([y, pl]) => [px(y + 0.5), `Champions in ${seasonName(y)}${pl ? '' : ', the old First Division'}`]), note: all.length && all.length < 14 ? `${all.map(([y]) => seasonName(y)).join(', ')}.` : '', key: all.length ? [['mark', `Before 1992: ${c.old.length}`], ['hi', `Premier League: ${c.pl.length}`]] : null, say: all.length ? `Titles: ${all.map(([y]) => seasonName(y)).join(', ')}.` : 'No titles.', how: 'One ball for each title. The top division was called the First Division until 1992.' };
  },
  spells(c, x, w) {
    const g = [], rh = 54, max = 3; c.rows.forEach((r, i) => { const y = i * rh, len = (r.n / max) * (w - 50); g.push(text(0, y + 16, cut(`${r.label}, ${x.N(r.t)} ${r.from} to ${r.to}`, w), i ? '' : 'b'), rect(0, y + 24, w - 50, 18, 'band'), rect(0, y + 24, len, 18, i ? 'mark' : 'hi'), text(w, y + 39, fmt(r.n), 'b', 'end')); });
    return { svg: board(w, rh * c.rows.length, g), note: 'A full bar would be three points from every match. Counts matches from 2010.', say: c.rows.map((r) => `${r.label} at ${x.N(r.t)}: ${fmt(r.n)} points a match`).join('. ') };
  },
  // where one player stands on each measure: everyone in a row, the best at the right, the one asked about as the ball
  places(c, x, w) {
    const g = [], rh = 58, k = (w - 20) / Math.max(1, c.of - 1), px = (n) => 10 + (c.of - n) * k, r = Math.min(5, Math.max(1.2, k * 0.32));
    c.rows.forEach((row, i) => {
      const y = i * rh;
      g.push(text(0, y + 16, row.label, 'b'), text(w, y + 16, `${nth(row.n)} of ${c.of}`, row.n === 1 ? 'b' : '', 'end'));
      for (let n = 1; n <= c.of; n++) if (n !== row.n) g.push(dot(px(n), y + 35, r, 'mark'));
      g.push(dot(px(row.n), y + 35, 9, 'hi rim'));
    });
    return { svg: board(w, rh * c.rows.length - 8, g), key: [['hi', c.who], ['mark', 'Everyone else']], note: 'The best is furthest to the right.', say: c.rows.map((r) => `${r.label}: ${nth(r.n)} of ${c.of}`).join(', ') };
  },
  profile(c, x, w) {
    const g = [], rh = 46; c.rows.forEach((r, i) => { const y = i * rh; g.push(text(0, y + 14, r.label, r.hi ? 'b' : ''), rect(0, y + 21, w - 44, 14, 'band'), rect(0, y + 21, ((w - 44) * r.n) / 100, 14, r.hi ? 'hi' : 'mark'), text(w, y + 34, fmt(r.n), 'b', 'end')); });
    g.push(line((w - 44) / 2, 0, (w - 44) / 2, rh * c.rows.length - 8, 'dash'));
    return { svg: board(w, rh * c.rows.length, g), note: 'Out of 100 players in the same position. The dashed line is the middle one.', say: c.rows.map((r) => `${r.label} ${r.n}`).join(', ') };
  },
};
export const kinds = Object.keys(D);

// a chart with its title, its key and, where there are points to move along, a line that names the one under your finger
export function figure(chart, ctx, opt) {
  const fig = document.createElement('figure'), cap = document.createElement('figcaption'), stage = document.createElement('div'), key = document.createElement('ul'), read = document.createElement('p'), more = document.createElement('p');
  fig.className = 'fig'; fig.dataset.kind = chart.type; cap.className = 'fig__t'; cap.textContent = chart.title; stage.className = 'fig__s'; key.className = 'fig__k'; read.className = 'fig__r'; more.className = 'fig__n';
  let now = null, at = -1, width = 0;
  const point = (i) => {
    if (!now.tips?.length) return;
    at = Math.max(0, Math.min(now.tips.length - 1, i)); read.textContent = now.tips[at][1];
    let bar = now.svg.querySelector('.cursor'); if (!bar) { bar = line(0, 0, 0, 0, 'cursor'); now.svg.append(bar); }
    const h = now.svg.viewBox.baseVal.height; for (const [k, v] of [['x1', now.tips[at][0]], ['x2', now.tips[at][0]], ['y1', 0], ['y2', h]]) bar.setAttribute(k, v);
    stage.setAttribute('aria-valuenow', at + 1); stage.setAttribute('aria-valuetext', now.tips[at][1]);
  };
  const paint = () => {
    const w = Math.floor(stage.clientWidth); if (!w || w === width) return; width = w;
    now = D[chart.type](chart, ctx, w, opt); now.svg.setAttribute('aria-hidden', 'true'); stage.replaceChildren(now.svg);
    key.replaceChildren(...(now.key || []).map(([c, t]) => { const li = document.createElement('li'), i = document.createElement('i'); i.className = `k k--${c}`; li.append(i, t); return li; })); key.hidden = !now.key;
    const notes = [opt.football < 2 && now.how, now.note || chart.note].filter(Boolean); more.textContent = notes.join(' '); more.hidden = !notes.length;
    if (now.tips?.length > 1) {
      for (const [k, v] of Object.entries({ role: 'slider', tabindex: 0, 'aria-label': `${chart.title}. ${now.say}`, 'aria-valuemin': 1, 'aria-valuemax': now.tips.length, 'aria-valuenow': at < 0 ? now.tips.length : at + 1, 'aria-valuetext': at < 0 ? now.say : now.tips[at][1] })) stage.setAttribute(k, v);
      read.textContent = at < 0 ? (opt.hint ? 'Slide along the chart for each number.' : '') : now.tips[at][1]; if (at >= 0) point(at);
    } else { stage.setAttribute('role', 'img'); stage.setAttribute('aria-label', now.say); read.hidden = true; }
  };
  const find = (e) => { const b = now.svg.getBoundingClientRect(), px = ((e.clientX - b.left) / b.width) * width; let best = 0; now.tips.forEach((t, i) => { if (Math.abs(t[0] - px) < Math.abs(now.tips[best][0] - px)) best = i; }); point(best); };
  stage.addEventListener('pointermove', (e) => { if (now?.tips?.length > 1) find(e); });
  stage.addEventListener('pointerdown', (e) => { if (now?.tips?.length > 1) find(e); });
  stage.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d && now?.tips?.length > 1) { e.preventDefault(); point((at < 0 ? now.tips.length : at) + d); } });
  new ResizeObserver(() => requestAnimationFrame(paint)).observe(stage);
  fig.append(cap, stage, read, key, more);
  return fig;
}
export { board, rect, dot, line, text };
