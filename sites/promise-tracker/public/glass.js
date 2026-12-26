// City Hall Explained in glass: the bar is the river crossing the top of the page, and the name and the menu are two pieces of old
// bottle glass that the water has worn smooth. The page ends where the river does, with more of them lying on its bed, one in the
// colour of each place it has passed. The water moves only as the page is scrolled, so nothing is drawn while the page is still.
import { night, sheet, solidChoice, above } from './ds/js/glass.js';

const WATER = `precision highp float;uniform vec2 size;uniform float dpr,flow,dark;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.6+noise(p*2.1+7.)*.28+noise(p*4.3+3.)*.12;}
// The page's own river: flat bands of colour that slide along (river.js), in its deeper blues so that nothing here outshines it.
vec3 water(vec2 p){float run=p.x-flow,warp=fbm(vec2(run*.006,p.y*.018))*2.-1.,n=fbm(vec2(run*.0056,p.y*.052+warp*1.3)),e=.012;
 vec3 c=mix(vec3(.035,.09,.36),vec3(.02,.045,.21),dark);
 c=mix(c,mix(vec3(.05,.13,.50),vec3(.04,.085,.36),dark),smoothstep(.36-e,.36+e,n));
 c=mix(c,mix(vec3(.09,.21,.72),vec3(.07,.15,.55),dark),smoothstep(.49-e,.49+e,n));
 c=mix(c,mix(vec3(.16,.34,.92),vec3(.12,.26,.78),dark),smoothstep(.63-e,.63+e,n));
 return mix(c,mix(vec3(.62,.80,1.),vec3(.36,.56,.96),dark),smoothstep(.75-e,.75+e,n));}
// Glass from a riverbed: the edge is thick and clouded, the face is soft, and what is under it is seen blurred and drawn in.
vec3 worn(vec2 p,vec2 n,float d,float deep,vec3 tint,float hold){
 float t=clamp(1.-d/deep,0.,1.);vec2 far=p-n*t*t*24.;vec3 c=vec3(0.);
 for(int i=0;i<10;i++){float a=float(i)*2.4;c+=water(far+vec2(cos(a),sin(a))*deep*.13*sqrt(float(i)+.5));}c*=.1;
 c=mix(c*(.5+tint*1.2)+tint*.10,tint,hold);
 float lit=dot(n,vec2(-.55,-.83));
 c+=mix(tint,vec3(.85,1.,.95),.55)*pow(t,2.4)*(.16+.34*max(lit,0.));
 c*=1.-.34*pow(t,1.6)*max(-lit,0.);
 // Light that has gone through gathers on the far side.
 c+=tint*exp(-pow((d-deep*.62)/(deep*.34),2.))*max(-lit,0.)*.55;
 return c+(hash(floor(p*2.))-.5)*.022;}
`;
const HEAD = `${WATER}uniform vec4 piece[2];uniform float bar,solid;uniform vec3 plain,glass;
vec3 box(vec2 p,vec4 r){vec2 h=r.zw*.5,q=p-r.xy-h,s=vec2(q.x<0.?-1.:1.,q.y<0.?-1.:1.);float R=min(h.x,h.y)-1.;vec2 k=abs(q)-h+R;float w=(noise(p*.045+r.xy)-.5)*3.4;
 if(k.x>0.&&k.y>0.){float l=length(k);return vec3(s*k/max(l,.01),l-R+w);}return k.x>k.y?vec3(s.x,0.,k.x-R+w):vec3(0.,s.y*clamp(k.y/R+1.,0.,1.),k.y-R+w);}
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;
 // The bank: a thin line of white water, then the land.
 float bank=bar+3.+(noise(vec2((p.x-flow*.25)*.022,2.))-.5)*7.+(noise(vec2((p.x-flow*.25)*.08,5.))-.5)*2.5;bank=mix(bank,bar,solid);
 float on=clamp((bank-p.y)*dpr+.5,0.,1.);if(on<=0.){float s=clamp(1.-(p.y-bank)/5.,0.,1.);gl_FragColor=vec4(0.,0.,0.,.16*s*s*(1.-solid));return;}
 vec3 c=water(p);float foam=1.6+2.2*noise(vec2((p.x-flow)*.03,9.));c=mix(c,mix(vec3(.93,.97,1.),vec3(.45,.63,.98),dark),smoothstep(bank-foam-.6,bank-foam,p.y));c=mix(c,plain,solid);
 for(int i=0;i<2;i++){vec3 b=box(p,piece[i]);float d=-b.z;if(solid<.5)c*=1.-.42*exp(-pow(max(0.,box(p-vec2(2.,4.),piece[i]).z)/5.,2.))*step(d,0.);
  if(d>-1.)c=mix(c,mix(worn(p,b.xy,max(d,0.),15.,glass,.74),plain,solid),clamp(d*dpr+.5,0.,1.));}
 gl_FragColor=vec4(c*on,on);}`;
