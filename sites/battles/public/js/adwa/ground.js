// Adwa's ground as the cloth it is painted on: ochre valley floors cut into small fields, mountains built up in
// patterned bands as the church painters banded a mountain, the stream, and the painted border. The hour is laid
// over it last: moonlight with the glow of the camp fires round the town, a rose dawn from the east, a red evening.
import { FIELD, heightAt, streamDistance } from './land.js';

export const FRAME = 12;

export const LAND_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in float stream;
uniform mat4 vp; out vec3 vW; out vec3 vN; out float vS;
void main(){ vW=p; vN=n; vS=stream; gl_Position=vp*vec4(p,1.); }`;
export const LAND_FS = `#version 300 es
precision highp float;
in vec3 vW; in vec3 vN; in float vS;
uniform float night; uniform float dawn; uniform float dusk; uniform float flicker; uniform vec2 field; uniform vec2 camp;
out vec4 o;
float hash(vec2 q){ return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 q){ vec2 i=floor(q), f=fract(q); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
const vec3 INK=vec3(.106,.082,.071), WHITE=vec3(.957,.925,.847), RED=vec3(.722,.161,.122), YELLOW=vec3(.91,.71,.19),
  GREEN=vec3(.184,.478,.271), BLUE=vec3(.153,.314,.561), EARTH=vec3(.62,.3,.17), OLIVE=vec3(.5,.56,.26), PLUM=vec3(.42,.25,.36);
void main(){
  vec2 q=vW.xz; float h=vW.y;
  // The valley floor: ochre laid on in long strokes.
  vec3 c=vec3(.86,.66,.33)*(0.92+0.12*noise(q*vec2(.35,1.4))+0.05*noise(q*3.1));
  // Small fields on the flat: teff coming green, stubble, and red ploughland, each hatched its own way.
  vec2 g=q/vec2(8.5,6.5)+vec2(noise(q*.11)*1.4, noise(q*.13+7.)*1.4), cell=floor(g), in_=fract(g);
  float pick=hash(cell), border=min(min(in_.x,1.-in_.x)*8.5, min(in_.y,1.-in_.y)*6.5);
  if(pick<.5 && h<.9 && vS>3.2){
    vec3 crop=pick<.2?vec3(.56,.62,.27):pick<.36?vec3(.9,.74,.36):vec3(.68,.38,.2);
    float turn=hash(cell+3.)*3.14, rows=sin((q.x*cos(turn)+q.y*sin(turn))*3.4);
    crop*=0.94+0.1*step(0.,rows);
    float inside=smoothstep(.25,.6,border)*(1.-smoothstep(.5,.9,h));
    c=mix(c,crop,inside*.9);
    c=mix(c,INK*1.6,(1.-smoothstep(.0,.22,abs(border-.42)))*.5*(1.-smoothstep(.5,.9,h)));
  }
  // Mountains: bands of earth colours with a black line between, each band marked with dots or chevrons.
  float w=fwidth(h)+1e-4, k=(h-1.1+noise(q*.4)*.7)/1.9, f=fract(k), band=floor(k);
  if(k>0.){
    float m=mod(band,4.);
    vec3 a=m<.5?OLIVE:m<1.5?EARTH:m<2.5?vec3(.8,.6,.24):PLUM;
    a*=0.93+0.1*noise(q*vec2(1.6,.5))+(dot(normalize(vN),normalize(vec3(-.5,.7,.5)))>.6?.06:-.05);
    // The marks follow the slope round the hill, so each band reads as a terrace.
    float ang=atan(vN.z,vN.x)*9., dots=length(vec2(fract(ang)-.5,(f-.5)*1.3));
    float zig=abs(abs(fract(ang*.5)-.5)*1.6-f);
    vec3 mark=m<1.5?WHITE:INK;
    if(mod(band,2.)<.5) a=mix(mark,a,smoothstep(.13,.2,dots)); else a=mix(a,mark*.9,(1.-smoothstep(.05,.12,zig))*.8);
    float edge=min(f,1.-f)*1.9;
    c=mix(INK,a,smoothstep(.5,1.5,edge/w));
  }
  // The stream, with reeds of green beside it.
  float wave=sin(q.y*1.6+sin(q.x*2.)*1.2);
  vec3 water=mix(BLUE,WHITE,smoothstep(.86,.97,wave)*.8);
  c=mix(c,GREEN*1.2,(1.-smoothstep(1.6,3.,vS))*.55);
  c=mix(c,INK,1.-smoothstep(1.25,1.45,vS)); c=mix(c,water,1.-smoothstep(.95,1.05,vS));
  // Cloth weave.
  c*=0.965+0.035*sin(q.x*9.)*sin(q.y*9.);
  // The hour. Moonlight is blue; the camps round the town burn through it. Dawn comes rose from the east.
  vec2 d=(q-camp)/vec2(17.,36.);
  float lum=dot(c,vec3(.35,.5,.15));
  vec3 lit=mix(vec3(.02,.035,.13),vec3(.27,.4,.78),smoothstep(.08,.85,lum));
  lit+=c*vec3(1.4,.7,.22)*exp(-dot(d,d))*(.7+.1*flicker);
  c=mix(c,lit,night);
  float east=smoothstep(-70.,75.,q.x);
  c=mix(c,c*vec3(1.08,.86,.82)+vec3(.07,.02,.03)*east,dawn*(.25+.35*east));
  c=mix(c,c*vec3(1.02,.74,.56),dusk*.7);
  // The painted frame: red, yellow with black lozenges, green.
  float e=max(abs(q.x)-field.x, abs(q.y)-field.y);
  if(e>0.){
    float s=abs(q.x)-field.x>abs(q.y)-field.y?q.y:q.x;
    vec3 b=e<2.8?RED:e<6.?YELLOW:e<8.8?GREEN:WHITE;
    float loz=abs(fract(s/3.2)-.5)*2.+abs(e-4.4)/1.25;
    if(e>2.8&&e<6.&&loz<.62) b=INK;
    float l=min(min(abs(e-.0),abs(e-2.8)),min(abs(e-6.),abs(e-8.8)));
    b=mix(INK,b,smoothstep(.16,.3,l));
    c=b*(0.95+0.07*noise(q*2.))*mix(1.,.5,night)*mix(1.,.86,dusk);
  }
  o=vec4(c,1.);
}`;

// The land as a mesh: a grid lifted by heightAt, out to the edge of the painted frame.
export function landMesh() {
  const step = 1.25, x0 = -(FIELD.x + FRAME), z0 = -(FIELD.z + FRAME);
  const nx = Math.round((2 * -x0) / step), nz = Math.round((2 * -z0) / step);
  const v = new Float32Array((nx + 1) * (nz + 1) * 7);
  for (let j = 0, o = 0; j <= nz; j++) for (let i = 0; i <= nx; i++, o += 7) {
    const x = x0 + i * step, z = z0 + j * step;
    const inside = Math.abs(x) <= FIELD.x && Math.abs(z) <= FIELD.z;
    const y = inside ? heightAt(x, z) : 0;
    const dx = heightAt(x + 0.5, z) - heightAt(x - 0.5, z), dz = heightAt(x, z + 0.5) - heightAt(x, z - 0.5);
    const l = Math.hypot(dx, 1, dz);
    v.set([x, y, z, -dx / l, 1 / l, -dz / l, inside ? streamDistance(x, z) : 9], o);
  }
  const idx = new Uint32Array(nx * nz * 6);
  for (let j = 0, o = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    idx.set([a, c, b, b, c, d], o); o += 6;
  }
  return { v, idx };
}

// How dark, how rosy and how red the light is at a moment of the battle: night until about five, dawn over the
// first fight, evening after the centre has broken.
const ease = (u) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };
export function hour(t) {
  return { night: 1 - ease((t - 4.5) / 8), dawn: Math.sin(Math.PI * Math.min(1, Math.max(0, (t - 5.5) / 10))), dusk: ease((t - 86) / 22) };
}
