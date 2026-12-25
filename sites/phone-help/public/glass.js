// Phone Help in glass: speech bubbles, blown. The name is said in a clear one and the menu is a small yellow one. The page ends in
// a whole conversation of them, floating in front of a telephone cord drawn with the page's own pen, which they bend. They rise a
// little as the page scrolls, and nothing is drawn while the page is still.
import { night, sheet, solidChoice, above } from './ds/js/glass.js';

const BLOWN = `precision highp float;uniform vec2 size;uniform float dpr,dark;uniform vec3 sky;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// How far outside a speech bubble p is: a round box, with a tail that runs from inside it to a fine tip.
float bubble(vec2 p,vec2 h,float r,vec4 tail,float fat){vec2 q=abs(p)-h+r;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-r;
 vec2 a=tail.zw-tail.xy,b=p-tail.xy;float t=clamp(dot(b,a)/dot(a,a),0.,1.),e=length(b-a*t)-mix(fat,fat*.12,t),k=fat*.55,w=max(k-abs(d-e),0.)/k;return min(d,e)-w*w*k*.25;}
// Light through blown glass: a thick rolled edge that takes more of the colour, a flat clear middle, and lights with clean ends, as
// the brush would leave them: a bright one on the upper left shoulder, a coloured one gathered inside the lower right.
vec3 blown(vec3 seen,vec3 tint,float hold,vec2 n,float d,float deep,float px){float t=1.-d/deep,up=dot(n,vec2(-.62,-.78)),soft=px*1.2/deep;
 vec3 c=mix(seen*mix(vec3(1.),tint,.75),tint*mix(1.,.78,dark),hold);
 float edge=smoothstep(-soft,soft,t);c=mix(c,mix(tint*tint*.92,tint*.50,dark),edge*(.24+.46*max(t,0.)*max(t,0.)));
 c+=mix(tint,vec3(1.),.6)*edge*(1.-smoothstep(0.,.16+soft,t))*(.10+.30*max(-up,0.));
 float a=smoothstep(.62,.72,up)*(1.-smoothstep(.12,.12+soft/.9,abs(t-.62)-.10*smoothstep(.62,1.,up)));
 float b=smoothstep(.60,.80,-up)*(1.-smoothstep(.06,.10+soft,abs(t-.36)-.08*smoothstep(.6,1.,-up)));
 c=mix(c,vec3(1.),a*mix(.94,.62,dark));c=mix(c,mix(tint,vec3(1.),.55),b*mix(.62,.40,dark));
 return mix(c,mix(tint,vec3(1.),.45),smoothstep(1.-soft*1.4,1.,t)*mix(.5,.45,dark));}
`;
const HEAD = `${BLOWN}uniform vec4 piece[2];uniform float bar,solid,way;uniform vec3 pale,warm;
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;float on=p.y<bar?1.:0.;vec3 c=sky*on;float al=on;
 for(int i=0;i<2;i++){vec4 b=piece[i];vec2 h=b.zw*.5,m=b.xy+h;float r=h.y,side=i==0?way:-way;if(p.x<b.x-14.||p.x>b.x+b.z+14.)continue;
  vec4 tail=vec4(-side*(h.x-r*.80),h.y*.42,-side*(h.x-r*.18),h.y+7.5);float fat=i==0?9.:7.;vec2 q=p-m;
  float d=-bubble(q,h-.5,r-.5,tail,fat);float s=bubble(q-vec2(1.5,4.),h-1.,r-1.,tail,fat),shade=(1.-smoothstep(-3.,4.,s))*.20*(1.-solid);c*=1.-shade;al=max(al,shade*(1.-on));
  if(d<-1.)continue;vec2 e=vec2(.7,0.);vec2 n=vec2(bubble(q+e.xy,h-.5,r-.5,tail,fat)-bubble(q-e.xy,h-.5,r-.5,tail,fat),bubble(q+e.yx,h-.5,r-.5,tail,fat)-bubble(q-e.yx,h-.5,r-.5,tail,fat));n/=max(length(n),.001);
  vec3 tint=i==0?pale:warm,g=blown(sky,tint,.9,n,max(d,0.),11.,1./dpr);
  g=mix(g,tint,solid);float cover=clamp(d*dpr+.5,0.,1.);c=mix(c,g,cover);al=mix(al,1.,cover);}
 gl_FragColor=vec4(c,al);}`;
