// Health Care in glass, the laboratory kind. The name is written on the frosted end of a microscope slide with a stained specimen
// under its cover glass; the menu is a dish seen from above. The page ends at the lab's shelf, X-rayed, with stain in every vessel.
// Scrolling moves the slide under its light and sets the stains rocking; when the page rests they settle and nothing is drawn.
import { night, sheet, solidChoice, above } from './ds/js/glass.js';

const NOISE = `precision highp float;uniform vec2 size;uniform float dpr,dark;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
`;
const HEAD = `${NOISE}uniform vec4 piece[2];uniform float bar,solid,label,move;uniform vec3 film,frost;
// Cells side by side, each with a darker middle, as gentian violet shows them.
vec3 cells(vec2 p){p=(p+vec2(move,move*.35))/11.;p+=(vec2(noise(p*1.3),noise(p*1.3+9.))-.5)*.7;vec2 i=floor(p),f=fract(p);float a=9.,b=9.,who=0.;vec2 at=vec2(0.);
 for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),o=g+.5+(vec2(hash(i+g),hash(i+g+31.))-.5)*.72-f;float d=length(o);if(d<a){b=a;a=d;at=o;who=hash(i+g+7.);}else b=min(b,d);}
 float wall=smoothstep(.02,.16,b-a),core=smoothstep(.30,.20,length(at*vec2(1.,1.15+who*.4)));
 vec3 c=mix(vec3(.45,.36,.86),vec3(.80,.74,.99),wall*(.62+.38*who));return mix(c,vec3(.20,.08,.52),core*(.7+.3*who));}
float sq(vec2 p,vec4 r,float k){vec2 h=r.zw*.5,q=abs(p-r.xy-h)-h+k;return k-length(max(q,0.))-min(max(q.x,q.y),0.);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;if(p.y>bar){gl_FragColor=vec4(0.);return;}
 vec3 c=film;float glow=1.-solid,sun=.5+.5*sin(move*.05);vec3 edge=vec3(.70,.96,.95);
 // The slide: the light box shows through it, and its ground edges hold the light.
 vec4 s=piece[0];float d=sq(p,s,3.);c*=1.-.5*glow*smoothstep(-5.,0.,sq(p-vec2(1.,2.5),s,3.))*step(d,0.);
 if(d>-1.){float x=p.x-s.x;vec3 g=mix(film*1.25+vec3(.10,.13,.20),vec3(.27,.26,.58),solid);
  float band=exp(-pow((x+p.y*.7-s.z*(-.1+sun*1.3))/20.,2.));g+=vec3(.20,.25,.34)*band*glow;
  // The cover glass, a round one, with the specimen under it.
  vec2 m=vec2(s.x+(label+s.z)*.5+1.,s.y+s.w*.5);float e=(s.w*.5-5.)-length(p-m),in_=clamp(e*dpr+.5,0.,1.);
  vec3 k=mix(vec3(.55,.52,.86),cells(p),smoothstep(0.,4.,e));k*=mix(1.,.80,dark);k+=vec3(.18)*band*glow;
  g=mix(g,mix(k,vec3(.55,.47,.90),solid),in_);g+=edge*.55*glow*exp(-pow((e-.6)/.8,2.))*(.35+.65*max(0.,dot(normalize(p-m),vec2(-.6,-.8))));
  // The frosted end takes ink, so the name is dark on it.
  float grain=noise(p*1.7)*.5+noise(p*3.9)*.5,on=clamp((label-x)*dpr+.5,0.,1.);vec3 f=frost*(1.+(grain-.5)*.07*glow+.035*band*glow);
  g=mix(g,f,on);g*=1.-.22*glow*exp(-abs(x-label)*.9)*(1.-on);
  float lit=smoothstep(s.y+s.w*.5,s.y,p.y);g=mix(g,edge*(.62+.38*lit),glow*(exp(-pow((d-.7)/.75,2.))*.9+exp(-pow((d-3.4)/.6,2.))*.28));
  c=mix(c,g,clamp(d*dpr+.5,0.,1.));}
 // The dish: a wall seen from above, thick at the rim, and the smaller foot inside it.
 {vec4 r=piece[1];vec2 m=r.xy+r.zw*.5,o=p-m,n=o/max(length(o),.01);float R=min(r.z,r.w)*.5-.5,l=length(o),e=R-l;
  if(e>-1.){float up=dot(n,vec2(cos(2.2+sun*1.2),-sin(2.2+sun*1.2)));vec3 g=mix(film*1.15+vec3(.05,.07,.13),film*1.2+.05,solid);
   float ring=exp(-pow((e-1.1)/.9,2.))*(.42+.58*pow(abs(up),2.))+exp(-pow((e-4.6)/.8,2.))*(.20+.5*pow(max(-up,0.),2.));g+=edge*ring*mix(1.,.55,solid)*.9;
   g+=vec3(.16,.20,.30)*exp(-pow(length(o-vec2(-.34,-.42)*R)/(R*.32),2.))*glow;c=mix(c,g,clamp(e*dpr+.5,0.,1.));}}
 gl_FragColor=vec4(c,1.);}`;

