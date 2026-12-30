// The light/dark and text size choices for every game and site (docs/design-standard.md, "Light and dark" and "Text size").
// One source, three outputs:
//   1. THEME_SCRIPT: a tiny inline script for <head> that runs BEFORE first paint. It reads the saved choice (a cookie on
//      .hatethespurs.com shared by every app, localStorage as the fallback) and sets <html data-theme="light|dark">. With no
//      saved choice it sets nothing, so the page follows prefers-color-scheme. "Automatic" forgets the
//      choice again. The browser bar takes the top bar's own colour. It also owns the three
//      choices: one delegated click handler, the aria state, <meta name="theme-color"> and the dark favicon / logo variants.
//   2. themeSettings(prefix): the "Settings" row in the menu, holding light or dark and the text size.
//   3. Its CSS, in packages/foundation/components.mjs (rendered into family.css and chrome.css).
// The choice only swaps ground, ink and surface tokens. Each app's accent colours are untouched by it.
// Pages carry the script as <!-- gk-theme {} --><script>…</script><!-- /gk-theme --> (games) or nk-theme (sites);
// `npm run sync-kit` / `sync-ds` fill it. A page that is dark by design (Mafia Night) adds data-theme-auto="dark" to <html>.

export const THEME_COOKIE = 'theme';
export const THEME_DOMAIN = '.hatethespurs.com';
export const THEME_MAX_AGE = 31536000; // one year

// The cookie string for a choice on a host. Domain only on *.hatethespurs.com (a browser drops it anywhere else).
export function themeCookie(value, host, secure = true) {
  if (value !== 'light' && value !== 'dark') throw new Error('theme is light or dark');
  const dom = /(^|\.)hatethespurs\.com$/.test(host) ? `; Domain=${THEME_DOMAIN}` : '';
  return `${THEME_COOKIE}=${value}${dom}; Path=/; Max-Age=${THEME_MAX_AGE}; SameSite=Lax${secure ? '; Secure' : ''}`;
}

