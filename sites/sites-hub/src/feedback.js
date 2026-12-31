// The one feedback page every site and game links to: a text box and a Send button, built here so it needs no script.
// What people type is stored as text and never acted on; nothing about the sender is kept.
import { header, footer } from '../../../packages/nk-design-system/chrome/chrome.mjs';
import { THEME_HEAD } from '../../../packages/foundation/theme.mjs';
import words from './feedback-words.json' with { type: 'json' };

export const MAX = 1000; // characters in one note
export const DAILY = 200; // notes a day from everyone together, so a flood can't fill the database
const HOME = 'https://sites.hatethespurs.com/';
// A site with a domain of its own keeps the name its notes always had.
const OWN = { 'phonehelpforall.com': 'phonehelp', 'www.phonehelpforall.com': 'phonehelp' };
export const RTL = ['ar', 'fa', 'he', 'ur'];
// Other tags a device or a link may use for a language kept here under one code.
const ALSO = [[/^zh-(hant|tw|hk|mo)\b/i, 'zh-Hant'], [/^zh\b/i, 'zh-Hans'], [/^n[bn]\b/i, 'no'], [/^iw\b/i, 'he'], [/^tl\b/i, 'fil'], [/^in\b/i, 'id']];
// packages/foundation/theme-hash.mjs, pasted: a Worker bundle has no business importing node:crypto (the root theme test compares them).
const THEME_HASH = "'sha256-1jhPb4CokfQCkbqak8d5wgiO55VSa7gSCKZPEXYaRS4='";

// The page a note is about: one of ours, without its query or hash (a room code has no business here).
export function ours(value) {
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || !(OWN[u.hostname] || /(^|\.)hatethespurs\.com$/.test(u.hostname))) return null;
    return { site: OWN[u.hostname] || u.hostname.split('.')[0], page: u.pathname.slice(0, 200), url: `${u.origin}${u.pathname.slice(0, 200)}` };
  } catch {
    return null;
  }
}

// ?lang, then a translated page's /es/ address, then the device's own languages.
export function language(asked, from, accept = '') {
  const tries = [asked, from?.page.split('/')[1], ...accept.split(',').map((p) => p.split(';')[0].trim())];
  for (const t of tries) {
    if (!t) continue;
    const hit = Object.keys(words).find((c) => c.toLowerCase() === t.toLowerCase())
      || ALSO.find(([tag]) => tag.test(t))?.[1]
      || Object.keys(words).find((c) => c === t.split('-')[0].toLowerCase());
    if (hit) return hit;
  }
  return 'en';
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page({ lang, from, message = '', error = '', sent = false }, status = 200) {
  const w = words[lang];
  const back = `<a class="nk-btn nk-btn--secondary" href="${esc(from?.url || HOME)}">${esc(w.back)}</a>`;
  const body = sent
    ? `<h1>${esc(w.sent)}</h1><p class="fb__row">${back}</p>`
    : `<h1>${esc(w.title)}</h1>
<form class="fb" method="post" action="/feedback/">
<label class="fb__ask" for="message">${esc(w.ask)}</label>
${error ? `<p class="fb__error" role="alert" id="problem">${esc(w[error])}</p>` : ''}
<textarea id="message" name="message" rows="6" maxlength="${MAX}" required dir="auto"${error ? ' aria-describedby="problem" aria-invalid="true"' : ''}>${esc(message)}</textarea>
<p class="fb__hp" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></p>
<input type="hidden" name="from" value="${esc(from?.url || '')}">
<input type="hidden" name="lang" value="${lang}">
<p class="fb__note">${esc(w.privacy)}</p>
<p class="fb__row"><button class="nk-btn nk-btn--primary" type="submit">${esc(w.send)}</button>${back}</p>
</form>`;
  const html = `<!doctype html>
<html lang="${lang}" dir="${RTL.includes(lang) ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
${THEME_HEAD}
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(w.title)} - Hate the Spurs</title>
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-dark.svg" type="image/svg+xml" media="(prefers-color-scheme: dark)">
<link rel="stylesheet" href="/ds/css/tokens.css">
<link rel="stylesheet" href="/ds/css/base.css">
<link rel="stylesheet" href="/ds/css/chrome.css">
<link rel="stylesheet" href="/ds/css/components.css">
<link rel="stylesheet" href="/site.css">
<link rel="stylesheet" href="/feedback.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
${header({ name: 'Hate the Spurs', help: { href: '/help/' }, family: 'none' })}
<main id="main" class="nk-textpage">
${body}
</main>
${footer({ credits: 'sites-hub' })}
</body>
</html>
`;
  return new Response(html, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'content-security-policy': `default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; script-src ${THEME_HASH} https://static.cloudflareinsights.com; connect-src https://cloudflareinsights.com; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`,
      'strict-transport-security': 'max-age=31536000',
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'strict-origin-when-cross-origin',
    },
  });
}

// null when the note is kept; otherwise which line of words says why not.
async function keep(env, request, { from, lang, message }) {
  if (message.length < 3) return 'empty';
  if (message.length > MAX) return 'long';
  if ((message.match(/https?:\/\/|www\./gi) || []).length > 2) return 'links';
  // The address is used to count sends in a minute and is not stored.
  const { success } = await env.SENDS.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' });
  if (!success) return 'busy';
  const today = await env.DB.prepare("SELECT COUNT(*) AS n, SUM(message = ?1) AS same FROM feedback WHERE at >= date('now')").bind(message).first();
  if (today.same) return null; // sent twice: one copy is enough
  if (today.n >= DAILY) return 'busy';
  await env.DB.prepare('INSERT INTO feedback (site, page, lang, message) VALUES (?1, ?2, ?3, ?4)')
    .bind(from?.site || 'unknown', from?.page || '', lang, message).run();
  return null;
}

export async function feedback(request, env) {
  const url = new URL(request.url);
  const accept = request.headers.get('accept-language') || '';
  if (request.method !== 'POST') {
    // A visit from this page itself (the footer link on it) says nothing about where the person was.
    const referrer = request.headers.get('referer');
    const from = referrer && !referrer.startsWith(`${url.origin}/feedback`) ? ours(referrer) : null;
    return page({ lang: language(url.searchParams.get('lang'), from, accept), from });
  }
  // Only our own form may post here.
  if (request.headers.get('origin') !== url.origin) return new Response('Not allowed', { status: 403 });
  if (Number(request.headers.get('content-length') || 0) > 16000) return new Response('Too large', { status: 413 });
  let form;
  try { form = await request.formData(); } catch { return new Response('Bad request', { status: 400 }); }
  const from = ours(form.get('from'));
  const lang = language(form.get('lang'), from, accept);
  const message = String(form.get('message') || '').replace(/\r\n/g, '\n').trim();
  if (form.get('website')) return page({ lang, from, sent: true }); // only a robot fills the hidden box
  let error;
  try { error = await keep(env, request, { from, lang, message }); } catch { error = 'failed'; }
  if (error) return page({ lang, from, message: message.slice(0, MAX), error }, error === 'busy' ? 429 : error === 'failed' ? 503 : 400);
  return page({ lang, from, sent: true });
}
