// The "no resting shadow" rule (docs/design-standard.md, "Interaction states"): a box, card, hero, sheet, modal, toast, code box, score box,
// result card or table never has a shadow at rest. The offset shadow is a hover / press state only. Two checks share these helpers:
//   scripts/no-resting-shadow.test.mjs   source scan of every app's CSS, inline styles and JS-injected styles (no browser needed)
//   scripts/no-resting-shadow.e2e.mjs    every route of every app in Chromium and WebKit, computed style of every element
// Allowed at rest: `none`, an `inset` shadow (the nav-current underline), and a spread-only ring `0 0 0 Npx` (focus ring or a selected-state ring).
// `.ct-card--dragging` is the card kit's press state while a card is held by the pointer (packages/card-table/drag.js).
export const STATE = /:(hover|active|focus|focus-visible|focus-within)\b|\.ct-card--dragging\b/;

// split a value on top-level commas (not inside var(...) or rgb(...))
export function layersOf(v) {
  const out = []; let depth = 0, cur = '';
  for (const ch of String(v)) {
    if (ch === '(') depth++; else if (ch === ')') depth--;
    if (ch === ',' && !depth) { out.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}
export const layerOk = (l) => /\binset\b/.test(l) || (/^(?:[^\s]+\s+)?0(?:px)?\s+0(?:px)?\s+0(?:px)?(?:\s+\S+)*$/.test(l) && !/var\(--[\w-]*shadow/.test(l));

// a box-shadow value is allowed at rest when it draws no offset or blur drop shadow
export function allowedAtRest(value) {
  const v = String(value).trim().toLowerCase();
  if (!v || v === 'none' || v === 'initial' || v === 'unset' || v === 'inherit' || v === '0 0 0 transparent') return true;
  if (/^var\(--[\w-]*(ring|focus)[\w-]*\)$/.test(v)) return true;
  // every comma-separated layer must be inset or spread-only (0 offset, 0 blur)
  return layersOf(v).every(layerOk);
}

// computed box-shadow (browser serialisation, e.g. "rgb(0, 0, 0) 5px 5px 0px 0px") allowed at rest
export function computedAllowed(v) {
  if (!v || v === 'none') return true;
  return layersOf(v).every((l) => {
    if (/\binset\b/.test(l)) return true;
    const n = (l.replace(/(rgba?|color|oklch|oklab|hsla?|lab|lch)\([^)]*\)/g, ' ').match(/-?\d*\.?\d+(?:px)?/g) || []).map(parseFloat);
    return !n[0] && !n[1] && !n[2]; // x, y, blur all zero: a ring or nothing
  });
}

// CSS rules in any text (a .css file, a <style> block, a JS template literal): [{ selector, body }]
export function rules(text) {
  const t = text.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = []; const re = /([^{}]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(t))) out.push({ selector: m[1].trim(), body: m[2] });
  return out;
}

// offences in one file's text: [{ line, why }]
export function scan(text) {
  const bad = [];
  const lineOf = (needle, from = 0) => text.slice(0, Math.max(0, text.indexOf(needle, from))).split('\n').length;
  for (const r of rules(text)) {
    if (!r.selector || r.selector.startsWith('@')) continue;
    for (const d of r.body.matchAll(/(?:^|[;\s])box-shadow\s*:\s*([^;}]+)/gi)) {
      const val = d[1].trim().replace(/\s*!important$/i, '');
      if (allowedAtRest(val)) continue;
      const parts = r.selector.split(/,(?![^(]*\))/);
      if (parts.every((p) => STATE.test(p))) continue;
      bad.push({ line: lineOf(d[0].trim()), why: `${r.selector.slice(0, 80)} { box-shadow: ${val} }` });
    }
  }
  // style="box-shadow:..." and el.style.boxShadow = '...' / setProperty('box-shadow', ...)
  for (const m of text.matchAll(/style\s*=\s*["'][^"']*box-shadow\s*:\s*([^;"']+)/gi)) if (!allowedAtRest(m[1])) bad.push({ line: lineOf(m[0]), why: `inline style box-shadow: ${m[1]}` });
  for (const m of text.matchAll(/(?:style\.boxShadow\s*=\s*|setProperty\(\s*['"]box-shadow['"]\s*,\s*)(['"`])([^'"`]*)\1/g)) if (!allowedAtRest(m[2])) bad.push({ line: lineOf(m[0]), why: `script box-shadow: ${m[2]}` });
  return bad;
}
