// Red Cliffs' art: the river at night, filling the screen. Black water that carries the light of the fire, a moon,
// the dark hills of the Wulin shore, and on it ships, soldiers and tents that sail, march, wheel, scatter and burn.
// The colours are the black, vermilion and gold of the lacquer made in China when the battle was fought. No library.
// One fragment shader paints sky, water and banks; a second draws the solid things; a third draws what has no
// hard edge (flame, smoke, sparks, wakes, mist) back to front.
// `lesson.mode` plays one of the two "what if" versions: the wind turned, or the ships lying apart.
import { rng, place, poseAt, smooth } from '../engine/timeline.js';
import { RIVER } from './battle.js';

// When Huang Gai's ships are lit, when they take on their load, and the wind: from the south-east, up the screen.
const LIT = 60, LOADED = 40, WIND = [-0.22, -0.975];
const LIGHTS = 24;
export const lesson = { mode: null };
const clamp = (v) => Math.min(1, Math.max(0, v));
const ramp = (t, from, over) => smooth(clamp((t - from) / over));

const HEAD = `#version 300 es
precision highp float;
uniform float time; uniform vec4 lights[${LIGHTS}]; uniform vec2 wind;
const vec3 MOON=normalize(vec3(.42,.08,-.9)), FIRE=vec3(1.,.36,.07);
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15; }
`;

const ENV_VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const ENV_FS = HEAD + `
uniform mat4 inv; uniform vec2 res; uniform float blaze; uniform float half_;
out vec4 o;
vec3 sky(vec3 d){
  float h=max(d.y,0.), a=atan(d.x,-d.z);
  vec3 c=mix(vec3(.4,.24,.3), vec3(.1,.13,.27), smoothstep(0.,.4,h));
  c=mix(c, vec3(.04,.055,.13), smoothstep(.4,.95,h));
  float north=.55+.45*cos(a+.15);
  c+=vec3(.55,.13,.03)*blaze*north*exp(-h*11.);
  float m=dot(d,MOON);
  c+=vec3(1.,.84,.55)*(smoothstep(.99955,.99968,m)*(.8+.25*noise(d.xy*260.)) + pow(max(m,0.),900.)*.35 + pow(max(m,0.),40.)*.16 + pow(max(m,0.),6.)*.035);
  if(h>.02){ vec2 g=vec2(a*130., h*210.), cell=floor(g); float s=step(.987,hash(cell))*smoothstep(.2,.0,length(fract(g)-.3-.4*vec2(hash(cell+3.),hash(cell+5.))));
    c+=s*(.35+.8*hash(cell+9.))*(.7+.3*sin(time*2.+hash(cell)*40.))*smoothstep(.02,.12,h)*(1.-blaze*.7); }
  // Two ranges of hills behind the north bank, and one tall cliff to the north-west.
  float far=.022+.075*fbm(vec2(a*2.6,1.)), near=.006+.045*fbm(vec2(a*5.+4.,2.))*(.6+.4*noise(vec2(a*23.,0.)));
  float rock=smoothstep(.34,.0,abs(a+.62)+.05*noise(vec2(a*40.,h*30.)));
  near=max(near, rock*(.11+.035*noise(vec2(a*31.,3.))));
  if(d.y<far) c=mix(c, vec3(.2,.15,.25)+vec3(.2,.05,.015)*blaze*north*exp(-h*30.), .9);
  if(d.y<near){ float ridge=noise(vec2(a*90.+noise(vec2(h*60.,a*9.))*2.,h*14.));
    c=vec3(.08,.06,.105)+vec3(.04,.028,.04)*ridge*smoothstep(near-.02,near,h);
    c+=vec3(.5,.09,.03)*blaze*(.35+.65*ridge)*north*exp(-h*26.)*.55;
    c+=rock*vec3(.34,.055,.025)*(.25+blaze)*ridge*(1.-h*4.); }
  return c;
}
void main(){
  vec2 n=gl_FragCoord.xy/res*2.-1.;
  vec4 a=inv*vec4(n,-1.,1.), b=inv*vec4(n,1.,1.);
  vec3 eye=a.xyz/a.w, d=normalize(b.xyz/b.w-eye);
  if(d.y>-.0015){ o=vec4(sky(d),1.); return; }
  float dist=-eye.y/d.y; vec3 p=eye+d*dist;
  float across=abs(p.z-2.5*sin(p.x/28.))+1.4*(noise(p.xz*.16)-.5)+.5*noise(p.xz*.7);
  vec3 c;
  if(across<half_){
    // Water: three swells and two sizes of ripple, running with the wind and the current.
    vec2 q=p.xz;
    float fade=1./(1.+dist*.006);
    vec2 g=vec2(cos(q.x*.34+time*1.1+q.y*.21)*.018, cos(q.y*.62-time*1.4+q.x*.13)*.032);
    g+=(vec2(noise(q*vec2(.55,1.5)+vec2(time*.5,-time*.9)), noise(q*vec2(.6,1.7)+vec2(9.-time*.4,-time*1.1)))-.5)*vec2(.05,.16)*fade;
    g+=(vec2(noise(q*4.+time*1.7), noise(q*4.3-time*1.9))-.5)*vec2(.025,.06)*fade;
    vec3 N=normalize(vec3(-g.x,1.,-g.y)), r=reflect(d,N); r.y=abs(r.y)+.002;
    float fres=.16+.84*pow(1.-max(dot(-d,N),0.),4.);
    c=vec3(.036,.05,.105)+sky(normalize(r))*min(fres*1.8,1.);
    c+=vec3(1.,.8,.5)*(pow(max(dot(r,MOON),0.),220.)*.9+pow(max(dot(r,MOON),0.),26.)*.1);
    for(int i=0;i<${LIGHTS};i++){ float pw=lights[i].w; if(pw<=0.) continue;
      vec3 l=lights[i].xyz-p; float len=length(l); l/=len;
      float s=max(dot(r,l),0.);
      c+=FIRE*pw*(pow(s,160.)*1.3+pow(s,18.)*.09)/(1.+len*.012);
      c+=vec3(.7,.17,.03)*pw*.22/(1.+len*len*.03); }
    c+=vec3(.09,.05,.05)*smoothstep(half_-1.1,half_,across)*noise(q*2.5+vec2(time,0.));
  } else {
    float grain=fbm(p.xz*.23), reed=noise(p.xz*vec2(3.,1.2));
    c=vec3(.06,.05,.07)+vec3(.04,.03,.03)*grain+vec3(.02,.02,.02)*reed*reed;
    c+=vec3(.05,.035,.04)*smoothstep(half_+1.3,half_,across);
    for(int i=0;i<${LIGHTS};i++){ float pw=lights[i].w; if(pw<=0.) continue;
      vec3 l=lights[i].xyz-p; c+=FIRE*pw*(.02+.07*grain)*4./(1.+dot(l,l)*.022); }
  }
  c=mix(c, sky(normalize(vec3(d.x,.012,d.z))), smoothstep(130.,430.,dist));
  o=vec4(c,1.);
}`;

