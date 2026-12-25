// Finds the words on a built page and puts translated ones in their place. A unit is a whole run of text with its
// links and emphasis, keyed by the English itself: when the English changes, the key no longer matches, the page
// shows the new English, and `missing` names it. Tags inside a unit appear as <0>…</0> so addresses are never translated.
const INLINE = new Set(['a', 'strong', 'em', 'span', 'i', 'b', 'br', 'sup', 'sub', 'small', 'abbr']);
const SKIP = new Set(['script', 'style', 'svg']);
const VOID = new Set(['br', 'meta', 'link', 'input', 'img', 'source', 'path', 'circle']);
const ATTRS = /\s(aria-label|title|alt|data-label)="([^"]+)"/g;
const WORDS = /\p{L}/u;

const tokens = (html) => html.match(/<!--[\s\S]*?-->|<(script|style|svg)\b[\s\S]*?<\/\1>|<[^>]+>|[^<]+/g) || [];
const tagName = (t) => (/^<\/?([a-zA-Z][\w-]*)/.exec(t) || [])[1]?.toLowerCase();

// Takes the outer tags and spaces off a run, so the key holds only words and the tags between them.
function trimRun(run) {
  let a = 0, b = run.length;
  for (;;) {
    while (a < b && !run[a].trim()) a++;
    while (b > a && !run[b - 1].trim()) b--;
    if (a >= b) return [a, a];
    const first = run[a], last = run[b - 1];
    if (first[0] === '<' && closeOf(run, a) === b - 1) { a++; b--; continue; }
    if (first[0] === '<') { const c = closeOf(run, a); if (c >= 0 && !run.slice(a, c + 1).some((t) => t[0] !== '<' && WORDS.test(t))) { a = c + 1; continue; } }
    if (last[0] === '<') { const o = openOf(run, b - 1); if (o >= 0 && !run.slice(o, b).some((t) => t[0] !== '<' && WORDS.test(t))) { b = o; continue; } }
    return [a, b];
  }
}
function closeOf(run, i) {
  if (run[i].startsWith('</') || VOID.has(tagName(run[i]))) return -1;
  let depth = 0;
  for (let j = i; j < run.length; j++) {
    if (run[j][0] !== '<' || VOID.has(tagName(run[j]))) continue;
    depth += run[j].startsWith('</') ? -1 : 1;
    if (!depth) return j;
  }
  return -1;
}
function openOf(run, i) { for (let o = i - 1; o >= 0; o--) if (run[o][0] === '<' && closeOf(run, o) === i) return o; return -1; }

function keyOf(part) {
  const tags = [], stack = [];
  const key = part.map((t) => {
    if (t[0] !== '<') return t;
    if (t.startsWith('</')) return `</${stack.pop()}>`;
    const n = tags.push(t) - 1;
    if (VOID.has(tagName(t))) return `<${n}/>`;
    stack.push(n);
    return `<${n}>`;
  }).join('').replace(/\s+/g, ' ');
  return { key, tags };
}
const fill = (text, tags) => text.replace(/<(\/?)(\d+)(\/?)>/g, (m, close, n) => (close ? `</${tagName(tags[n])}>` : tags[n]));

// Cuts a run into pieces that can each be a sentence: at a tag whose partner is outside the run, and between
// neighbouring elements that have no loose words around them (two footer links are two units, not one).
function pieces(run) {
  const lone = run.findIndex((t, i) => t[0] === '<' && !VOID.has(tagName(t)) && (t.startsWith('</') ? openOf(run, i) : closeOf(run, i)) < 0);
  if (lone >= 0) return [...pieces(run.slice(0, lone)), [run[lone]], ...pieces(run.slice(lone + 1))];
  const groups = [];
  for (let i = 0; i < run.length;) {
    const end = run[i][0] === '<' && !VOID.has(tagName(run[i])) ? closeOf(run, i) : i;
    groups.push(run.slice(i, end + 1));
    i = end + 1;
  }
  const loose = groups.some((g) => g.length === 1 && g[0][0] !== '<' && WORDS.test(g[0]));
  if (loose || groups.filter((g) => g.some((t) => t[0] !== '<' && WORDS.test(t))).length < 2) return [run];
  return groups.flatMap((g) => (g.length > 1 ? [[g[0]], ...pieces(g.slice(1, -1)), [g.at(-1)]] : [g]));
}

// Calls look(key) for every unit and attribute; a returned string replaces it. Titles of sources stay as their authors
// wrote them: inside the source lists only the notes (span.note) are ours to translate.
export function translatePage(html, look) {
  let out = '', run = [], sources = false, note = false, term = false;
  const unit = (piece) => {
    const [a, b] = trimRun(piece);
    const part = piece.slice(a, b);
    let text = part.join('');
    if ((!sources || note) && part.some((t) => t[0] !== '<' && WORDS.test(t))) {
      const { key, tags } = keyOf(part);
      const made = look(key.trim());
      if (made != null) text = /^\s*/.exec(text)[0] + fill(made, tags) + /\s*$/.exec(text)[0];
    }
    out += piece.slice(0, a).join('') + text + piece.slice(b).join('');
  };
  const flush = () => { pieces(run).forEach(unit); run = []; };
  const attrs = (tag) => tag.replace(ATTRS, (m, name, v) => ` ${name}="${attr(look(v)) ?? v}"`)
    .replace(/(<meta name="description" content=")([^"]+)/, (m, head, v) => head + (attr(look(v)) ?? v));
  for (const t of tokens(html)) {
    const name = t[0] === '<' ? tagName(t) : null;
    if (t[0] !== '<') { run.push(t); continue; }
    if (SKIP.has(name) || t.startsWith('<!')) { flush(); out += t; continue; }
    if (sources && name === 'span') { flush(); note = !t.startsWith('</'); out += t; continue; }
    if (sources && name === 'a') { flush(); out += t.startsWith('</') ? t : t.replace('<a ', '<a lang="en" dir="ltr" '); continue; }
    // A button that is a word of its sentence (Power's machine pages light a part with it) stays inside the sentence.
    if (name === 'button' && (term || t.includes('class="gt-term"'))) { term = !t.startsWith('</'); run.push(attrs(t)); continue; }
    if (INLINE.has(name)) { run.push(attrs(t)); continue; }
    flush();
    if (name === 'ul') sources = t.includes('class="sources"');
    out += attrs(t);
  }
  flush();
  return out;
}
const attr = (v) => (v == null ? v : v.replaceAll('"', '&quot;'));