const N = 6;
// where: the middle, and half the width and height. what: the colour, and the way its tail points. say: 1 is a reply being written, 2 is done.
const FOOT = `${BLOWN}uniform sampler2D pic;uniform vec4 where[${N}],what[${N}];uniform float say[${N}],rise;uniform vec3 pen;
float cord(vec2 p,float soft){vec2 u=p/size;float a=texture2D(pic,u).r;if(soft<=0.)return a;vec2 s=soft/size;return a*.28+(texture2D(pic,u+s*vec2(1.,0.)).r+texture2D(pic,u-s*vec2(1.,0.)).r+texture2D(pic,u+s*vec2(0.,1.)).r+texture2D(pic,u-s*vec2(0.,1.)).r)*.18;}
float stick(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;vec3 c=mix(sky,pen,cord(p,0.));
 for(int i=0;i<${N};i++){vec4 w=where[i];vec2 h=w.zw,m=w.xy-vec2(0.,rise*h.y*(.9+.35*mod(float(i),3.)));vec2 q=p-m;if(abs(q.x)>h.x*1.7||abs(q.y)>h.y*2.1)continue;
  float side=what[i].w,r=h.y*.92,fat=h.y*.40;vec4 tail=vec4(-side*(h.x-r*.80),h.y*.40,-side*(h.x-r*.10),h.y*1.36);
  float s=bubble(q-vec2(.10,.26)*h.y,h,r,tail,fat);vec3 t=what[i].rgb;
  // Its shade on the sky keeps some of its colour.
  c*=mix(vec3(1.),mix(t*.62+.10,vec3(.5),dark),(1.-smoothstep(-h.y*.22,h.y*.20,s))*.38);
  float d=-bubble(q,h,r,tail,fat);if(d<-1.)continue;float e=max(.6,h.y*.02);vec2 n=vec2(bubble(q+vec2(e,0.),h,r,tail,fat)-bubble(q-vec2(e,0.),h,r,tail,fat),bubble(q+vec2(0.,e),h,r,tail,fat)-bubble(q-vec2(0.,e),h,r,tail,fat));n/=max(length(n),.001);
  float deep=h.y*.44,k=clamp(1.-max(d,0.)/deep,0.,1.);
  // The edge throws what is behind it the other way round; the middle draws it a little nearer.
  vec2 far=p-n*k*h.y*1.3-q*.26;
  vec3 a=vec3(cord(far-n*k*2.,h.y*.012),cord(far,h.y*.012),cord(far+n*k*2.,h.y*.012));vec3 g=blown(mix(sky,pen,a),t,mix(.50,.44,dark)+.30*step(.6,t.r*t.g*(1.-t.b)),n,max(d,0.),deep,1./dpr);
  float ink=99.;if(say[i]>1.5)ink=min(stick(q,vec2(-.40,.02)*h.y,vec2(-.10,.32)*h.y),stick(q,vec2(-.10,.32)*h.y,vec2(.46,-.32)*h.y))-h.y*.085;else if(say[i]>.5)ink=min(length(q-vec2(-.56,0.)*h.y),min(length(q),length(q-vec2(.56,0.)*h.y)))-h.y*.135;
  g=mix(g,mix(pen,vec3(1.),dark),clamp(-ink*dpr+.5,0.,1.));
  c=mix(c,g,clamp(d*dpr+.5,0.,1.));}
 gl_FragColor=vec4(c+(hash(floor(p*2.))-.5)*.010,1.);}`;

const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const asked = ['(prefers-reduced-transparency: reduce)', '(prefers-contrast: more)'].map((q) => matchMedia(q));
const flat = () => root.classList.contains('solid-bars') || asked.some((q) => q.matches);
const css = (name) => { const h = getComputedStyle(root).getPropertyValue(name).trim(); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };

/** A shader on a canvas that is drawn when the page has scrolled or changed, and only while it can be seen. */
function surface(canvas, frag, names, height, set, step) {
  const s = sheet(canvas, frag, ['size', 'dpr', 'dark', 'sky', ...names]); if (!s) return null;
  const { gl, U } = s; let raf = 0, seen = true, twice = false;
  // Safari can keep the picture before last on screen, so the last one is drawn twice.
  const draw = () => { raf = 0; if (!canvas.width || !seen) return; step?.(gl, U); s.draw(); if (!twice) { twice = true; raf = requestAnimationFrame(draw); } };
  const ask = () => { twice = false; raf ||= requestAnimationFrame(draw); };
  const fit = () => {
    const w = canvas.parentElement.clientWidth, h = height(), dpr = Math.min(2, devicePixelRatio || 1); if (!w || !h) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.uniform2f(U.size, w, h); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.dark, night() ? 1 : 0); gl.uniform3f(U.sky, ...css('--ground')); set(s, w, h, dpr); ask();
  };
  new ResizeObserver(fit).observe(canvas.parentElement);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) ask(); }, { rootMargin: '100px' }).observe(canvas);
  // A change of language can turn the bar round and change its lettering.
  new MutationObserver(fit).observe(root, { attributes: true, attributeFilter: ['class', 'data-theme', 'dir', 'lang'] });
  for (const q of [...asked, matchMedia('(prefers-color-scheme: dark)')]) q.addEventListener('change', fit);
  document.fonts?.ready.then(fit);
  if (step && !still.matches) addEventListener('scroll', () => { if (seen) ask(); }, { passive: true });
  fit(); return s;
}
const layer = (name) => { const c = document.createElement('canvas'); c.className = name; c.setAttribute('aria-hidden', 'true'); return c; };