const MESH_VS = HEAD + `
layout(location=0) in vec3 p; layout(location=1) in vec3 nrm; layout(location=2) in float mat;
layout(location=3) in vec3 at; layout(location=4) in vec3 ysk; layout(location=5) in vec3 fx;
uniform mat4 vp; uniform float mirror;
out vec3 vN; out vec3 vW; out vec3 vL; flat out float vM; flat out float vK; flat out vec3 vF;
void main(){
  float yaw=ysk.x, size=ysk.y, c=cos(yaw), s=sin(yaw), cr=cos(fx.y), sr=sin(fx.y);
  vec3 q=p, n=nrm;
  if(mat==1.){ float belly=sin(3.14159*clamp((q.y-.2)/.72,0.,1.)); q.x+=belly*(.09+.02*sin(time*2.3+at.x+q.y*9.)); }
  q=vec3(q.x, q.y*cr-q.z*sr, q.y*sr+q.z*cr); n=vec3(n.x, n.y*cr-n.z*sr, n.y*sr+n.z*cr);
  // A hull also pitches, bow up as it gathers way (ships keep the angle where tents keep their glow).
  if(ysk.z<3.){ float cp=cos(fx.z), sp=sin(fx.z); q=vec3(q.x*cp-q.y*sp, q.x*sp+q.y*cp, q.z); n=vec3(n.x*cp-n.y*sp, n.x*sp+n.y*cp, n.z); }
  mat3 turn=mat3(c,0.,s, 0.,1.,0., -s,0.,c);
  vec3 w=turn*q*size+at;
  if(mat==3.){ vec3 down=vec3(wind.x,0.,wind.y);
    w=turn*vec3(0.,0.,0.)+at+vec3(0.,p.y*size,0.)+down*p.x*size+vec3(-down.z,0.,down.x)*sin(time*7.-p.x*13.+at.x*3.)*.22*p.x*size; }
  vL=p; vN=turn*n;
  if(mirror<0.){ w.y=-w.y; w.x+=sin(w.y*7.+time*2.6+w.z*2.)*.11; }
  vW=w; vM=mat; vK=ysk.z; vF=fx; gl_Position=vp*vec4(w,1.);
}`;
const MESH_FS = HEAD + `
in vec3 vN; in vec3 vW; in vec3 vL; flat in float vM; flat in float vK; flat in vec3 vF;
uniform vec3 eye; uniform float mirror;
out vec4 o;
void main(){
  vec3 N=normalize(vN), V=normalize(eye-vW); if(dot(N,V)<0.) N=-N;
  int k=int(vK+.5), m=int(vM+.5);
  vec3 trim=vec3(.85,.56,.16), red=vec3(.5,.035,.02);
  vec3 base=vec3(.05,.022,.016);
  float gild=0.;
  if(k<3){
    if(m==0) gild=step(.108,vL.y)*step(vL.y,.135);
    if(m==1){ base=k==0?vec3(.07,.075,.15):k==1?vec3(.46,.2,.045):red;
      float batten=step(.82,fract(vL.y*8.5)); base*=1.-batten*.6; gild=batten*step(.55,fract(vL.y*4.25))*.5; }
    if(m==3){ base=k==0?vec3(.1,.13,.3):red*1.5; gild=step(.13,abs(vL.y-1.04))*.7; }
    if(m==2) base=vec3(.09,.04,.02);
  } else if(k==3){ base=vec3(.06,.045,.05); }
  else { base=m==1?vec3(.3,.18,.12):(k==4?vec3(.065,.08,.17):vec3(.36,.1,.035)); if(m==4) base=vec3(.05,.03,.025); if(m==3){ base=k==4?vec3(.12,.16,.34):red*1.4; } }
  base=mix(base,trim,gild);
  float burn=vF.x;
  base=mix(base,vec3(.012,.008,.008),burn*.85);
  float moon=max(dot(N,MOON),0.), rim=pow(1.-max(dot(N,V),0.),3.);
  vec3 c=base*(vec3(.6,.66,1.)*(1.5+.9*max(N.y,0.))+vec3(1.1,.95,.8)*moon*2.6)+vec3(.2,.23,.38)*(rim*1.25+moon*.16)+trim*gild*.34;
  for(int i=0;i<${LIGHTS};i++){ float pw=lights[i].w; if(pw<=0.) continue;
    vec3 l=lights[i].xyz-vW; float d2=dot(l,l); l*=inversesqrt(d2+.01);
    c+=(base*1.6+.012)*FIRE*pw*max(dot(N,l)*.8+.2,0.)*7./(1.+d2*.02); }
  if(burn>0.){ float f=fbm(vec2(vL.x*9.+vL.z*7., vL.y*7.-time*3.2));
    c+=mix(vec3(1.,.22,.02), vec3(1.,.72,.25), f)*smoothstep(.46,.8,f+vL.y*.25)*burn*(1.-burn*.55)*2.; }
  if(k==3) c+=vec3(.55,.24,.06)*vF.z*(.8+.2*sin(time*5.+vW.x*3.))*step(.02,vL.y)*(1.-vL.y*1.1);
  c=c/(1.+c*.3);
  if(mirror<0.){ float a=.42/(1.+max(-vW.y,0.)*.8); o=vec4(c*a,a); } else o=vec4(c,1.);
}`;

