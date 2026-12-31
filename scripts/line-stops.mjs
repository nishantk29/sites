// A line ends only when the next word will not fit (owner, 2026-12-28 "The text breaks lines weirdly"; 2026-12-31 "I need
// this fix to never be needed again"). Measured on the rendered page, so it does not matter what caused the short line:
// a no-break space, a nowrap span, text-wrap balance or pretty. Each word is measured by itself, tied or not.
//
// The only words that may be held together, and nothing else may be added without the owner:
//   1. a number and what it counts ("90 days", "iOS 17", "$5 million", "three cards")
//   2. a month and its day, and a name ended by its letter ("Part A")
//   3. a sign with no letters or digits (an arrow, a dash) and the word beside it
// A heading may also pull one word down to save a lone last word, if the line above stays at least 4/5 full.
//
// What it cannot see: a box made narrow on purpose (max-width), Chinese, Japanese, Thai, Lao, Khmer and Burmese (no
// spaces between words), text drawn in canvas, and screens only reached by tapping that no list here opens.

export const HEADING_FULL = 0.8;

// Runs in the page, so it uses nothing from this file but its argument. Returns [kind, what] pairs.
export function lineStops(headingFull = 0.8, debug = false) {
  const found = [];
  const NUMBER = /^[(“"'~+\-−$€£₹¥]*\p{Nd}[\p{Nd},.:/%–-]*(st|nd|rd|th|[A-Z])?[)”"'.,;:!?]*$/u;
  const MONTH = /^(Jan|Feb|Mar|Apr|May|June?|July?|Aug|Sept?|Oct|Nov|Dec|January|February|March|April|August|September|October|November|December)\.?[,]?$/;
  const SIGN = /^[^\p{L}\p{Nd}]+$/u;
  // Small numbers written as words count too ("three cards"); "one" does not, being an ordinary word as often.
  const COUNTED = /^[(“"']?(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)$/i;
  const tied = (a, b) => /^[A-Z][)”"'.,;:!?]?$/.test(b) && b !== 'I' && /^[A-Z]/.test(a) || COUNTED.test(a) || NUMBER.test(a) || NUMBER.test(b) || (MONTH.test(a) && /^\d/.test(b)) || SIGN.test(a) || SIGN.test(b);
  const NO_SPACES = /[\u0e00-\u0eff\u1000-\u109f\u1780-\u17ff\u3040-\u30ff\u3400-\u9fff]/;
  const name = (el) => {
    const t = (el.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    const cls = typeof el.className === 'string' && el.className.trim() ? `.${el.className.trim().split(/\s+/)[0]}` : '';
    return `${el.tagName.toLowerCase()}${cls}${t ? ` "${t}"` : ''}`;
  };
  const inline = (el) => getComputedStyle(el).display.startsWith('inline') || getComputedStyle(el).display === 'contents' || getComputedStyle(el).display === 'none';
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('svg, pre, textarea, select, [contenteditable]')) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    const s = getComputedStyle(el);
    // An inline element's words are measured with the block that holds it.
    if (s.display === 'inline' || s.display === 'contents' || s.display === 'none' || s.visibility === 'hidden') continue;
    if (/nowrap|^pre$/.test(s.whiteSpace)) continue;
    if (/flex|grid|table(?!-cell)/.test(s.display) && el.children.length) continue;
    if ([...el.querySelectorAll('*')].some((c) => !inline(c))) continue;
    if (el.clientWidth < 40 || el.getBoundingClientRect().height < 2) continue;
    const words = [];
    let hard = false;
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      if (n.nodeType === 1) {
        if (n.tagName === 'BR') hard = true;
        else if (/^(IMG|svg|INPUT|BUTTON|VIDEO|CANVAS)$/i.test(n.tagName) || getComputedStyle(n).display.startsWith('inline-')) {
          const r = n.getBoundingClientRect(); // a picture or box in the line takes room, and is not a word
          if (r.width > 1) words.push({ atom: true, word: '', y: r.top + r.height / 2, h: r.height, l: r.left, r: r.right });
        }
        continue;
      }
      if (n.parentElement !== el && (n.parentElement.closest('svg') || getComputedStyle(n.parentElement).display.startsWith('inline-'))) continue;
      const kept = /pre/.test(getComputedStyle(n.parentElement).whiteSpace);
      let at = 0;
      for (const m of n.data.matchAll(/[^ \t\n\r\u00a0\u200b\u3000]+/g)) {
        if (kept && n.data.slice(at, m.index).includes('\n')) hard = true;
        at = m.index + m[0].length;
        const range = document.createRange(); range.setStart(n, m.index); range.setEnd(n, at);
        const rects = [...range.getClientRects()], first = rects[0];
        if (!first || first.width <= 1) continue;
        const mid = (r) => r.top + r.height / 2;
        const row = rects.filter((r) => Math.abs(mid(r) - mid(first)) < 8);
        words.push({ word: m[0], y: mid(first), h: first.height, l: Math.min(...row.map((r) => r.left)), r: Math.max(...row.map((r) => r.right)), split: row.length !== rects.length, tail: rects.find((r) => !row.includes(r)), hard, glued: m.index === 0 && words.length > 0 && !words.at(-1).atom && !/[ \t\n\r\u00a0\u200b]$/.test(words.at(-1).node) && !hard, node: n.data.slice(0, at) });
        hard = false;
      }
    }
    const lines = [];
    for (const w of words) {
      const line = lines.at(-1);
      if (line && Math.abs(w.y - line[0].y) < Math.max(8, line[0].h / 2) && !w.hard) line.push(w); else lines.push([w]);
    }
    let width = el.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    // A mark drawn beside the words of a flex row (the + of a fold) takes room from them.
    if (/flex|grid/.test(s.display)) for (const which of ['::before', '::after']) {
      const mark = getComputedStyle(el, which);
      if (mark.content !== 'none' && mark.content !== 'normal' && mark.position !== 'absolute') width -= (parseFloat(mark.width) || parseFloat(s.fontSize)) + (parseFloat(s.columnGap) || 0);
    }
    // A space is as wide as the font makes it: about twice as wide in a monospaced face.
    const pen = document.createElement('canvas').getContext('2d');
    pen.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    const space = pen.measureText(' ').width + (parseFloat(s.wordSpacing) || 0);
    for (let i = 1; i < lines.length; i++) {
      const next = lines[i][0], end = lines[i - 1].at(-1);
      if (next.atom || end.atom || next.hard || next.split || end.split || next.glued || NO_SPACES.test(next.word)) continue;
      // The second half of a word broken at its hyphen ("falling-|block") starts the line it is on.
      const carried = lines[i - 2]?.at(-1).tail;
      const row = carried ? [...lines[i - 1], { l: carried.left, r: carried.right }] : lines[i - 1];
      const used = Math.max(...row.map((w) => w.r)) - Math.min(...row.map((w) => w.l));
      let need = next.r - next.l + space;
      for (let j = 1; j < lines[i].length; j++) {
        const a = lines[i][j - 1], b = lines[i][j];
        if (b.glued) need += b.r - b.l; else if (!a.atom && !b.atom && tied(a.word, b.word)) need += b.r - b.l + space; else break;
      }
      if (width - used - need <= 4) continue;
      if (/^H[1-6]$/.test(el.tagName) && i === lines.length - 1 && used >= width * headingFull) continue;
      if (debug) found.push(['debug', lines.map((l) => l.map((w) => w.word || '[]').join(' ') + ' {' + Math.round(Math.max(...l.map((w) => w.r)) - Math.min(...l.map((w) => w.l))) + '}').join(' / ') + ' of ' + Math.round(width) + ' next ' + Math.round(next.r - next.l)]);
      found.push(['line stops early', `${name(el)} ("${next.word}" would have fitted)`]);
      break;
    }
  }
  return found;
}