// Each piece on the bed: its middle and size in stone, its turn and its colour in shade.
const FOOT = `${WATER}uniform vec4 stone[9];uniform vec4 shade[9];
void main(){vec2 p=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;
 float bank=15.+(noise(vec2((p.x-flow*.25)*.016,2.))-.5)*20.+(noise(vec2((p.x-flow*.25)*.06,5.))-.5)*5.,on=clamp((p.y-bank)*dpr+.5,0.,1.);if(on<=0.){gl_FragColor=vec4(0.);return;}
 vec3 c=water(p);float foam=2.+4.*noise(vec2((p.x-flow)*.02,9.));c=mix(c,mix(vec3(.95,.98,1.),vec3(.45,.63,.98),dark),1.-smoothstep(bank+foam,bank+foam+.8,p.y));
 // The water deepens towards the words under it.
 float down=smoothstep(size.y*.62,size.y,p.y);
 for(int i=0;i<9;i++){vec4 s=stone[i];if(s.z<=0.)continue;float a=shade[i].w,ca=cos(a),sa=sin(a);
  vec2 o=p-s.xy;if(dot(o,o)>s.z*s.z*3.2)continue;
  vec2 f=o-vec2(.16,.24)*s.w,g=vec2(f.x*ca+f.y*sa,-f.x*sa+f.y*ca)/s.zw;float l=length(g);
  // Its shade on the bed, and in the shade the light it lets through.
  c*=1.-.46*smoothstep(1.12,.80,l);c+=shade[i].rgb*exp(-pow(length(g-vec2(.24,.34))*1.9,2.))*.42*step(l,1.15);
  vec2 q=vec2(o.x*ca+o.y*sa,-o.x*sa+o.y*ca),e=q/s.zw;float th=atan(e.y,e.x),r=pow(pow(abs(e.x),2.35)+pow(abs(e.y),2.35),1./2.35)*(1.+.055*sin(th*3.+a*5.)+.03*sin(th*2.+a*9.));
  float d=(1.-r)*s.w;if(d<-1.)continue;vec2 m=normalize(e/s.zw+1e-5);m=vec2(m.x*ca-m.y*sa,m.x*sa+m.y*ca);
  vec3 k=worn(p,m,max(d,0.),s.w*.62,shade[i].rgb*mix(.96,.80,dark),.26);
  float hi=exp(-pow(length((e-vec2(-.30,-.42)*mat2(ca,-sa,sa,ca))*vec2(1.5,2.6)),2.)*2.2);k+=vec3(1.,1.,.98)*hi*mix(.26,.17,dark);
  c=mix(c,k,clamp(d*dpr+.5,0.,1.));}
 vec3 deep=mix(vec3(.043,.102,.322),vec3(.024,.043,.149),dark);c=mix(c,deep,down);
 gl_FragColor=vec4(c*on,on);}`;

const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
const asked = ['(prefers-reduced-transparency: reduce)', '(prefers-contrast: more)'].map((q) => matchMedia(q));
const flat = () => root.classList.contains('solid-bars') || asked.some((q) => q.matches);
const css = (name) => { const h = getComputedStyle(root).getPropertyValue(name).trim(); return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255); };
const flow = () => (still.matches ? 0 : scrollY * 0.3);

