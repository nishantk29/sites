// Lines fill the width and break only when the next word will not fit (owner, 2026-12-28: "The text breaks lines weirdly";
// Safari's text-wrap balance and pretty both even lines out, so sentences stopped halfway). What is left is a last word on
// its own, so that one, and only that one, is kept with the word before it.
export const LINES_SCRIPT = String.raw`(function(){var S='p,li,dd,dt,figcaption,summary,blockquote,legend,caption,h1,h2,h3,h4',done=[],seen=0,t;
function top(n,i){var r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);var c=r.getClientRects()[0];return c&&c.top+c.height/2}
function join(el){var w=document.createTreeWalker(el,4),a=[],n,i,j,after,low,high;while(n=w.nextNode())a.push(n);
for(j=a.length-1;j>=0;j--){n=a[j];for(i=n.data.length-1;i>=0;i--){if(!/[ \n\t\r]/.test(n.data[i])){if(n.data[i]==='\u00a0')return;after=[n,i];continue}if(!after)continue;
var k=i;while(k>=0&&/[ \n\t\r]/.test(n.data[k]))k--;if(k<0)return;
if(/pre|nowrap/.test(getComputedStyle(n.parentNode).whiteSpace))return;
low=top(after[0],after[1]);high=top(n,k);
if(low&&high&&low-high>8){var was=n.data,spill,wide=el.getBoundingClientRect().width;spill=el.scrollWidth;n.data=was.slice(0,k+1)+'\u00a0'+was.slice(i+1);
if(el.getBoundingClientRect().width>wide+1||el.scrollWidth>spill+1)n.data=was;else done.push([n,was])}return}}}
function run(){var w=innerWidth,i;if(w!==seen){seen=w;for(i=done.length;i--;)done[i][0].data=done[i][1];done=[]}
var a=document.querySelectorAll(S+',span,button,td,th');for(i=0;i<a.length;i++)if((a[i].tagName!=='SPAN'||getComputedStyle(a[i]).display==='block')&&!a[i].querySelector(S+',div,ul,ol,table,br')&&!a[i].isContentEditable)join(a[i]);
if(o)o.takeRecords()}
function soon(){clearTimeout(t);t=setTimeout(run,60)}var o;
document.addEventListener('DOMContentLoaded',function(){run();if(document.fonts)document.fonts.ready.then(soon);
o=new MutationObserver(soon);o.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','open','class']})});
addEventListener('load',soon);addEventListener('resize',soon);document.addEventListener('toggle',soon,true);
})();`;

// Games carry it inline after the theme script; the sites load it as /ds/js/lines.js (sync-foundation writes that file).
export const LINES_FILE = `// Written by sync-foundation from packages/foundation/lines.mjs. Edit that file.\n${LINES_SCRIPT}\n`;