const SOFT_VS = HEAD + `
layout(location=0) in vec4 at; layout(location=1) in vec4 sp;
uniform mat4 vp; uniform vec3 right; uniform vec3 up; uniform float mirror;
out vec2 uv; flat out vec4 v; out vec3 vW;
void main(){
  vec2 q=vec2(float(gl_VertexID&1), float(gl_VertexID>>1))*2.-1.;
  int k=int(sp.z+.5); float size=at.w; vec3 w;
  if(k==4){ float c=cos(sp.x), s=sin(sp.x); w=at.xyz+vec3(c,0.,s)*q.x*size*sp.w+vec3(-s,0.,c)*q.y*size; }
  else if(k==0) w=at.xyz+right*q.x*size*.5+up*(q.y*.5+.5)*size*sp.w;
  else w=at.xyz+right*q.x*size*.5+up*q.y*size*.5*sp.w;
  if(mirror<0.){ w.y=-w.y*1.25; w.x+=sin(w.y*5.+time*3.+w.z*2.)*.22; }
  uv=q; v=sp; vW=w; gl_Position=vp*vec4(w,1.);
}`;
const SOFT_FS = HEAD + `
in vec2 uv; flat in vec4 v; in vec3 vW; uniform float mirror; out vec4 o;
void main(){
  int k=int(v.z+.5); float seed=v.x, power=v.y; vec4 c=vec4(0.);
  if(k==0){ // flame: a tear of light, torn by noise that climbs it
    vec2 q=vec2(uv.x, uv.y*.5+.5);
    float n=fbm(vec2(q.x*3.+seed, q.y*3.2-time*2.6))+.5*noise(vec2(q.x*7.-seed, q.y*8.-time*5.));
    float body=1.-length(vec2(q.x*(1.15+q.y*1.5)+(n-.7)*q.y*1.1, (q.y-.26)*1.3));
    float f=clamp(body*1.6+(n-.75)*.9,0.,1.)*smoothstep(0.,.08,q.y);
    vec3 col=mix(vec3(.55,.03,.0), vec3(1.,.34,.03), smoothstep(.1,.5,f)); col=mix(col, vec3(1.,.86,.45), smoothstep(.62,1.,f));
    c=vec4(col*smoothstep(0.,.4,f)*power, f*power*.25);
  } else if(k==1||k==3){ // smoke, and dust kicked up
    float r=length(uv), n=fbm(uv*2.2+seed+vec2(0.,-time*.14));
    float a=smoothstep(1.,.15,r+(n-.5)*.9)*power;
    vec3 col=k==1?mix(vec3(.035,.022,.035), vec3(.42,.11,.03), smoothstep(.35,-.95,uv.y)*clamp(power*1.4,0.,1.))*(.6+.8*n):vec3(.2,.13,.11)*(.6+.8*n);
    c=vec4(col*a,a);
  } else if(k==2){ // a point of light and its halo
    float r=length(uv); float g=exp(-r*r*22.)+exp(-r*r*4.)*.28;
    c=vec4((seed>.5?vec3(1.,.74,.36):vec3(1.,.42,.1))*g*power*(1.-smoothstep(.7,1.,r)),0.);
  } else if(k==4){ // wake: two arms of broken foam behind a hull
    float x=uv.x*.5+.5, arm=abs(abs(uv.y)-(1.-x)*.85);
    float a=(smoothstep(.22,.0,arm)+.35*smoothstep(.5,.0,abs(uv.y)))*smoothstep(0.,.55,x)*smoothstep(1.,.85,x)*noise(vec2(x*16.-time*5.+seed, uv.y*9.))*power;
    c=vec4(vec3(.42,.36,.46)*a, a*.5);
  } else { // mist lying on the water
    float a=smoothstep(1.,0.,length(uv))*fbm(uv*vec2(3.,1.4)+seed+vec2(time*.05,0.))*power;
    c=vec4(vec3(.1,.07,.11)*a, a*.8);
  }
  if(mirror<0.) c*=.3;
  o=c;
}`;

const SHADE_FS = `#version 300 es
precision highp float; uniform vec2 res; out vec4 o;
void main(){
  // The words have their own panel now, so the night only closes in a little at the edges and at the water's near side.
  vec2 v=gl_FragCoord.xy/res;
  float low=smoothstep(.34,0.,v.y)*.4;
  float corner=smoothstep(.5,1.,length(v-.5)*1.2)*.3;
  o=vec4(vec3((1.-low)*(1.-corner)),1.);
}`;

// --- the shapes, built from a few faces each. A vertex is place, facing and material. ---
function shape(build) {
  const out = [];
  const tri = (a, b, c, m) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const l = Math.hypot(...n) || 1;
    for (const p of [a, b, c]) out.push(...p, n[0] / l, n[1] / l, n[2] / l, m);
  };
  const quad = (a, b, c, d, m) => { tri(a, b, c, m); tri(a, c, d, m); };
  const box = (x, y, z, w, h, d, m) => {
    const [a, b, c, e, f, g] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    quad([a, c, g], [b, c, g], [b, e, g], [a, e, g], m); quad([b, c, f], [a, c, f], [a, e, f], [b, e, f], m);
    quad([b, c, g], [b, c, f], [b, e, f], [b, e, g], m); quad([a, c, f], [a, c, g], [a, e, g], [a, e, f], m);
    quad([a, e, g], [b, e, g], [b, e, f], [a, e, f], m);
  };
  build({ tri, quad, box });
  return new Float32Array(out);
}

