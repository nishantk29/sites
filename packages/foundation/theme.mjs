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

// Lines fill the width and break only when the next word will not fit (owner, 2026-12-28: "The text breaks lines weirdly";
// Safari's text-wrap balance and pretty both even lines out, so sentences stopped halfway). What is left is a last word on
// its own, so that one, and only that one, is kept with the word before it.
export const LINES_SCRIPT = String.raw`(function(){var S='p,li,dd,dt,figcaption,summary,blockquote,legend,caption,h1,h2,h3,h4',done=[],seen=0,t;
function top(n,i){var r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);var c=r.getClientRects()[0];return c&&c.top+c.height/2}
function join(el){var w=document.createTreeWalker(el,4),a=[],n,i,j,after,low,high;while(n=w.nextNode())a.push(n);
for(j=a.length-1;j>=0;j--){n=a[j];for(i=n.data.length-1;i>=0;i--){if(!/[ \n\t\r]/.test(n.data[i])){after=[n,i];continue}if(!after)continue;
var k=i;while(k>=0&&/[ \n\t\r]/.test(n.data[k]))k--;if(k<0)return;
if(/pre|nowrap/.test(getComputedStyle(n.parentNode).whiteSpace))return;
low=top(after[0],after[1]);high=top(n,k);
if(low&&high&&low-high>8){done.push([n,n.data]);n.data=n.data.slice(0,k+1)+'\u00a0'+n.data.slice(i+1)}return}}}
function run(){var w=innerWidth,i;if(w!==seen){seen=w;for(i=done.length;i--;)done[i][0].data=done[i][1];done=[]}
var a=document.querySelectorAll(S);for(i=0;i<a.length;i++)if(!a[i].querySelector(S+',div,ul,ol,table,br')&&!a[i].isContentEditable)join(a[i]);
if(o)o.takeRecords()}
function soon(){clearTimeout(t);t=setTimeout(run,60)}var o;
document.addEventListener('DOMContentLoaded',function(){run();if(document.fonts)document.fonts.ready.then(soon);
o=new MutationObserver(soon);o.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','open','class']})});
addEventListener('load',soon);addEventListener('resize',soon);document.addEventListener('toggle',soon,true);
})();`;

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
})();
${LINES_SCRIPT}`;

export const THEME_HEAD = `<script>${THEME_SCRIPT}</script>`;

// The choice sits behind "Settings" in the menu (owner ask 2026-12-26): a plain <details>, so it opens without script.
const GEAR = '<path d="M4 7.5h8.5M17.5 7.5H20M4 16.5h2.5M11.5 16.5H20"/><circle cx="15" cy="7.5" r="2.5"/><circle cx="9" cy="16.5" r="2.5"/>';

// p: 'f-' (games) or 'nk-' (sites). "Automatic" and "Standard" are pressed until the script says otherwise, which is right without JS.
const choices = (p, label, kind, options) => `<div role="group" aria-label="${label}"><span class="${p}settings__label" aria-hidden="true">${label}</span>`
  + options.map(([v, word], i) => `<button type="button" class="${p}settings__choice" data-${kind}-choice="${v}" aria-pressed="${i === 0}"><span>${word}</span></button>`).join('')
  + '</div>';
export const themeSettings = (p) => `<details class="${p}settings" data-theme-settings><summary><svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${GEAR}</svg><span>Settings</span></summary>`
  + choices(p, 'Light or dark', 'theme', [['auto', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']])
  + choices(p, 'Text size', 'text', [['standard', 'Standard'], ['large', 'Large'], ['largest', 'Largest']])
  + `</details>`;