/** A shader on a canvas that is drawn when the page has scrolled or changed, and only while it can be seen. */
function surface(canvas, frag, names, height, set) {
  const s = sheet(canvas, frag, ['size', 'dpr', 'flow', 'dark', ...names]); if (!s) return null;
  const { gl, U } = s; let raf = 0, seen = true, twice = false;
  // Safari can keep the picture before last on screen, so the last one is drawn twice.
  const draw = () => { raf = 0; if (!canvas.width || !seen) return; gl.uniform1f(U.flow, flow()); s.draw(); if (!twice) { twice = true; raf = requestAnimationFrame(draw); } };
  const ask = () => { twice = false; raf ||= requestAnimationFrame(draw); };
  const fit = () => {
    const w = canvas.parentElement.clientWidth, h = height(), dpr = Math.min(2, devicePixelRatio || 1); if (!w || !h) return;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.uniform2f(U.size, w, h); gl.uniform1f(U.dpr, dpr); gl.uniform1f(U.dark, night() ? 1 : 0); set(gl, U, w, h); ask();
  };
  new ResizeObserver(fit).observe(canvas.parentElement);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) ask(); }, { rootMargin: '200px' }).observe(canvas);
  new MutationObserver(fit).observe(root, { attributes: true, attributeFilter: ['class', 'data-theme'] });
  for (const q of [...asked, matchMedia('(prefers-color-scheme: dark)')]) q.addEventListener('change', fit);
  document.fonts?.ready.then(fit);
  if (!still.matches) addEventListener('scroll', () => { if (seen) ask(); }, { passive: true });
  fit(); return s;
}
const layer = (name) => { const c = document.createElement('canvas'); c.className = name; c.setAttribute('aria-hidden', 'true'); return c; };

const head = document.querySelector('.nk-top'), foot = document.querySelector('.nk-foot');
{
  const canvas = layer('nk-glass'), pieces = [head.querySelector('.nk-top__brand'), head.querySelector('.nk-nav-btn')]; head.prepend(canvas);
  const drawn = surface(canvas, HEAD, ['piece', 'bar', 'solid', 'plain', 'glass'], () => 84, (gl, U) => {
    const top = head.getBoundingClientRect();
    gl.uniform4fv(U.piece, pieces.flatMap((e) => { const r = e.getBoundingClientRect(); return [r.left - top.left, r.top - top.top, r.width, r.height]; }));
    gl.uniform1f(U.bar, top.height); gl.uniform1f(U.solid, flat() ? 1 : 0); gl.uniform3f(U.plain, ...css('--band')); gl.uniform3f(U.glass, ...css('--glass-tint'));
  });
  if (drawn) { head.classList.add('has-glass'); solidChoice(head.querySelector('.nk-nav')); } else canvas.remove();
}
{
  // Across and down as shares of the picture, how big, how round, its turn, and the place whose colour it has.
  const BED = [[0.10, 0.44, 1, 0.70, -0.4, 'washington'], [0.27, 0.62, 0.72, 0.8, 0.5, 'city'], [0.40, 0.36, 0.84, 0.66, 0.2, 'albany'], [0.55, 0.60, 1.06, 0.72, -0.25, 'gate'],
    [0.71, 0.38, 0.78, 0.78, 0.7, 'voters'], [0.86, 0.58, 0.94, 0.68, -0.5, 'authority'], [0.19, 0.27, 0.40, 0.8, 1.0, 'gate'], [0.635, 0.28, 0.42, 0.75, -0.9, 'city'], [0.955, 0.30, 0.44, 0.8, 0.3, 'washington']];
  const COLOUR = { washington: [0.72, 0.84, 1], albany: [0.10, 0.62, 0.36], authority: [0.66, 0.78, 0.12], city: [1, 0.68, 0.06], voters: [0.98, 0.42, 0.60], gate: [0.86, 0.12, 0.09] };
  const canvas = layer('nk-foot__art'); foot.prepend(canvas);
  const drawn = surface(canvas, FOOT, ['stone', 'shade'], () => canvas.clientHeight, (gl, U, w, h) => {
    const big = Math.min(h * 0.27, w * 0.122); above(canvas, foot);
    gl.uniform4fv(U.stone, BED.flatMap(([x, y, z, round]) => [x * w, y * h, big * z, big * z * round])); gl.uniform4fv(U.shade, BED.flatMap(([, , , , turn, place]) => [...COLOUR[place], turn]));
  });
  if (!drawn) canvas.remove();
}
