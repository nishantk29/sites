// Written by sync-foundation from packages/foundation/lines.mjs. Edit that file.
(function(){var S='h1,h2,h3,h4,h5,h6',done=[],seen=0,t;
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
})();
(function(){var v=window.visualViewport;if(!v||!v.addEventListener)return;
var T='input:not([type]),input[type=text],input[type=search],input[type=email],input[type=url],input[type=tel],input[type=number],input[type=password],textarea';
var box,lifted,held,t;
function keys(){return Math.max(0,Math.round(innerHeight-v.height))}
function sheet(e){for(;e&&e!==document.body;e=e.parentElement){var s=getComputedStyle(e);if(s.position==='fixed'||e.matches('dialog[open],[popover]'))return e}return null}
function rest(){if(lifted){lifted.style.marginBottom=lifted.style.maxHeight=lifted.style.overflowY='';lifted=null}if(held){document.body.style.paddingBottom=document.body.style.minHeight=document.body.style.transition='';held=false}}
function place(){var e=box,k=keys(),s,r,h,top;if(!e||!e.isConnected||k<120){rest();return}
s=sheet(e);r=e.getBoundingClientRect();
if(s){var b=s.getBoundingClientRect();if(b.bottom>v.height+1&&b.height<innerHeight-1){lifted=s;s.style.marginBottom=k+'px';s.style.maxHeight=v.height+'px';s.style.overflowY='auto'}
if(e.getBoundingClientRect().bottom>v.height)e.scrollIntoView({block:'center'});return}
var send=e.form&&e.form.querySelector('button[type=submit],button:not([type])');
if(r.bottom-v.offsetTop<=v.height*0.45&&!(send&&send.getBoundingClientRect().bottom-v.offsetTop>v.height))return;
h=document.querySelector('.nk-top,.f-header');top=(h&&getComputedStyle(h).position!=='static'?h.getBoundingClientRect().height:0)+12;
held=true;document.body.style.transition='none';document.body.style.paddingBottom=k+'px';
// (transition off: a reduced-motion rule makes the new height arrive a frame late, and there is nowhere to scroll yet)
var by=r.top-v.offsetTop-top,over=send?send.getBoundingClientRect().bottom-v.offsetTop-by+8-v.height:0;
by+=Math.max(0,Math.min(over,12));document.body.style.minHeight=(scrollY+by+innerHeight)+'px';scrollBy({top:by,behavior:'instant'});document.body.style.minHeight=(scrollY+innerHeight)+'px'}
function soon(){clearTimeout(t);t=setTimeout(place,250)}
document.addEventListener('focusin',function(e){if(e.target.matches&&e.target.matches(T)){box=e.target;soon()}});
document.addEventListener('focusout',function(e){if(e.target===box){box=null;clearTimeout(t);t=setTimeout(place,250)}});
// A box focused before this script ran (autofocus) sends no focus event when the keyboard opens.
v.addEventListener('resize',function(){var a=document.activeElement;if(!box&&a&&a.matches&&a.matches(T))box=a;soon()});
})();
