// Manuals in glass: the name and the menu lie under two reading glasses in black frames, and the page ends in drawings with a
// magnifier that moves over them as they come up. The drawings are the site's own ink, so what is under the glass is really there.
import { mountGlass, night, sheet } from '../ds/js/glass.js';

const INK = { light: '#111314', dark: '#fbf6e2' }, BAND = { light: '#ffd21e', dark: '#372b00' }, mode = () => (night() ? 'dark' : 'light');
const paths = new Map();
/** A finished drawing's one path, read from its file. */
const drawing = (url) => { if (!paths.has(url)) paths.set(url, fetch(url).then((r) => r.text()).then((t) => new Path2D(t.match(/ d="([^"]+)"/)[1]))); return paths.get(url); };

// The picture on the front page, copied for the glass: finished, or as it is being inked.
const art = document.querySelector('.hero svg[data-ink]'), copy = document.createElement('canvas');
async function trace() {
  const box = art.getBoundingClientRect(); if (box.bottom < -60 || !box.width) return;
  const moving = art.querySelector('path')?.getAttribute('d'), path = moving ? new Path2D(moving) : await drawing(art.querySelector('use').getAttribute('href').split('#')[0]);
  const { x: vx, y: vy, width: vw, height: vh } = art.viewBox.baseVal, z = Math.min(box.width / vw, box.height / vh), k = 2;
  copy.width = Math.round(box.width * k); copy.height = Math.round(box.height * k); const x = copy.getContext('2d');
  x.setTransform(z * k, 0, 0, z * k, (box.width - vw * z) * k / 2 - vx * z * k, (box.height - vh * z) * k / 2 - vy * z * k); x.fillStyle = INK[mode()]; x.fill(path);
  copy.dispatchEvent(new Event('drawn'));
}
const words = () => document.querySelector('.hero__words').getBoundingClientRect();
mountGlass({ round: [14, 24], lens: 1.5, frame: 3, metal: () => (night() ? [0.93, 0.89, 0.76] : [0.07, 0.075, 0.08]),
  tint: () => (night() ? [0.12, 0.094, 0, 0.66] : [1, 0.955, 0.78, 0.66]),
  sources: () => (art ? [[art, copy]] : []),
  // The open picture lasts until the first words come up to the glass.
  under: () => (art ? [[0, words().top + scrollY - 40]] : []) });
if (art) {
  // The copy is on the page, unseen, so the glass hears when it has been redrawn.
  copy.hidden = true; art.after(copy);
  // Past the yellow, the bar's ground is the page's own.
  new IntersectionObserver(([e]) => document.body.classList.toggle('past-hero', !e.isIntersecting), { rootMargin: '-70px 0px 0px' }).observe(document.querySelector('.hero'));
  new MutationObserver(trace).observe(art, { childList: true, subtree: true, attributes: true, attributeFilter: ['d'] });
  new ResizeObserver(trace).observe(art); trace();
}

const FS = `precision highp float;uniform sampler2D pic;uniform vec2 size,at;uniform float dpr,big,dark;uniform vec3 ink,band;
float inked(vec2 p){return texture2D(pic,clamp(p/size,.001,.999)).a;}
float rod(vec2 p,vec2 a,vec2 b,float r){vec2 q=p-a,s=b-a;return length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.))-r;}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr,o=p-at;float l=length(o),r=l/big;
 vec2 L=normalize(vec2(-.55,-.83)),way=normalize(vec2(.66,.75)),far=at+way*big*2.15,near=at+way*big*1.05;
 // The drawing, and on it the glass's shadow with the light it gathers.
 vec3 c=mix(band,ink,inked(p));vec2 sh=o-vec2(.13,.20)*big;float s=length(sh)/big,ring=exp(-pow((s-1.03)*13.,2.));
 float fall=max(ring*.34,.30*smoothstep(big*.12,-big*.03,rod(p-vec2(.13,.20)*big,near,far,big*.085)));c*=1.-fall*mix(1.,1.5,dark);
 c+=band*mix(.22,.5,dark)*exp(-pow(length(sh-vec2(.22,.30)*big)/big*2.6,2.))*step(1.,r);
 // The handle, turned and lacquered, and the collar that holds it.
 vec2 q=p-near;float u=dot(q,way),v=dot(q,vec2(-way.y,way.x)),len=big*1.12,w=big*mix(.062,.092,smoothstep(0.,len,u));float hd=rod(p,near+way*big*.06,far,w);
 float hon=clamp(.5-hd*dpr,0.,1.),t=clamp(v/w,-1.,1.);vec3 lac=mix(vec3(.075,.07,.065),vec3(.30,.235,.10),dark);
 vec3 h=lac*(1.15-.5*t*t)+vec3(.85,.82,.74)*exp(-pow((t-.42)*5.,2.))*.62;
 if(u<big*.22)h=mix(vec3(.50,.36,.10),vec3(1.,.86,.46),exp(-pow((t-.35)*2.4,2.)))*(1.-.45*smoothstep(.75,1.,abs(t)))*(1.-.5*exp(-pow((u-big*.21)*.9,2.)));
 c=mix(c,h,hon);
 // The lens: the drawing 1.9 times bigger, drawn in at the edge where the glass thins, with its colours just parting there.
 if(r<1.){float e=pow(r,5.),z=mix(1./1.9,1.02,e*.9);vec3 k=vec3(inked(at+o*(z-.012*e)),inked(at+o*z),inked(at+o*(z+.014*e)));
  vec3 g=mix(min(band*1.03+vec3(.02,.03,.10),1.),ink,k);float lift=dot(o/big,-L);g*=1.+.07*lift-.30*pow(r,9.);
  g+=vec3(1.,.99,.94)*(smoothstep(.055,.0,abs(length(o/big-L*-.10)-.80))*smoothstep(.55,.95,dot(o/max(l,.01),L))*.50+smoothstep(.03,0.,abs(length(o/big+L*-.06)-.85))*smoothstep(.75,1.,-dot(o/max(l,.01),L))*.30);
  c=g;}
 // Its ring: black enamel with a brass lip on the inside.
 float d=l-big,th=big*.075;float on=clamp((th-d)*dpr+.5,0.,1.)*clamp((d+th*.35)*dpr+.5,0.,1.);
 if(on>0.){float m=(d+th*.35)/(th*1.35),lit=dot(o/l,L);vec3 e=lac*1.1+vec3(.95,.92,.85)*exp(-pow((m-.62)*5.,2.))*(.12+.75*pow(max(lit,0.),2.)+.3*pow(max(-lit,0.),4.));
  if(m<.24)e=mix(vec3(.55,.39,.10),vec3(1.,.88,.5),.5-.5*lit);c=mix(c,e,on);}
 gl_FragColor=vec4(c,1.);}`;

// Drawings laid side by side, each by the box its ink fills: one on a phone, more as there is room. The glass comes to rest over
// the part of the row given last. They are fetched only when the end of the page is near.
const TURNTABLE = ['turntable', 126, 62, 351, 400], CAMERA = ['camera', -96, 134, 768, 263], SEWING = ['sewing-machine', 113, 43, 430, 388], GAP = 90;
const row = (w) => (w < 620 ? [[TURNTABLE], 0.5] : w < 1000 ? [[TURNTABLE, SEWING], 0.7] : [[TURNTABLE, CAMERA, SEWING], 0.4]);
async function table(w, h) {
  const [list] = row(w), c = document.createElement('canvas'), k = Math.min(3, 3800 / w); c.width = w * k; c.height = h * k; const x = c.getContext('2d');
  const paths = await Promise.all(list.map(([s]) => drawing(`/art/how-${s}.svg`))), long = list.reduce((n, b) => n + b[3] + GAP, -GAP), z = Math.min(w * 0.9 / long, h * 0.84 / 400); let left = (w - long * z) / 2;
  list.forEach(([, bx, by, bw, bh], i) => { x.setTransform(z * k, 0, 0, z * k, (left - bx * z) * k, (h * 0.53 - (by + bh / 2) * z) * k); x.fill(paths[i]); left += (bw + GAP) * z; });
  return c;
}

const canvas = document.createElement('canvas'); canvas.className = 'nk-foot__art'; canvas.setAttribute('aria-hidden', 'true'); document.querySelector('.nk-foot').prepend(canvas);
const lens = sheet(canvas, FS, ['size', 'dpr', 'at', 'big', 'dark', 'ink', 'band']), still = matchMedia('(prefers-reduced-motion: reduce)');
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
let W = 0, H = 0, laid = '', inView = false, raf = 0, on = 0;
// The end of the page coming up slides the glass across the drawings.
function draw() {
  raf = 0; if (!W || !inView || laid !== `${W} ${H}`) return; const r = canvas.getBoundingClientRect(), to = still.matches ? 1 : Math.max(0, Math.min(1, (innerHeight - r.top) / (r.height + 130)));
  on += (to - on) * (still.matches ? 1 : 0.16); if (Math.abs(to - on) < 0.002) on = to;
  const { gl, U } = lens, m = mode(), big = Math.min(H * 0.27, W * 0.21);
  gl.uniform1f(U.dark, m === 'dark' ? 1 : 0); gl.uniform3f(U.ink, ...rgb(INK[m])); gl.uniform3f(U.band, ...rgb(BAND[m])); gl.uniform1f(U.big, big);
  gl.uniform2f(U.at, W * (0.12 + (row(W)[1] - 0.12) * on), H * (0.66 - 0.24 * Math.sin(on * 1.9)));
  lens.draw(); if (on !== to) ask();
}
function ask() { raf ||= requestAnimationFrame(draw); }
async function size() {
  const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !inView || laid === `${w} ${h}`) return; W = w; H = h;
  const picture = await table(w, h); if (w !== W || h !== H) return;
  const dpr = Math.min(2, devicePixelRatio || 1), { gl, U } = lens; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  lens.picture(picture); gl.uniform2f(U.size, W, H); gl.uniform1f(U.dpr, dpr); laid = `${W} ${H}`; draw();
}
if (lens) {
  new ResizeObserver(size).observe(canvas); addEventListener('scroll', () => { if (inView) ask(); }, { passive: true });
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) { size(); ask(); } }, { rootMargin: '600px' }).observe(canvas);
  const theme = () => { ask(); if (art) trace(); };
  new MutationObserver(theme).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
}