/** The curled cord of an old telephone, from one side to the other, as the brush would draw it: heavy going down, light coming up. */
function cord(w, h, dpr) {
  const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); const x = c.getContext('2d'); x.scale(dpr, dpr);
  x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineCap = 'round';
  const r = h * 0.085, pitch = h * 0.088, line = (u) => h * (0.60 + 0.13 * Math.sin(u / h * 1.25 + 0.4) + 0.05 * Math.sin(u / h * 2.9));
  const at = (a) => { const u = -r * 2 + a / (2 * Math.PI) * pitch; return [u + r * 0.80 * Math.sin(a), line(u) - r * Math.cos(a)]; };
  let was = at(0);
  for (let a = 0.12; was[0] < w + r * 3; a += 0.12) { const now = at(a), down = Math.max(0, now[1] - was[1]) / Math.hypot(now[0] - was[0], now[1] - was[1]); x.lineWidth = h * (0.009 + 0.011 * down); x.beginPath(); x.moveTo(...was); x.lineTo(...now); x.stroke(); was = now; }
  return c;
}

const head = document.querySelector('.nk-top'), foot = document.querySelector('.nk-foot');
{
  const canvas = layer('nk-glass'), pieces = [head.querySelector('.nk-top__brand'), head.querySelector('.nk-nav-btn')]; head.prepend(canvas);
  const drawn = surface(canvas, HEAD, ['piece', 'bar', 'solid', 'way', 'pale', 'warm'], () => 84, ({ gl, U }) => {
    const top = head.getBoundingClientRect(), box = pieces.map((e) => e.getBoundingClientRect());
    gl.uniform4fv(U.piece, box.flatMap((r) => [r.left - top.left, r.top - top.top, r.width, r.height])); gl.uniform1f(U.way, box[0].left < box[1].left ? 1 : -1);
    gl.uniform1f(U.bar, top.height); gl.uniform1f(U.solid, flat() ? 1 : 0); gl.uniform3f(U.pale, ...css('--glass-pale')); gl.uniform3f(U.warm, ...css('--glass-warm'));
  });
  if (drawn) { head.classList.add('has-glass'); solidChoice(head.querySelector('.nk-nav')); } else canvas.remove();
}
{
  // Across and down as shares of the picture, how tall and how long, the colour, the side it speaks from, and what it says.
  const WIDE = [[0.13, 0.42, 0.160, 1.75, 'white', 1, 1], [0.335, 0.70, 0.125, 1.6, 'yellow', -1, 0], [0.52, 0.52, 0.200, 1.6, 'red', 1, 0], [0.70, 0.30, 0.110, 1.5, 'blue', -1, 0], [0.86, 0.62, 0.165, 1.5, 'green', -1, 2], [0.38, 0.24, 0.075, 1.4, 'white', 1, 0]];
  const PHONE = [[0.27, 0.27, 0.150, 1.7, 'white', 1, 1], [0.78, 0.29, 0.115, 1.5, 'yellow', -1, 0], [0.35, 0.68, 0.175, 1.6, 'red', 1, 0], [0.80, 0.74, 0.130, 1.45, 'green', -1, 2]];
  const COLOUR = { white: [0.93, 0.98, 1], yellow: [1, 0.80, 0.10], red: [0.96, 0.24, 0.16], green: [0.16, 0.74, 0.40], blue: [0.16, 0.46, 0.95] };
  const canvas = layer('nk-foot__art'); foot.prepend(canvas);
  const drawn = surface(canvas, FOOT, ['where', 'what', 'say', 'rise', 'pen'], () => canvas.clientHeight, ({ gl, U, picture }, w, h, dpr) => {
    above(canvas, foot); const big = Math.min(h, w * 0.78), talk = w < 620 ? [...PHONE, ...WIDE.slice(4).map((t) => [-9, ...t.slice(1)])] : WIDE;
    gl.uniform4fv(U.where, talk.flatMap(([x, y, tall, long]) => [x * w, y * h, big * tall * long, big * tall])); gl.uniform4fv(U.what, talk.flatMap(([, , , , c, side]) => [...COLOUR[c], side])); gl.uniform1fv(U.say, talk.map((t) => t[6]));
    gl.uniform3f(U.pen, ...css('--pen')); picture(cord(w, h, dpr));
  }, (gl, U) => { const r = canvas.getBoundingClientRect(); gl.uniform1f(U.rise, still.matches ? 0 : Math.max(-1, Math.min(1, (innerHeight * 0.55 - r.top - r.height * 0.5) / innerHeight)) * 1.1); });
  if (!drawn) canvas.remove();
}