export const THEME_SCRIPT = `(function(){var d=document.documentElement,K='theme',ls=null;try{ls=localStorage}catch(e){}
function ok(t){return t==='light'||t==='dark'?t:null}
function okz(t){return t==='large'||t==='largest'?t:null}
function get(n){var m=new RegExp('(?:^|; )'+n+'=([a-z]+)(?:;|$)').exec(document.cookie),t=m&&m[1];if(!t&&ls)try{t=ls.getItem(n)}catch(e){}return t}
function size(t){if(t)d.setAttribute('data-text',t);else d.removeAttribute('data-text')}
function keep(k,t){put(k,t||'',t?'Max-Age=31536000':'Max-Age=0');if(ls)try{t?ls.setItem(k,t):ls.removeItem(k)}catch(e){}}
function put(k,v,age){var h=location.hostname;document.cookie=k+'='+v+(/(^|\\.)hatethespurs\\.com$/.test(h)?'; Domain=.hatethespurs.com':'')+'; Path=/; '+age+'; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')}
function save(t){keep(K,t)}
function forget(){keep(K);d.removeAttribute('data-theme')}
function apply(t){if(t)d.setAttribute('data-theme',t)}
function bar(){var e=document.querySelector('.nk-top,.f-header'),s=document.querySelectorAll('meta[name=theme-color]'),c,i,x;
for(;e;e=e.parentElement){c=getComputedStyle(e).backgroundColor;if(!/^transparent|, 0\\)$|\\/ 0\\)$/.test(c))break}
if(!e){if(!d.getAttribute('data-theme'))return;c=getComputedStyle(d).backgroundColor}
if(c[0]!=='r'){x=document.createElement('canvas').getContext('2d');x.fillStyle=c;x.fillRect(0,0,1,1);c='rgb('+x.getImageData(0,0,1,1).data.slice(0,3)+')'}
if(!s.length){x=document.head.appendChild(document.createElement('meta'));x.name='theme-color';s=[x]}
for(i=0;i<s.length;i++){s[i].setAttribute('content',c);s[i].removeAttribute('media')}}
function sync(){var o=d.getAttribute('data-theme'),i,n,s=document.querySelectorAll('[data-theme-choice]');
for(i=0;i<s.length;i++)s[i].setAttribute('aria-pressed',s[i].getAttribute('data-theme-choice')===(o||'auto')?'true':'false')
n=d.getAttribute('data-text')||'standard';s=document.querySelectorAll('[data-text-choice]');
for(i=0;i<s.length;i++){o=s[i].getAttribute('data-text-choice')===n;if(s[i].type==='radio')s[i].checked=o;else s[i].setAttribute('aria-pressed',o)}
o=d.getAttribute('data-theme')
s=document.querySelectorAll('link[rel~=icon][media],picture source[media]');
for(i=0;i<s.length;i++){n=s[i].getAttribute('data-scheme');if(!n){n=/prefers-color-scheme:\\s*(dark|light)/.exec(s[i].getAttribute('media'));n=n&&n[1];if(n)s[i].setAttribute('data-scheme',n)}if(n)s[i].setAttribute('media',o?(n===o?'all':'not all'):'(prefers-color-scheme: '+n+')')}
bar()}
function later(){sync();setTimeout(bar,400)}
var t=ok(get(K));apply(t);size(okz(get('text')));if(t&&ls)try{if(!/(?:^|; )theme=/.test(document.cookie))save(t)}catch(e){}
document.addEventListener('DOMContentLoaded',later);
addEventListener('pageshow',function(e){if(e.persisted){d.removeAttribute('data-theme');apply(ok(get(K)));size(okz(get('text')));later()}});
try{new MutationObserver(later).observe(d,{attributes:true,attributeFilter:['data-theme']})}catch(e){}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',later)}catch(e){}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-theme-choice],[data-text-choice]');if(!b)return;
if(b.hasAttribute('data-text-choice')){var z=okz(b.getAttribute('data-text-choice'));size(z);keep('text',z);sync();return}
var n=ok(b.getAttribute('data-theme-choice'));if(n){d.setAttribute('data-theme',n);save(n)}else forget();sync()});
})();`;

export const THEME_HEAD = `<script>${THEME_SCRIPT}</script>`;

// "Settings" in the menu opens its own screen with a way back (owner asks 2026-12-26 and 2026-12-28): a popover, so it
// opens, closes on Escape and returns to the menu without script.
const GEAR = '<path d="M4 7.5h8.5M17.5 7.5H20M4 16.5h2.5M11.5 16.5H20"/><circle cx="15" cy="7.5" r="2.5"/><circle cx="9" cy="16.5" r="2.5"/>';

// p: 'f-' (games) or 'nk-' (sites). "Automatic" and "Standard" are pressed until the script says otherwise, which is right without JS.
const choices = (p, label, kind, options) => `<div role="group" aria-label="${label}"><span class="${p}settings__label" aria-hidden="true">${label}</span>`
  + options.map(([v, word], i) => `<button type="button" class="${p}settings__choice" data-${kind}-choice="${v}" aria-pressed="${i === 0}"><span>${word}</span></button>`).join('')
  + '</div>';
const BACK = '<path d="M15 5l-7 7 7 7"/>';
const icon = (d) => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const themeSettings = (p) => `<div class="${p}settings" data-theme-settings><button type="button" class="${p}settings__row" popovertarget="${p}prefs">${icon(GEAR)}<span>Settings</span></button>`
  + `<div class="${p}prefs" id="${p}prefs" popover role="dialog" aria-label="Settings"><div class="${p}prefs__bar"><button type="button" class="${p}prefs__back" popovertarget="${p}prefs" popovertargetaction="hide">${icon(BACK)}<span>Back</span></button><strong>Settings</strong></div><div class="${p}prefs__list">`
  + choices(p, 'Light or dark', 'theme', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']])
  + choices(p, 'Text size', 'text', [['standard', 'Standard'], ['large', 'Large'], ['largest', 'Largest']])
  + `</div></div></div>`;
