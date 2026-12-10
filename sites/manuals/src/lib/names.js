// Pure helpers for matching model numbers and naming downloaded files. No I/O, so they are easy to test.

const COMBINING = /[\u0300-\u036f]/g;

// Lower-case, strip accents, keep only letters and digits. "DDJ-FLX4", "ddj flx4" and "DDJ_FLX4" all become "ddjflx4".
export function normalize(text) {
  return String(text ?? '')
    .normalize('NFKD')
    .replace(COMBINING, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '');
}

// URL-safe slug: "TP-Link Tapo" -> "tp-link-tapo". Never empty.
export function slugify(text) {
  const s = String(text ?? '')
    .normalize('NFKD')
    .replace(COMBINING, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return s || 'item';
}

export const TYPE_LABEL = {
  'user-manual': 'User manual',
  'quick-start': 'Quick start guide',
  'setup-guide': 'Setup guide',
  safety: 'Safety guide',
  'service-manual': 'Service manual',
  'spec-sheet': 'Spec sheet',
  info: 'Info sheet',
  other: 'Manual',
};

const BAD_CHARS = /[\\/:*?"<>|\u0000-\u001f\u007f]/g;
const MAX_BASE = 110;

function cleanPart(s) {
  return String(s ?? '')
    .replace(BAD_CHARS, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// "Pioneer DJ DDJ-FLX4 - User manual (EN).pdf". Safe on Windows, macOS and Linux:
// no path separators, no reserved characters, no trailing dots or spaces, capped length.
export function manualFilename({ brand, model, type = 'other', lang = 'en', ext = 'pdf' }) {
  const b = cleanPart(brand);
  let m = cleanPart(model);
  // Some makers put the brand in the model name already ("Sony WH-1000XM5"). Don't say it twice.
  if (b && m.toLowerCase().startsWith(b.toLowerCase() + ' ')) m = m.slice(b.length + 1).trim();
  let base = [b, m].filter(Boolean).join(' ') || 'Manual';
  if (base.length > MAX_BASE) base = base.slice(0, MAX_BASE).trim();
  const label = TYPE_LABEL[type] ?? TYPE_LABEL.other;
  const code = cleanPart(lang).toUpperCase() || 'EN';
  const name = `${base} - ${label} (${code})`.replace(/[. ]+$/, '');
  return `${name}.${String(ext).replace(/[^a-z0-9]/gi, '') || 'pdf'}`;
}

// Plain-ASCII version for the old `filename=` parameter. Accents become base letters, anything else becomes "_".
export function asciiFallback(name) {
  return String(name)
    .normalize('NFKD')
    .replace(COMBINING, '')
    .replace(/[^\x20-\x7e]/g, '_')
    .replace(/["\\%]/g, '_');
}

// RFC 5987 percent-encoding for `filename*=UTF-8''...`.
function encode5987(name) {
  return encodeURIComponent(name).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());
}

export function contentDisposition(name, inline = false) {
  return `${inline ? 'inline' : 'attachment'}; filename="${asciiFallback(name)}"; filename*=UTF-8''${encode5987(name)}`;
}

export function formatBytes(n) {
  if (!Number.isFinite(n) || n <= 0) return '';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`;
}

// Codes makers print that are not language codes ("CN" is a country; they mean Chinese).
const LANG_ALIAS = { cn: true };

const LANG_FALLBACK = { cn: 'Chinese', en: 'English', de: 'German', fr: 'French', es: 'Spanish', it: 'Italian', ja: 'Japanese', zh: 'Chinese', pt: 'Portuguese', nl: 'Dutch', ko: 'Korean' };

export function languageName(code) {
  const c = String(code || 'en').toLowerCase();
  if (c in LANG_ALIAS) return LANG_FALLBACK[c];
  try {
    const n = new Intl.DisplayNames(['en'], { type: 'language' }).of(c);
    if (n && n !== c) return n;
  } catch {
    // Intl.DisplayNames can throw on a malformed code; fall through to the short table.
  }
  return LANG_FALLBACK[c] ?? c.toUpperCase();
}

// Makers put a list of language codes in the title, like "Quick Start Guide (EN FR DE IT NL ES PT RU JA CN)".
// Pull those codes out so the title reads plainly and the languages can be shown in words.
const CODE = '[A-Za-z]{2}(?:-[A-Za-z]{2})?';
const CODE_LIST = new RegExp(`^(?:bilingual\\s+)?${CODE}(?:\\s*[ /]\\s*${CODE})+$`, 'i');

export function splitTitleLanguages(title) {
  const langs = [];
  const clean = String(title ?? '').replace(/\s*\(([^()]*)\)/g, (whole, inner) => {
    const keep = inner.split(',').map((s) => s.trim()).filter((part) => {
      if (!CODE_LIST.test(part)) return true;
      for (const c of part.replace(/^bilingual\s+/i, '').split(/[ /]+/)) langs.push(c.toLowerCase());
      return false;
    });
    if (keep.length === inner.split(',').length) return whole;
    return keep.length ? ` (${keep.join(', ')})` : '';
  }).trim();
  return { title: clean || String(title ?? ''), langs: [...new Set(langs)] };
}
