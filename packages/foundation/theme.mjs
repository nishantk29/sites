// The light/dark choice for every game and site (docs/design-standard.md, "Light and dark"; owner decision 2026-12-10).
// One source, three outputs:
//   1. THEME_SCRIPT: a tiny inline script for <head> that runs BEFORE first paint. It reads the saved choice (a cookie on
//      .hatethespurs.com shared by every app, localStorage as the fallback) and sets <html data-theme="light|dark">. With no
//      saved choice it sets nothing, so the page follows prefers-color-scheme. A tap that matches the device forgets the
//      choice again, so the button can never leave a visitor stuck. The browser bar takes the top bar's own colour. It also owns the sun/moon
//      button: one delegated click handler, the aria state, <meta name="theme-color"> and the dark favicon / logo variants.
//   2. themeButton(prefix): the icon-only button the shared headers place between the family link and the help icon.
//   3. The button's CSS, in packages/foundation/components.mjs (rendered into family.css and chrome.css).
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
function saved(){var m=/(?:^|; )theme=(light|dark)(?:;|$)/.exec(document.cookie),t=m&&m[1];if(!t&&ls)try{t=ls.getItem(K)}catch(e){}return ok(t)}
function put(v,age){var h=location.hostname;document.cookie=K+'='+v+(/(^|\\.)hatethespurs\\.com$/.test(h)?'; Domain=.hatethespurs.com':'')+'; Path=/; '+age+'; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'')}
function save(t){put(t,'Max-Age=31536000');if(ls)try{ls.setItem(K,t)}catch(e){}}
function forget(){put('','Max-Age=0');if(ls)try{ls.removeItem(K)}catch(e){}d.removeAttribute('data-theme')}
function dev(){return d.getAttribute('data-theme-auto')||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')}
function cur(){return d.getAttribute('data-theme')||dev()}
function apply(t){if(t)d.setAttribute('data-theme',t)}
function bar(){var e=document.querySelector('.nk-top,.f-header'),s=document.querySelectorAll('meta[name=theme-color]'),c,i,x;
for(;e;e=e.parentElement){c=getComputedStyle(e).backgroundColor;if(!/^transparent|, 0\\)$|\\/ 0\\)$/.test(c))break}
if(!e){if(!d.getAttribute('data-theme'))return;c=getComputedStyle(d).backgroundColor}
if(c[0]!=='r'){x=document.createElement('canvas').getContext('2d');x.fillStyle=c;x.fillRect(0,0,1,1);c='rgb('+x.getImageData(0,0,1,1).data.slice(0,3)+')'}
if(!s.length){x=document.head.appendChild(document.createElement('meta'));x.name='theme-color';s=[x]}
for(i=0;i<s.length;i++){s[i].setAttribute('content',c);s[i].removeAttribute('media')}}
function sync(){var c=cur(),o=d.getAttribute('data-theme'),i,n,s=document.querySelectorAll('[data-theme-toggle]');
for(i=0;i<s.length;i++){n=c==='dark'?'Switch to light mode':'Switch to dark mode';s[i].setAttribute('aria-label',n);s[i].setAttribute('title',n);s[i].setAttribute('aria-pressed',c==='dark'?'true':'false')}
s=document.querySelectorAll('link[rel~=icon][media],picture source[media]');
for(i=0;i<s.length;i++){n=s[i].getAttribute('data-scheme');if(!n){n=/prefers-color-scheme:\\s*(dark|light)/.exec(s[i].getAttribute('media'));n=n&&n[1];if(n)s[i].setAttribute('data-scheme',n)}if(n)s[i].setAttribute('media',o?(n===o?'all':'not all'):'(prefers-color-scheme: '+n+')')}
bar()}
function later(){sync();setTimeout(bar,400)}
var t=saved();apply(t);if(t&&ls)try{if(!/(?:^|; )theme=/.test(document.cookie))save(t)}catch(e){}
document.addEventListener('DOMContentLoaded',later);
addEventListener('pageshow',function(e){if(e.persisted){d.removeAttribute('data-theme');apply(saved());later()}});
try{new MutationObserver(later).observe(d,{attributes:true,attributeFilter:['data-theme']})}catch(e){}
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',later)}catch(e){}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-theme-toggle]');if(!b)return;
var n=cur()==='dark'?'light':'dark';if(n===dev())forget();else{d.setAttribute('data-theme',n);save(n)}sync()});
})();`;

export const THEME_HEAD = `<script>${THEME_SCRIPT}</script>`;

const svg = (cls, body) => `<svg class="${cls}" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
// Same 24 x 24 grid and 2.5 stroke as the help icon. Moon while the page is light (tap = go dark), sun while dark.
const MOON = '<path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5 8.6 8.6 0 1 0 20.5 14.6z"/>';
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>';

// p: 'f-' (games) or 'nk-' (sites). Icon only; the accessible name and aria-pressed are set by the script (and are
// right for a light page here, so a page without JS still has a labelled button).
export const themeButton = (p) => `<button type="button" class="${p}theme-toggle" data-theme-toggle aria-label="Switch to dark mode" title="Switch to dark mode" aria-pressed="false">${svg(`${p}theme-toggle__moon`, MOON)}${svg(`${p}theme-toggle__sun`, SUN)}</button>`;