// A river ship about one long: hull with raised bow and stern, a house aft, a mast, a battened sail and a banner.
const SHIP = shape(({ tri, quad, box }) => {
  const rim = [[0.56, 0.2, 0], [0.3, 0.13, 0.15], [-0.32, 0.14, 0.15], [-0.5, 0.24, 0.07], [-0.5, 0.24, -0.07], [-0.32, 0.14, -0.15], [0.3, 0.13, -0.15]];
  const keel = rim.map(([x, , z]) => [x * 0.8, 0, z * 0.55]);
  rim.forEach((p, i) => { const j = (i + 1) % rim.length; quad(keel[i], keel[j], rim[j], p, 0); tri([0, 0.12, 0], p, rim[j], 2); });
  box(-0.24, 0.12, 0, 0.24, 0.13, 0.2, 0);
  box(-0.24, 0.25, 0, 0.3, 0.025, 0.24, 2);
  box(0.08, 0.12, 0, 0.022, 0.92, 0.022, 2);
  // The sail stands at a slant to the hull, so it shows from the bank whichever way the ship heads.
  for (let i = 0; i < 6; i++) {
    const y0 = 0.24 + i * 0.11, y1 = y0 + 0.11, w = (y) => 0.27 - Math.max(0, y - 0.7) * 0.32;
    quad([0.1 - w(y0) * 0.62, y0, -w(y0) * 0.78], [0.1 + w(y0) * 0.62, y0, w(y0) * 0.78], [0.1 + w(y1) * 0.62, y1, w(y1) * 0.78], [0.1 - w(y1) * 0.62, y1, -w(y1) * 0.78], 1);
  }
  for (let i = 0; i < 4; i++) quad([i * 0.11, 1.0, 0], [(i + 1) * 0.11, 1.0, 0], [(i + 1) * 0.11, 1.1, 0], [i * 0.11, 1.1, 0], 3);
});
const TENT = shape(({ tri }) => {
  const r = [[0.5, 0, 0], [0.25, 0, 0.45], [-0.25, 0, 0.45], [-0.5, 0, 0], [-0.25, 0, -0.45], [0.25, 0, -0.45]];
  r.forEach((p, i) => tri(p, r[(i + 1) % r.length], [0, 0.72, 0], 0));
});
// A soldier one tall: legs, coat, head, and a spear.
const MAN = shape(({ box, tri }) => {
  box(0, 0, -0.09, 0.14, 0.36, 0.1, 4); box(0, 0, 0.09, 0.14, 0.36, 0.1, 4);
  box(0, 0.34, 0, 0.22, 0.4, 0.34, 0); box(0, 0.76, 0, 0.17, 0.17, 0.17, 1); tri([-0.12, 0.92, 0], [0.12, 0.92, 0], [0, 1.04, 0], 4);
  box(0.1, 0.2, 0.22, 0.035, 1.25, 0.035, 4); tri([0.1, 1.45, 0.17], [0.1, 1.45, 0.27], [0.1, 1.62, 0.22], 1);
});
const HORSE = shape(({ box, tri }) => {
  for (const [x, z] of [[0.3, 0.1], [0.3, -0.1], [-0.3, 0.1], [-0.3, -0.1]]) box(x, 0, z, 0.08, 0.42, 0.07, 4);
  box(0, 0.4, 0, 0.82, 0.28, 0.26, 4); box(0.44, 0.58, 0, 0.14, 0.36, 0.13, 4); box(0.55, 0.86, 0, 0.3, 0.14, 0.11, 4);
  box(-0.04, 0.66, 0, 0.2, 0.42, 0.28, 0); box(-0.04, 1.1, 0, 0.17, 0.17, 0.17, 1); box(0.02, 0.6, 0.18, 0.035, 1.05, 0.035, 4);
  tri([-0.4, 0.66, 0], [-0.64, 0.3, 0], [-0.42, 0.5, 0], 4);
});

function inverse(m) {
  const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m;
  const s0 = a * f - b * e, s1 = a * g - c * e, s2 = a * h - d * e, s3 = b * g - c * f, s4 = b * h - d * f, s5 = c * h - d * g;
  const c5 = k * q - l * p, c4 = j * q - l * o, c3 = j * p - k * o, c2 = i * q - l * n, c1 = i * p - k * n, c0 = i * o - j * n;
  const det = 1 / (s0 * c5 - s1 * c4 + s2 * c3 + s3 * c2 - s4 * c1 + s5 * c0);
  return new Float32Array([
    f * c5 - g * c4 + h * c3, -b * c5 + c * c4 - d * c3, o * s5 - p * s4 + q * s3, -j * s5 + k * s4 - l * s3,
    -e * c5 + g * c2 - h * c1, a * c5 - c * c2 + d * c1, -n * s5 + p * s2 - q * s1, i * s5 - k * s2 + l * s1,
    e * c4 - f * c2 + h * c0, -a * c4 + b * c2 - d * c0, n * s4 - o * s2 + q * s0, -i * s4 + j * s2 - l * s0,
    -e * c3 + f * c1 - g * c0, a * c3 - b * c1 + c * c0, -n * s3 + o * s1 - p * s0, i * s3 - j * s1 + k * s0,
  ].map((v) => v * det));
}