// Where the vessels stand (tools/glassware.py prints this list): the middle, half the width, the level of the stain, how wide it is
// there, where the inside starts, and the stain. All in centimetres above the shelf.
const SHELF = [[-42.5, 2.02, 9.6, 1.54, 0.3, 'blue'], [-34.2, 4.62, 5.2, 4.14, 0.3, 'green'], [-23.4, 4.6, 4.6, 4.32, 0.13, 'violet'], [-12.4, 4.5, 0.75, 4.27, 0.16, 'amber'], [-12.4, 4.5, 2.3, 4.27, 1.71, 'violet'],
  [-12.4, 4.5, 3.85, 4.27, 3.26, 'blue'], [-1, 5.4, 5, 3.54, 0.28, 'violet'], [7.2, 1.31, 7.6, 0.93, 0.62, 'blue'], [10.2, 1.31, 5.4, 0.93, 0.62, 'green'], [13.2, 1.31, 8.6, 0.93, 0.62, 'amber'], [16.2, 1.31, 4.4, 0.93, 0.62, 'violet'],
  [25.4, 4, 5.9, 2.9, 0.08, 'amber'], [34.2, 3.82, 3.6, 3.34, 0.3, 'blue'], [42.6, 4, 3.8, 2.48, 0.28, 'green']];
// The laboratory's own stains: gentian violet, methylene blue, malachite green and iodine. No red: on this site red is money.
const STAIN = { violet: [0.56, 0.24, 1], blue: [0.10, 0.50, 1], green: [0.05, 0.78, 0.58], amber: [0.98, 0.66, 0.16] };
const N = SHELF.length;
const FOOT = `${NOISE}uniform sampler2D pic;uniform vec4 jar[${N}],stain[${N}];uniform float zoom,sway,sun;uniform vec3 film;
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;
 // q is in centimetres from the middle of the shelf, up. On a very wide screen the shelf starts again.
 vec2 q=vec2(p.x-size.x*.5,size.y-p.y)/zoom+vec2(3.,-3.);
 vec2 l=vec2(q.x*zoom/size.x-sun,(q.y-3.)/17.);q.x=mod(q.x+48.,96.)-48.;vec2 uv=vec2(q.x/96.+.5,(18.6-q.y)/20.);
 bool in_=uv.y>0.&&uv.y<1.;float glass=in_?texture2D(pic,vec2(uv.x,uv.y*.5)).r:0.,room=in_?texture2D(pic,vec2(uv.x,.5+uv.y*.5)).r:0.;room=room*room*10.4;
 // The light box behind the shelf, brightest low down and where the light is.
 float box=exp(-dot(l*vec2(1.5,1.1),l*vec2(1.5,1.1)));
 vec3 c=mix(film,mix(vec3(.30,.34,.86),vec3(.20,.22,.62),dark),box*.78*smoothstep(-1.2,1.,q.y));
 vec3 under=vec3(0.);
 for(int i=0;i<${N};i++){vec4 j=jar[i];float x=q.x-j.x;if(abs(x)>j.y*2.2)continue;
  // The surface is a flat round seen from a little above; it rocks as one.
  float tip=sway*(1.4/(.6+j.w*.3))*(mod(float(i),2.)<.5?1.:.8),y=q.y-j.z-x*tip,tall=j.w*.158,oval=1.-pow(x/j.w,2.)-pow(y/tall,2.);
  if(abs(x)<j.y&&q.y>stain[i].w-.8&&q.y<j.z+1.5&&room>.02){
   // How far inside the surface's edge this is, in pixels, so its line is as fine on a tube as on a flask.
   float rim=oval/max(2.*length(vec2(x/(j.w*j.w),y/(tall*tall))),.001)*zoom,wet=clamp(max(-y*zoom,rim)*dpr+.5,0.,1.);
   vec3 s=stain[i].rgb,k=s*(.52+.48*box)*(.62+.38*exp(-room*.12))+s*s*.35*exp(-pow((x/j.y-.45)/.28,2.)),lid=mix(s,vec3(1.),.38)*(.55+.5*box);
   float top=clamp(rim*dpr+.5,0.,1.);c=mix(c,mix(k,lid,top*.55),wet*max(1.-exp(-room*.7),top*.8));
   c+=mix(s,vec3(1.),.6)*exp(-pow(rim/.8,2.))*.42;}
  // Light that has come through a stain lies on the shelf under it.
  under+=stain[i].rgb*exp(-pow(x/j.y,2.)*1.4)*exp(-pow((q.y+1.5)/1.1,2.));}
 vec3 bone=mix(vec3(.80,.86,1.),vec3(1.),glass);float g=pow(glass,1.25);c=mix(c,bone,g*mix(.92,.80,dark));
 // A bright line runs down the walls on the side the light is.
 c+=vec3(.9,.95,1.)*pow(glass,4.)*box*.35;
 c+=under*.34*step(q.y,-.6)*mix(1.,.8,dark);
 c=mix(film,c,smoothstep(-3.,-1.,q.y));
 gl_FragColor=vec4(c+(hash(floor(p*2.))-.5)*.014,1.);}`;

