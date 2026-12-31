// Lines fill the width and break only when the next word will not fit (owner, 2026-12-28: "The text breaks lines weirdly").
// Sentences are left exactly as the browser lays them out, even if one word ends up last. Only a heading's lone last word
// is kept with the word before it, and only if the line above stays at least 4/5 full. scripts/line-stops.mjs checks it.
import { KEYS_SCRIPT } from './keyboard.mjs';

const HEADINGS = String.raw`(function(){var S='h1,h2,h3,h4,h5,h6',done=[],seen=0,t;
function top(n,i){var r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);var c=r.getClientRects()[0];return c&&c.top+c.height/2}
function above(el,n,s){var r=document.createRange(),c,i,y,a=1e9,b=-1e9,w=el.clientWidth,p=s-1;while(p>0&&/[ \n\t\r]/.test(n.data[p]))p--;if(s<1)return 1;
r.setStart(el,0);r.setEnd(n,p+1);c=r.getClientRects();if(!c.length)return 1;y=c[c.length-1].top;for(i=0;i<c.length;i++)if(Math.abs(c[i].top-y)<8){a=Math.min(a,c[i].left);b=Math.max(b,c[i].right)}return (b-a)/w}
function join(el){var w=document.createTreeWalker(el,4),a=[],n,i,j,after,end,low,high;while(n=w.nextNode())a.push(n);
for(j=a.length-1;j>=0;j--){n=a[j];for(i=n.data.length-1;i>=0;i--){if(!/[ \n\t\r]/.test(n.data[i])){if(n.data[i]==='\u00a0')return;after=[n,i];end=end||after;continue}if(!after)continue;
var k=i;while(k>=0&&/[ \n\t\r]/.test(n.data[k]))k--;if(k<0)return;
if(/pre|nowrap/.test(getComputedStyle(n.parentNode).whiteSpace))return;
low=top(after[0],after[1]);high=top(n,k);
if(low&&high&&low-high>8){var was=n.data,spill,box=el.getBoundingClientRect(),e=end[1]-(end[0]===n?i-k-1:0),s=k,now;spill=el.scrollWidth;n.data=was.slice(0,k+1)+'\u00a0'+was.slice(i+1);
now=el.getBoundingClientRect();while(s>0&&!/[ \n\t\r\u00a0]/.test(n.data[s-1]))s--;
// Undone if the box grew wider or a line taller, or a column too narrow for the pair broke a word in the middle.
if(now.width>box.width+1||now.height>box.height+1||el.scrollWidth>spill+1||Math.abs(top(end[0],e)-top(n,s))>8||above(el,n,s)<0.8)n.data=was;else done.push([n,was])}return}}}
function run(){var w=innerWidth,i;if(w!==seen){seen=w;for(i=done.length;i--;)done[i][0].data=done[i][1];done=[]}
var a=document.querySelectorAll(S);for(i=0;i<a.length;i++)if(!a[i].querySelector('div,ul,ol,table,br')&&!a[i].isContentEditable)join(a[i]);
if(o)o.takeRecords()}
function soon(){clearTimeout(t);t=setTimeout(run,60)}function again(){seen=0;soon()}var o;
document.addEventListener('DOMContentLoaded',function(){run();if(document.fonts){document.fonts.ready.then(again);document.fonts.addEventListener('loadingdone',again)}
o=new MutationObserver(soon);o.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','open','class']})});
addEventListener('load',soon);addEventListener('resize',soon);document.addEventListener('toggle',soon,true);
})();`;

// The keyboard rule (keyboard.mjs) travels with it, so every page that has one has both.
export const LINES_SCRIPT = `${HEADINGS}\n${KEYS_SCRIPT}`;

// Games carry it inline after the theme script; the sites load it as /ds/js/lines.js (sync-foundation writes that file).
export const LINES_FILE = `// Written by sync-foundation from packages/foundation/lines.mjs. Edit that file.\n${LINES_SCRIPT}\n`;