export function create(canvas, army) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const at = {};
    return { p, at: (n) => at[n] ?? (at[n] = gl.getUniformLocation(p, n)) };
  };
  const env = program(ENV_VS, ENV_FS), mesh = program(MESH_VS, MESH_FS), soft = program(SOFT_VS, SOFT_FS), shade = program(ENV_VS, SHADE_FS);
  const empty = gl.createVertexArray();

  // One shape and the list of places it is drawn at this frame: x, y, z, turn, size, kind, burn, roll, glow.
  function solid(geometry, capacity) {
    const vao = gl.createVertexArray(), shapeBuf = gl.createBuffer(), buf = gl.createBuffer(), data = new Float32Array(capacity * 9);
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, shapeBuf); gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.STATIC_DRAW);
    for (const [i, n, off] of [[0, 3, 0], [1, 3, 3], [2, 1, 6]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, off * 4); }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, off] of [[3, 0], [4, 3], [5, 6]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 36, off * 4); gl.vertexAttribDivisor(i, 1); }
    const set = { vao, buf, data, n: 0, verts: geometry.length / 7, add(...v) { if (set.n < capacity) data.set(v, set.n++ * 9); } };
    return set;
  }
  const ships = solid(SHIP, 180), tents = solid(TENT, 60), men = solid(MAN, 160), horses = solid(HORSE, 30);
  const solids = [ships, tents, men, horses];

  const MAX = 3000, raw = new Float32Array(MAX * 8), sorted = new Float32Array(MAX * 8), depth = new Float32Array(MAX), order = new Uint16Array(MAX);
  let count = 0;
  const softVao = gl.createVertexArray(), softBuf = gl.createBuffer();
  gl.bindVertexArray(softVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, softBuf); gl.bufferData(gl.ARRAY_BUFFER, sorted.byteLength, gl.DYNAMIC_DRAW);
  for (const [i, off] of [[0, 0], [1, 16]]) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, off); gl.vertexAttribDivisor(i, 1); }
  gl.bindVertexArray(null);
  const FLAME = 0, SMOKE = 1, GLOW = 2, DUST = 3, WAKE = 4, MIST = 5;
  const puff = (x, y, z, size, seed, power, kind, stretch = 1) => { if (power > 0.004 && count < MAX) raw.set([x, y, z, size, seed, power, kind, stretch], count++ * 8); };

  // Cao Cao's camp: rows of tents behind the moored fleet, each with the moment the fire reaches it.
  const rand = rng(208), camp = [];
  for (let row = 0; row < 3; row++) for (let x = -46 + row * 3; x <= 48; x += 7.5) {
    const tx = x + rand() * 3, z = RIVER.mid(tx) - RIVER.half - 5 - row * 5.5 - rand() * 2;
    camp.push({ x: tx, z, turn: rand() * 6.28, size: 2.5 + rand(), at: 67 + Math.abs(tx + 6) * 0.16 + row * 4.5 + rand() * 4 });
  }

  // Where the fire's light comes from, gathered into a few lamps: twelve along the river and twelve on the shore.
  const lights = new Float32Array(LIGHTS * 4), sums = new Float32Array(LIGHTS * 3);
  let blaze = 0, wind = WIND, mode = null;
  const kindle = (x, z, power) => {
    const i = Math.min(11, Math.max(0, Math.floor((x + 66) / 11))) + (z < -16 ? 12 : 0);
    sums[i * 3] += x * power; sums[i * 3 + 1] += z * power; sums[i * 3 + 2] += power;
  };

  // One burning thing: flames that climb, smoke that leans with the wind, sparks torn off the top.
  function burn(x, z, since, lasts, size, seed, clock, plume) {
    const strength = ramp(since, 0, 1.6) * (1 - ramp(since, lasts, 6));
    if (strength <= 0) return strength;
    const flick = 0.86 + 0.14 * Math.sin(clock * 11 + seed * 7);
    puff(x, 0.15, z, size * strength * flick, seed, 0.95 * strength, FLAME, 1.25);
    puff(x + Math.sin(seed * 5) * size * 0.28, 0.1, z + 0.2, size * 0.62 * strength, seed + 3.7, 0.85 * strength, FLAME, 1.1);
    kindle(x, z, strength * size * 0.09 * flick);
    if (plume) for (let k = 0; k < 3; k++) {
      const age = (clock * 0.11 + seed * 0.17 + k / 3) % 1, reach = age * 17;
      puff(x + wind[0] * reach + Math.sin(seed + age * 5) * 1.4, size * 0.8 + age * 11, z + wind[1] * reach, 3 + age * 11, seed + k, Math.sin(Math.PI * age) * 0.5 * strength, SMOKE);
    }
    for (let k = 0; k < 3; k++) {
      const age = (clock * (0.34 + k * 0.07) + seed * 0.31 + k * 0.33) % 1;
      puff(x + wind[0] * age * 8 + Math.sin(seed * 9 + age * 9 + k) * 1.2, 1 + age * (7 + k * 2), z + wind[1] * age * 8, 0.34, 0, (1 - age) * strength, GLOW);
    }
    return strength;
  }

  // How a unit stands at a moment, and which way and how fast it is going.
  function travel(unit, t) {
    const now = poseAt(unit.keys, t), before = poseAt(unit.keys, Math.max(0, t - 0.7));
    const dx = now.x - before.x, dz = now.z - before.z;
    return { pose: now, dx, dz, pace: Math.min(1, Math.hypot(dx, dz) * 1.1) };
  }
  const turnTo = (from, to, by) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * by;
  const spot = [0, 0];

  function fleet(unit, t, clock) {
    const cao = unit.side === 'cao', fire = unit.kind === 'fireship';
    unit.figures.forEach((f, i) => {
      // What if: with the wind turned the fire ships make no headway and nothing else moves on; with the ships lying
      // apart only those the fire ships touch are lost.
      let te = t;
      if (mode === 'wind') te = Math.min(t, fire ? 56 : cao ? 61 : 66);
      // Each ship answers the order a little after its neighbour, so a line bends and straightens as it moves.
      const lag = f.luck * 1.6 + f.v * 0.8;
      let spared = false;
      if (mode === 'spread' && cao) { place(poseAt(unit.keys, 60), f.u, f.v, spot); spared = Math.abs(spot[0] + 6) > 13; if (spared) te = Math.min(t, 61); }
      const fallen = !spared && !(mode === 'wind' && cao) && te >= f.falls, when = fallen ? f.falls : Math.max(0, te - lag * ramp(te, 0, 3));
      const { pose, dx, dz, pace: going } = travel(unit, when);
      let pace = going;
      place(pose, f.u, f.v, spot);
      const loose = pose.wild < 0.05 && pose.d < 7 ? 0.5 : 1.6 + pose.wild * 3;
      let x = spot[0] + f.jx * loose * 1.6, z = spot[1] + f.jz * loose;
      if (mode === 'spread' && cao) {
        const apart = ramp(t, 24, 6), away = spared ? ramp(t, 63 + f.luck * 4, 16) : 0, side = x > -6 ? 1 : -1;
        x += (x + 6) * 0.22 * apart + side * away * 20; z += (f.luck - 0.35) * 11 * apart + away * 4;
        if (away > 0 && away < 1) pace = 1;
      }
      // Against the wind the burning ships drift back the way they came.
      if (mode === 'wind' && fire && t > 56) { const back = Math.min(16, (t - 56) * 0.75); x += back * 0.35; z += back * (0.6 + f.luck * 0.3); pace = 0.3; }
      // Moored ships lie bow to stern along the bank; ships under way point where they are going.
      let turn = cao ? 0 : Math.PI;
      if (pace > 0.05 && Math.hypot(dx, dz) > 0.01) turn = turnTo(turn, Math.atan2(dz, dx), Math.min(1, pace * 1.6));
      turn += (f.jx) * (0.14 + pose.wild * 2.6) + Math.sin(clock * 0.5 + f.phase) * (0.05 + pose.wild * 0.5);
      if (pose.wild > 0 && !fallen) { x += Math.sin(clock * 0.9 + f.phase) * pose.wild * 1.1; z += Math.cos(clock * 0.7 + f.phase * 2) * pose.wild * 0.8; }
      // A strip of water either side of the middle line keeps every hull off the bank.
      const mid = RIVER.mid(x); z = Math.min(mid + RIVER.half - 1.2, Math.max(mid - RIVER.half + 1.2, z));
      const tall = fire ? 3 : cao ? (f.luck < 0.24 ? 4.4 : 2.6 + f.luck) : (f.luck < 0.5 ? 3.9 : 2.8);
      const gone = mode === 'wind' && fire ? ramp(t, 68 + f.luck * 3, 7) : fallen ? clamp((t - f.falls) / 9) : 0;
      const wave = Math.sin(clock * 1.25 + f.phase + x * 0.2), way = fallen ? 0 : pace;
      // Under way a hull lifts its bow, works in the swell and leans to the wind; moored, it only rides.
      const pitch = way * 0.07 + Math.sin(clock * 2.1 + f.phase * 3) * (0.015 + way * 0.05), heel = (cao ? 0.03 : 0.13) * way * Math.sign(Math.cos(turn) * wind[1] - Math.sin(turn) * wind[0] || 1);
      let aflame = 0;
      if (fire && t >= LIT) aflame = burn(x, z, t - LIT - f.luck * 1.5, 40, tall * 1.55, f.phase, clock, i % 2 === 0) * (fallen ? 1 - gone : 1);
      else if (cao && !spared && mode !== 'wind' && t > LIT && t > f.falls - 2.5) aflame = burn(x, z, t - f.falls + 2.5, 11 + f.luck * 8, tall * 1.15, f.phase, clock, i % 4 === 0);
      if (gone >= 1) return;
      const sail = fire && t > LOADED ? 2 : cao ? 0 : 1;
      ships.add(x, wave * (0.05 + way * 0.05) - gone * tall * 0.34, z, turn, tall * (1 - gone * 0.15), sail, clamp(aflame), wave * 0.045 + heel + gone * (f.jz > 0 ? 0.8 : -0.8), pitch);
      const hx = Math.cos(turn), hz = Math.sin(turn);
      if (!fallen && pace > 0.12) {
        puff(x - hx * tall * 0.95, 0.04, z - hz * tall * 0.95, tall * 0.42, turn, pace * (fire ? 1 : 0.75), WAKE, 3.2);
        // The bow wave: foam thrown off the stem, more of it the faster she goes.
        puff(x + hx * tall * 0.34, 0.05, z + hz * tall * 0.34, tall * (0.2 + pace * 0.16), turn, pace * pace * 1.5, WAKE, 1.5);
      }
      // Huang Gai's ships are crewed, with the boat they will leave in tied astern, until they are lit.
      if (fire && t > LOADED && t < LIT && mode !== 'wind') {
        for (const along of [-0.3, 0.26]) men.add(x + hx * tall * along, tall * 0.13 + wave * 0.05, z + hz * tall * along, turn, 0.8, 5, 0, Math.sin(clock * 2 + f.phase + along * 9) * 0.08, 0);
        ships.add(x - hx * tall * 1.5, 0.02, z - hz * tall * 1.5, turn, 1.3, 1, 0, wave * 0.06, -pitch);
      }
      // Stern lanterns, until a ship is alight.
      if (!fallen && aflame < 0.05 && i % 3 === 0) puff(x - hx * tall * 0.4, tall * 0.34, z - hz * tall * 0.4, 1.5, 1, 0.8 + 0.2 * Math.sin(clock * 3 + f.phase), GLOW);
    });
  }

  function troops(unit, t, clock) {
    const horse = unit.kind === 'horse', cao = unit.side === 'cao';
    unit.figures.forEach((f, i) => {
      // What if: with the fleet still whole, the army stays in its camp.
      const te = mode ? Math.min(t, cao ? 62 : 72) : t;
      const lag = f.luck * 2.2 + f.v * 1.4, fallen = te >= f.falls, when = fallen ? f.falls : Math.max(0, te - lag * ramp(te, 0, 3));
      const { pose, dx, dz, pace } = travel(unit, when);
      place(pose, f.u, f.v, spot);
      const flee = pose.wild;
      let x = spot[0] + f.jx * (1.4 + flee * 6), z = spot[1] + f.jz * (1.3 + flee * 5);
      if (flee > 0 && !fallen) { x += Math.sin(clock * 1.9 + f.phase) * flee * 0.7; z += Math.cos(clock * 1.5 + f.phase * 2) * flee * 0.6; }
      const inRiver = Math.abs(z - RIVER.mid(x)) < RIVER.half - 1;
      let turn = cao ? Math.PI / 2 : -Math.PI / 2;
      if (pace > 0.05) turn = turnTo(turn, Math.atan2(dz, dx), Math.min(1, pace * 2));
      // A broken unit runs every which way.
      turn += f.jx * flee * 4.2 + Math.sin(clock * 2 + f.phase) * flee * 0.6;
      const stride = clock * (6 + flee * 5) + f.phase, step = fallen ? 0 : Math.abs(Math.sin(stride)) * (0.04 + pace * 0.3);
      const big = (horse ? 2.3 : 1.9) * (0.9 + f.luck * 0.2);
      if (cao && fallen && f.falls > 62 && f.falls < 84 && i % 6 === 0) burn(x, z, t - f.falls + 1, 6, 2.6, f.phase, clock, false);
      const down = fallen ? ramp(t, f.falls, 1.4) : 0;
      if (fallen && t - f.falls > 12) return;
      // Men crossing the river are shown aboard boats.
      if (inRiver && !fallen) { if (i % 3 === 0) { ships.add(x, 0.02, z, turn, 2.4, cao ? 0 : 1, 0, Math.sin(clock + f.phase) * 0.05, 0); puff(x - Math.cos(turn) * 2.2, 0.04, z - Math.sin(turn) * 2.2, 1, turn, pace, WAKE, 3); } return; }
      (horse ? horses : men).add(x, step - down * 0.1, z, turn, big, cao ? 4 : 5, 0, down * 1.45 + Math.sin(stride) * 0.06 * pace, 0);
      // Every few men, a torch.
      if (!fallen && i % 4 === 0) {
        puff(x + 0.3, step + big * 1.35, z, 1.15 + 0.25 * Math.sin(clock * 9 + f.phase), 0, 0.95, GLOW);
        puff(x + 0.3, step + big * 1.25, z, 0.55, f.phase, 0.7, FLAME, 1.6);
      }
      if (!fallen && pace > 0.2 && i % 3 === 0) {
        const age = (clock * 0.8 + f.luck) % 1;
        puff(x - dx * age * 2, 0.3 + age * 1.2, z - dz * age * 2, 1.4 + age * 3.4, f.phase, pace * (1 - age) * (horse ? 0.5 : 0.34), DUST);
      }
    });
  }

  function compose(t, clock) {
    count = 0; sums.fill(0);
    mode = lesson.mode; wind = mode === 'wind' ? [-WIND[0], -WIND[1]] : WIND;
    for (const s of solids) s.n = 0;
    // The camp goes up after the first clash; each tent burns when the fire reaches it.
    const up = ramp(t, 24, 6);
    if (up > 0) camp.forEach((s, i) => {
      const gone = mode ? 0 : ramp(t, s.at, 7);
      const aflame = !mode && t > s.at - 1.5 ? burn(s.x, s.z, t - s.at + 1.5, 9, s.size * 1.7, i * 2.3, clock, i % 3 === 0) : 0;
      tents.add(s.x, 0, s.z, s.turn, s.size * up * (1 - gone * 0.55), 3, clamp(aflame + gone * 0.6), 0, 0.85 * (1 - gone));
    });
    // The wind, drawn: pale streaks crossing the river the way it blows, while it matters.
    const gust = ramp(t, 30, 5) * (1 - ramp(t, 76, 6));
    if (gust > 0) for (let i = 0; i < 34; i++) {
      const u = (clock * 0.16 + i * 0.618) % 1, x = -46 + ((i * 29.3) % 92), z = -wind[1] * 24 - 2, y = 3 + (i % 5) * 1.5;
      for (let k = 0; k < 6; k++) { const v = u - k * 0.012; if (v > 0) puff(x + wind[0] * v * 48, y, z + wind[1] * v * 48, 0.55 - k * 0.06, 1, gust * Math.sin(Math.PI * v) * (0.75 - k * 0.1), GLOW); }
    }
    for (const unit of army) (unit.kind === 'warship' || unit.kind === 'fireship' ? fleet : troops)(unit, t, clock);
    // Arrows in the first clash: streaks of light crossing between the fleets.
    if (t > 15 && t < 26) for (let i = 0; i < 46; i++) {
      const u = (t * 0.55 + i * 0.137) % 1, way = i % 2 ? 1 : -1, x0 = -2 + ((i * 7.93) % 22) - way * 10;
      for (let k = 0; k < 4; k++) { const v = u - k * 0.018; if (v > 0) puff(x0 + way * 20 * v, 1.6 + Math.sin(v * Math.PI) * 5, ((i * 3.1) % 11) - 4, 0.5 - k * 0.08, 1, Math.sin(v * Math.PI) * (1 - k * 0.22), GLOW); }
    }
    // The crews get away in the small boats tied behind.
    const fireShips = army.find((u) => u.id === 'fireShips');
    if (t > LIT && t < 76) {
      const from = poseAt(fireShips.keys, LIT), u = ramp(t, LIT, 13);
      fireShips.figures.forEach((f) => {
        place(from, f.u, f.v, spot);
        const x = spot[0] + 1.5 - u * 7, z = spot[1] + 1.5 + u * 12 + f.jz;
        ships.add(x, 0, z, 2.1, 1.3 * Math.min(1, (76 - t) / 3), 1, 0, 0, 0);
        puff(x + 1.2, 0.04, z - 1.8, 0.8, 2.1, 1 - u, WAKE, 3);
      });
    }
    // Where the fire ships strike, a burst of light.
    const strike = mode === 'wind' ? 0 : ramp(t, 62.5, 1.2) * (1 - ramp(t, 64, 4));
    if (strike > 0) for (let i = 0; i < 5; i++) { const x = -30 + i * 12; puff(x, 3, -9, 22 * strike, 0, 0.55 * strike, GLOW); kindle(x, -9, strike * 1.6); }
    // One great bank of smoke rolls north-west off the burning fleet.
    const pall = ramp(t, 63, 6) * (1 - 0.55 * ramp(t, 84, 14)) * (mode === 'wind' ? 0 : mode ? 0.3 : 1);
    if (pall > 0) for (let i = 0; i < 40; i++) {
      const age = (i / 40 + clock * 0.022) % 1, x0 = -44 + ((i * 37) % 88);
      puff(x0 + wind[0] * age * 60, 5 + age * 20 + (i % 3) * 2, -12 + wind[1] * age * 44, 12 + age * 24, i * 1.7, pall * 0.5 * Math.sin(Math.PI * age), SMOKE);
    }
    // Mist on the river, moving with the night air; fireflies of ash once the fire has passed.
    for (let i = 0; i < 16; i++) {
      const x = -90 + ((i * 23 + clock * 0.7) % 180);
      puff(x, 0.9, RIVER.mid(x) + Math.sin(i * 5.3) * 12, 17 + (i % 4) * 5, i, 0.34, MIST, 0.22);
    }
    const ash = ramp(t, 66, 10);
    if (ash > 0) for (let i = 0; i < 130; i++) {
      const age = (clock * (0.03 + (i % 7) * 0.006) + i * 0.618) % 1;
      puff(-50 + ((i * 47.7) % 100) + wind[0] * age * 30, 1 + age * 26, 6 + Math.sin(i * 1.7) * 14 + wind[1] * age * 30, 0.26, 0, ash * Math.sin(Math.PI * age) * 0.8, GLOW);
    }
    blaze = 0;
    for (let i = 0; i < LIGHTS; i++) {
      const w = sums[i * 3 + 2];
      lights.set(w > 0.02 ? [sums[i * 3] / w, 2.4, sums[i * 3 + 1] / w, Math.min(2.6, Math.sqrt(w) * 0.85)] : [0, 0, 0, 0], i * 4);
      blaze += w;
    }
    blaze = Math.min(1, blaze / 36);
  }

  function sort(eye, forward) {
    for (let i = 0; i < count; i++) {
      const o = i * 8;
      order[i] = i;
      // Wakes lie on the water, so they are laid first.
      depth[i] = (raw[o] - eye[0]) * forward[0] + (raw[o + 1] - eye[1]) * forward[1] + (raw[o + 2] - eye[2]) * forward[2] + (raw[o + 6] === WAKE ? 4000 : 0);
    }
    const view = order.subarray(0, count);
    view.sort((a, b) => depth[b] - depth[a]);
    for (let i = 0; i < count; i++) sorted.set(raw.subarray(view[i] * 8, view[i] * 8 + 8), i * 8);
  }

  function draw({ t, clock, viewProj, eye, cam }) {
    compose(t, clock);
    const forward = [cam.x - eye[0], -eye[1], cam.z - eye[2]], l = Math.hypot(...forward);
    forward.forEach((v, i) => { forward[i] = v / l; });
    const rl = Math.hypot(forward[0], forward[2]) || 1, right = [-forward[2] / rl, 0, forward[0] / rl];
    const up = [right[1] * forward[2] - right[2] * forward[1], right[2] * forward[0] - right[0] * forward[2], right[0] * forward[1] - right[1] * forward[0]];
    sort(eye, forward);
    const use = (prog) => {
      gl.useProgram(prog.p);
      gl.uniform1f(prog.at('time'), clock % 1000);
      gl.uniform4fv(prog.at('lights'), lights);
      gl.uniform2fv(prog.at('wind'), wind);
    };
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    use(env);
    gl.uniformMatrix4fv(env.at('inv'), false, inverse(viewProj));
    gl.uniform2f(env.at('res'), canvas.width, canvas.height);
    gl.uniform1f(env.at('blaze'), blaze); gl.uniform1f(env.at('half_'), RIVER.half);
    gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindBuffer(gl.ARRAY_BUFFER, softBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sorted, 0, count * 8);
    const hard = (mirror) => {
      use(mesh);
      gl.uniformMatrix4fv(mesh.at('vp'), false, viewProj); gl.uniform3fv(mesh.at('eye'), eye); gl.uniform1f(mesh.at('mirror'), mirror);
      for (const s of solids) {
        if (!s.n) continue;
        gl.bindVertexArray(s.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, s.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.data, 0, s.n * 9);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, s.verts, s.n);
      }
    };
    const softly = (mirror) => {
      use(soft);
      gl.uniformMatrix4fv(soft.at('vp'), false, viewProj); gl.uniform3fv(soft.at('right'), right); gl.uniform3fv(soft.at('up'), up); gl.uniform1f(soft.at('mirror'), mirror);
      gl.bindVertexArray(softVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // First everything upside down and broken in the water, then the things themselves.
    hard(-1); softly(-1);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    hard(1);
    gl.enable(gl.BLEND); gl.depthMask(false);
    softly(1);
    gl.disable(gl.DEPTH_TEST); gl.blendFunc(gl.ZERO, gl.SRC_COLOR);
    gl.useProgram(shade.p); gl.uniform2f(shade.at('res'), canvas.width, canvas.height);
    gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.depthMask(true); gl.bindVertexArray(null);
  }
  // Phones draw fewer points than they show, to keep the water and fire moving smoothly.
  return { draw, maxRatio: 1.5, counts: () => ({ soft: count, ships: ships.n, men: men.n + horses.n }) };
}