const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const asked = ['(prefers-reduced-transparency: reduce)', '(prefers-contrast: more)'].map((q) => matchMedia(q));
const flat = () => root.classList.contains('solid-bars') || asked.some((q) => q.matches);
const css = (name) => { const h = getComputedStyle(root).getPropertyValue(name).trim(); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };

/** A shader on a canvas that is drawn when the page has scrolled or changed, and only while it can be seen. `step` returns true while something still moves. */
function surface(canvas, frag, names, height, set, step) {
  const s = sheet(canvas, frag, ['size', 'dpr', 'dark', ...names]); if (!s) return null;
  const { gl, U } = s; let raf = 0, seen = true, twice = false;
  // Safari can keep the picture before last on screen, so the last one is drawn twice.
  const draw = () => { raf = 0; if (!canvas.width || !seen) return; const more = step(gl, U); s.draw(); if (more || !twice) { twice = !more; raf = requestAnimationFrame(draw); } };
  const ask = () => { twice = false; raf ||= requestAnimationFrame(draw); };
  const fit = () => {
    const w = canvas.parentElement.clientWidth, h = height(), dpr = Math.min(2, devicePixelRatio || 1); if (!w || !h) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.uniform2f(U.size, w, h); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.dark, night() ? 1 : 0); gl.uniform3f(U.film, ...css('--film')); set(gl, U, w, h); ask();
  };
  new ResizeObserver(fit).observe(canvas.parentElement);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) ask(); }, { rootMargin: '100px' }).observe(canvas);
  new MutationObserver(fit).observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  for (const q of [...asked, matchMedia('(prefers-color-scheme: dark)')]) q.addEventListener('change', fit);
  document.fonts?.ready.then(fit);
  if (!still.matches) addEventListener('scroll', () => { if (seen) ask(); }, { passive: true });
  fit(); return { ...s, ask };
}
const layer = (name) => { const c = document.createElement('canvas'); c.className = name; c.setAttribute('aria-hidden', 'true'); return c; };

const head = document.querySelector('.nk-top'), foot = document.querySelector('.nk-foot');
{
  const canvas = layer('nk-glass'), brand = head.querySelector('.nk-top__brand'), name = head.querySelector('.nk-top__name'), pieces = [brand, head.querySelector('.nk-nav-btn')]; head.prepend(canvas);
  const drawn = surface(canvas, HEAD, ['piece', 'bar', 'solid', 'label', 'move', 'film', 'frost'], () => 84, (gl, U) => {
    const top = head.getBoundingClientRect(), box = brand.getBoundingClientRect();
    gl.uniform4fv(U.piece, pieces.flatMap((e) => { const r = e.getBoundingClientRect(); return [r.left - top.left, r.top - top.top, r.width, r.height]; }));
    gl.uniform1f(U.bar, top.height); gl.uniform1f(U.solid, flat() ? 1 : 0); gl.uniform1f(U.label, name.getBoundingClientRect().right - box.left + 12); gl.uniform3f(U.frost, ...css('--frost'));
  }, (gl, U) => { gl.uniform1f(U.move, still.matches ? 0 : scrollY * 0.06); return false; });
  if (drawn) { head.classList.add('has-glass'); solidChoice(head.querySelector('.nk-nav')); } else canvas.remove();
}
{
  const canvas = layer('nk-foot__art'); foot.prepend(canvas);
  // The stains are one weight on one spring: scrolling pushes it, and it comes to rest within a second or two.
  let tilt = 0, speed = 0, last = scrollY, at = 0;
  const drawn = surface(canvas, FOOT, ['jar', 'stain', 'zoom', 'sway', 'sun', 'film'], () => canvas.clientHeight, (gl, U, w, h) => {
    above(canvas, foot); gl.uniform1f(U.zoom, h / 21.5);
    gl.uniform4fv(U.jar, SHELF.flatMap((j) => j.slice(0, 4))); gl.uniform4fv(U.stain, SHELF.flatMap((j) => [...STAIN[j[5]], j[4]]));
  }, (gl, U) => {
    const now = performance.now(), dt = Math.min(0.04, (now - at) / 1000); at = now; const push = Math.max(-40, Math.min(40, scrollY - last)); last = scrollY;
    if (!still.matches) { speed += push * 0.05 - (tilt * 90 + speed * 3.2) * dt; tilt = Math.max(-0.16, Math.min(0.16, tilt + speed * dt)); }
    const more = Math.abs(tilt) > 0.0015 || Math.abs(speed) > 0.02; if (!more) tilt = speed = 0;
    const top = canvas.getBoundingClientRect().top / innerHeight;
    gl.uniform1f(U.sway, tilt); gl.uniform1f(U.sun, still.matches ? 0 : (top - 0.6) * 0.5); return more;
  });
  if (drawn) {
    // Fetched only when the end of the page is near.
    const pic = new Image(); pic.onload = () => { drawn.picture(pic); drawn.ask(); };
    new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); pic.src = '/art/glassware.webp'; } }, { rootMargin: '900px' }).observe(canvas);
  } else canvas.remove();
}
