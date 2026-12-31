// A phone's keyboard lies over the page and does not make it smaller, so what is under a text box (search results, the
// button that sends it) can sit behind the keys (owner, 2026-12-31: "the results hides behimd the keyboard"). While a box
// has the keyboard: a box low on the screen is scrolled up to just under the header, with room below so it can get there
// and so the page does not jump when results shorten; a sheet standing on the bottom edge is lifted above the keys.
// scripts/lines-check.mjs tries every page's text boxes with the keyboard's height taken away.
export const KEYS_SCRIPT = String.raw`(function(){var v=window.visualViewport;if(!v||!v.addEventListener)return;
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
})();`;
