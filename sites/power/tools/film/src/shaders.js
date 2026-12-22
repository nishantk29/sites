// GLSL for the hybrid renderer: rasterised first hit, then ray-traced shadows, reflections and bounce light
// through one bounding-volume tree per rigid body. Everything accumulates over many jittered samples.
const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D;
const float PI = 3.14159265, TAU = 6.2831853, FLOORY = -2.8;
float hash(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a = 0., w = .5; for(int i=0;i<4;i++){ a += w*noise(p); p = p*2.03 + 7.1; w *= .5; } return a; }
`;

export const GB_VS = /* glsl */`#version 300 es
precision highp float;
layout(location=0) in vec3 pos; layout(location=1) in vec3 nor; layout(location=2) in float mat;
uniform mat4 vp; uniform float ang; uniform vec3 off; uniform highp int body;
out vec3 wp; out vec3 wn; flat out float vm;
void main(){ vec3 p = pos, n = nor;
  if(body==1){ float c=cos(ang), s=sin(ang); p = vec3(p.x, p.y*c-p.z*s, p.y*s+p.z*c); n = vec3(n.x, n.y*c-n.z*s, n.y*s+n.z*c); }
  p += off; wp = p; wn = n; vm = mat; gl_Position = vp*vec4(p,1.); }`;
export const GB_FS = /* glsl */`#version 300 es
precision highp float; in vec3 wp; in vec3 wn; flat in float vm; uniform highp int body;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){ vec3 n = normalize(wn); o0 = vec4(wp, vm + 0.0); o1 = vec4(n, float(body)); }`;

export const FULL_VS = /* glsl */`#version 300 es
void main(){ vec2 p = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(p*2.-1., 0., 1.); }`;

export const TRACE_FS = /* glsl */`#version 300 es
${COMMON}
uniform sampler2D gPos, gNor, tNode, tTri;
uniform ivec3 roots; uniform int nCov; // node index of each body's root
uniform vec3 camP, camX, camY, camZ; // camX, camY scaled so ndc gives the ray
uniform vec2 res, jit; uniform float ang, time, uHeat, uFlame, uPower, uOpen, uWind; uniform vec3 covOff; uniform int samp; uniform uint frame;
uniform vec3 keyDir, sunDir; uniform float uAir;
layout(location=0) out vec4 o; layout(location=1) out vec4 oN;

// ---- random numbers: a rank-1 sequence over the samples, shifted per pixel
uint pcg(uint v){ uint s = v*747796405u+2891336453u; uint w = ((s>>((s>>28u)+4u))^s)*277803737u; return (w>>22u)^w; }
uint base; float rnd(int d){ uint h = pcg(base + uint(d)*1664525u); const float g = 1.0800;
  return fract(float(h & 0xffffffu)/16777216. + float(samp)*pow(1./g, float(d%8)+1.) ); }

// ---- tree traversal
ivec2 at(int i){ return ivec2(i & 4095, i >> 12); }
vec3 oct(float v){ float a = floor(v/512.); float b = v - a*512.; vec2 e = vec2(a, b)/511.*2.-1.; vec3 n = vec3(e, 1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy = (1.-abs(n.yx))*vec2(n.x>=0.?1.:-1., n.y>=0.?1.:-1.); return normalize(n); }
struct Hit { float t; int tri; vec2 uv; int body; };
bool walk(int root, vec3 ro, vec3 rd, inout Hit h, bool any, int body){
  vec3 inv = 1./(rd + vec3(equal(rd, vec3(0.)))*1e-9); int stack[40]; int sp = 0; stack[0] = root; bool found = false;
  for(int guard=0; guard<1400 && sp>=0; guard++){
    int n = stack[sp--]; vec4 a = texelFetch(tNode, at(n*2), 0), b = texelFetch(tNode, at(n*2+1), 0);
    vec3 t0 = (a.xyz-ro)*inv, t1 = (b.xyz-ro)*inv, mn = min(t0,t1), mx = max(t0,t1);
    float tn = max(max(mn.x,mn.y),max(mn.z,0.)), tf = min(mx.x,min(mx.y,mx.z));
    if(tf < tn || tn > h.t) continue;
    if(a.w < 0.){ int c = int(-a.w), ofs = int(b.w);
      for(int i=0;i<c;i++){ int k = (ofs+i)*4; vec3 v0 = texelFetch(tTri, at(k), 0).xyz, e1 = texelFetch(tTri, at(k+1), 0).xyz, e2 = texelFetch(tTri, at(k+2), 0).xyz;
        vec3 p = cross(rd,e2); float det = dot(e1,p); if(abs(det)<1e-12) continue; float id = 1./det; vec3 s = ro-v0; float u = dot(s,p)*id; if(u<0.||u>1.) continue;
        vec3 q = cross(s,e1); float v = dot(rd,q)*id; if(v<0.||u+v>1.) continue; float t = dot(e2,q)*id; if(t>1e-4 && t<h.t){ h.t=t; h.tri=k; h.uv=vec2(u,v); h.body=body; found = true; if(any) return true; } }
    } else { int ax = int(a.w), l = n+1, r = int(b.w); if(rd[ax]>=0.){ stack[++sp]=r; stack[++sp]=l; } else { stack[++sp]=l; stack[++sp]=r; } }
  } return found; }
vec3 toRot(vec3 v){ float c=cos(ang), s=sin(ang); return vec3(v.x, v.y*c+v.z*s, -v.y*s+v.z*c); }
vec3 fromRot(vec3 v){ float c=cos(ang), s=sin(ang); return vec3(v.x, v.y*c-v.z*s, v.y*s+v.z*c); }
bool meet(vec3 ro, vec3 rd, inout Hit h, bool any){
  bool f = walk(roots.x, ro, rd, h, any, 0); if(any && f) return true;
  // only rays that pass near the shaft need the shaft's tree
  vec2 a = rd.yz, b = ro.yz; float tc = clamp(-dot(a,b)/max(dot(a,a),1e-6), 0., h.t); if(dot(b+a*tc,b+a*tc) < 3.0) { f = walk(roots.y, toRot(ro), toRot(rd), h, any, 1) || f; if(any && f) return true; }
  if(nCov>0) f = walk(roots.z, ro-covOff, rd, h, any, 2) || f; return f; }
bool shadow(vec3 p, vec3 d, float tmax){ Hit h; h.t = tmax; return meet(p, d, h, true); }

// ---- the world outside: dusk sky, tree lines, mist
vec3 sky(vec3 d, bool spec){
  float h = max(d.y, 0.), s = max(dot(normalize(vec3(d.x,0.,d.z)+1e-5), normalize(vec3(sunDir.x,0.,sunDir.z))), 0.);
  vec3 hor = mix(vec3(.42,.46,.56), vec3(1.25,.72,.40), s*s), mid = mix(vec3(.24,.31,.44), vec3(.55,.45,.46), s*s), zen = vec3(.075,.115,.20);
  vec3 c = mix(hor, mid, smoothstep(0.,.20,h)); c = mix(c, zen, smoothstep(.08,.75,h));
  float g = max(dot(d,sunDir),0.); c += vec3(1.3,.62,.26)*(pow(g,24.)*.9 + pow(g,6.)*.18);
  if(spec){ // the photographer's lights: one long soft panel overhead in front, one low strip, seen only in reflections
    vec3 q = d; float a = atan(q.y, q.z); float band = smoothstep(.62,.80,a)*smoothstep(1.32,1.12,a)*smoothstep(-.92,-.6,q.x)*smoothstep(.95,.6,q.x);
    c += vec3(1.0,.98,.94)*2.6*band; float low = smoothstep(.16,.22,a)*smoothstep(.36,.29,a); c += vec3(.72,.82,1.)*.55*low; }
  return c; }
vec3 fogCol(vec3 d){ float s = max(dot(normalize(vec3(d.x,0.,d.z)+1e-5), normalize(vec3(sunDir.x,0.,sunDir.z))), 0.); return mix(vec3(.30,.35,.44), vec3(.92,.58,.36), s*s*.9+.04); }
float ridge(float x, float k){ return noise(vec3(x*.02*k, k*7., 0.))*1.0 + noise(vec3(x*.07*k, k*3., 1.))*.4; }
float trees(float x, float k){ float b = ridge(x,k), t = 0.; for(int i=0;i<3;i++){ float w = 2.0 + float(i)*1.3, c = floor(x/w), f = fract(x/w)-.5, hh = hash(vec3(c, k, float(i))); float o = (hash(vec3(c,k+4.,float(i)))-.5)*.4; float hx = abs(f-o)*(3.4+hh*1.6); t = max(t, (.35+hh*.9)*max(0., 1.-hx)); } return b*9. + t*4.5; }
vec3 backdrop(vec3 ro, vec3 rd){
  vec3 c = sky(rd, false);
  if(rd.z < -.02) for(int i=3;i>=0;i--){ float D = i==0?46.:i==1?85.:i==2?150.:300., k = 1.+float(i)*.35; float t = (-D-ro.z)/rd.z; vec3 p = ro+rd*t; float hgt = FLOORY - 1. + trees(p.x + float(i)*91., k)*(1.+float(i)*.55)*(i==0?.62:1.);
    float edge = .10*float(i+1); if(t>0.) { float m = smoothstep(hgt+edge, hgt-edge, p.y); vec3 leaf = vec3(.020,.026,.026); float f = 1.-exp(-t*(.0105)); f = mix(f, 1., .42*exp(-max(p.y-FLOORY,0.)*.13)); c = mix(c, mix(leaf, fogCol(rd), f), m); } }
  return c; }

// ---- materials
struct Mat { vec3 alb; float metal, rough; vec3 emi; vec3 n; float coat; };
vec3 heatCol(float t){ return vec3(1., .30+.45*t, .05+.38*t*t)*t*t; }
Mat material(int id, vec3 p, vec3 n, float dist){ // p, n in the body's own frame
  Mat m; m.alb = vec3(.5); m.metal = 0.; m.rough = .5; m.emi = vec3(0.); m.n = n; m.coat = 0.;
  float r = length(p.yz), th = atan(p.z, p.y); float g = fbm(p*1.7), fine = noise(p*38.), lod = exp(-dist*.05);
  float ring = noise(vec3(p.x*150., r*150., th*3.)), axial = noise(vec3(p.x*4., th*r*170., r*40.));
  if(id==1){ m.alb = vec3(.50,.53,.52)*(.86+.22*g); m.rough = .34+.16*g; m.coat = 1.; float streak = smoothstep(.62,.8,noise(vec3(p.x*7., th*1.2, 3.)))*.12; m.alb *= 1.-streak; }
  else if(id==2){ m.alb = vec3(.24,.022,.016)*(.78+.42*g)*(.9+.2*fine); m.rough = .38; m.coat = 1.; }
  else if(id==3){ m.alb = vec3(.55,.55,.54)*(.8+.3*ring*lod); m.metal = 1.; m.rough = .34+.1*g; }
  else if(id==4){ m.alb = vec3(.70,.72,.74); m.metal = 1.; m.rough = .20+.10*axial*lod+.06*g; }
  else if(id==5){ m.alb = vec3(.56,.58,.60); m.metal = 1.; m.rough = .30+.08*g; }
  else if(id==6){ m.alb = vec3(.44,.45,.47)*(.85+.25*ring*lod); m.metal = 1.; m.rough = .28+.12*ring*lod; }
  else if(id==7){ m.alb = vec3(.62,.63,.64)*(.9+.14*ring*lod); m.metal = 1.; m.rough = .16+.12*ring*lod; }
  else if(id==8||id==9||id==25){ float x = p.x; vec3 tint = mix(vec3(.60,.50,.40), vec3(.56,.55,.54), smoothstep(4.3,6.2,x)); tint = mix(tint, vec3(.42,.40,.52), .35*smoothstep(.45,.7,noise(p*5.))); m.alb = tint*(id==25?.62:.86); m.metal = 1.; m.rough = .30+.14*g;
    float T = uHeat*(.90 - (x-4.)*.36); if(id==25) T *= .30*smoothstep(.72,.9,r); else T *= mix(.55, 1., smoothstep(.88,1.25,r)); m.emi = heatCol(clamp(T,0.,1.))*(id==9?.62:.42); }
  else if(id==10){ float u = p.x; float hs = 0.; { vec2 q = vec2(p.x*17., th*r*17.); vec2 f = fract(q)-.5; hs = smoothstep(.22,.14,length(f)); } vec3 straw = mix(vec3(.50,.42,.32), vec3(.34,.30,.40), smoothstep(.35,.7,noise(p*3.))); m.alb = mix(straw, vec3(.40,.40,.42), .45)*.62*(1.-.8*hs*lod); m.metal = 1.; m.rough = .36+.15*g; float T = uHeat*smoothstep(2.1,3.9,p.x)*.74; m.emi = heatCol(T)*.26; }
  else if(id==11){ m.alb = vec3(.93,.50,.29)*(.85+.2*g); m.metal = 1.; m.rough = .24+.12*fine*lod; float w = cos(th-ang); m.emi = vec3(1.,.70,.36)*uPower*.55*pow(w*w, 5.); }
  else if(id==12){ m.alb = vec3(.085,.135,.165)*(.85+.3*g); m.rough = .32+.12*g; m.coat = 1.; }
  else if(id==13){ float lam = .72+.28*sin(p.x*TAU*26.); float duct = smoothstep(.46,.44,abs(fract(p.x*4.4)-.5)); float sl = fract(th/TAU*42.+.5); m.alb = vec3(.46,.47,.49)*lam*mix(.10,1.,duct); if(abs(n.x)>.5 && r<1.36) m.alb *= .25+.75*smoothstep(.12,.17,abs(sl-.5)); bool sec = abs(n.x)<.3; if(sec && r<1.34 && r>.99){ m.alb = vec3(.93,.50,.29)*(abs(r-1.165)<.012?.12:1.); } m.metal = .85; m.rough = .34; }
  else if(id==14){ m.alb = vec3(.075,.080,.085)*(.8+.4*g); m.rough = .45; m.coat = .5; }
  else if(id==15){ m.alb = vec3(.50,.52,.53)*(.7+.45*noise(p*vec3(9.,9.,9.))); m.metal = 1.; m.rough = .46; }
  else if(id==16){ m.alb = vec3(.80,.78,.71)*(.92+.12*g); m.rough = .95; }
  else if(id==17){ m.alb = vec3(.72,.42,.035); m.rough = .4; m.coat = 1.; }
  else if(id==18){ m.alb = vec3(.20,.085,.055); m.rough = .16; m.coat = 1.; }
  else if(id==19){ m.alb = vec3(.36,.355,.34)*(.7+.5*fbm(p*2.3)); m.rough = .85; }
  else if(id==20){ float c = abs(n.x)>.5? p.z : p.x; float w = sin(c*TAU*3.6); m.alb = vec3(.42,.45,.46)*(.88+.18*g); m.rough = .42; m.coat = .7; if(abs(n.y)<.3){ vec3 t = abs(n.x)>.5? vec3(0,0,1):vec3(1,0,0); m.n = normalize(n + t*w*.34*lod); } }
  else if(id==21){ m.alb = mix(vec3(.30,.25,.21), vec3(.22,.19,.21), smoothstep(.4,.7,noise(p*2.1))); m.metal = 1.; m.rough = .42+.14*g; float T = uHeat*(.36 - .03*max(p.x-6.4,0.) - .05*max(p.y-1.5,0.)); if(p.x<6.4) T = uHeat*(.62-(p.x-4.)*.16); m.emi = heatCol(clamp(T,0.,1.))*.45; }
  else if(id==22){ m.alb = vec3(.05); m.rough = .5; }
  else if(id==23){ m.alb = vec3(.09,.10,.11); m.rough = .5; }
  else if(id==24){ m.alb = vec3(.70,.44,.05)*(.9+.15*g); m.rough = .34; m.coat = 1.; }
  else if(id==26){ m.alb = vec3(.93,.50,.29); m.metal = 1.; m.rough = .22; float s = p.y<3.2 && p.x>-13. ? p.y-1. : 2.2 + (-12.15-p.x); if(p.x<-17.3) s = 7.3+(3.2-p.y); float k = floor((-p.z-1.2)/.42); float w = fract(s*.34 - time*1.15 + k/3.); m.emi = vec3(1.,.80,.50)*uPower*4.2*pow(1.-abs(w*2.-1.),7.); }
  return m; }
float openness(vec3 p){ float r = length(p.yz); if(p.x<-5.||p.x>9.4) { if(p.x>-12.8&&p.x<-6.9&&r<1.9) { float th = atan(p.z,p.y); return mix(.06, th>-.3&&th<2.1 ? .60 : .18, uOpen); } if(p.x>9.4&&p.x<12.3&&abs(p.z)<2.) return .22; return 1.; }
  if(p.y>1.9) return (p.x<-2.7&&p.x>-10.&&abs(p.z)<2.3)? .5 : 1.; float lim = p.x<-2.7? 2.4 : p.x<1.5? 1.33 : p.x<3.8? 2.4 : p.x<6.5 ? 1.7 : 2.; if(r>lim) return 1.; float th = atan(p.z,p.y); return mix(.05, th>-.3&&th<2.1 ? .52 : .13, uOpen); }

// ---- burning gas: cans, transition, turbine annulus, diffuser, stack. Returns emission per metre.
void canFrame(int i, out vec3 A, out vec3 X, out float len){ float th = (float(i)+.5)/14.*TAU; vec2 d = vec2(cos(th), sin(th)); A = vec3(1.62, 2.08*d); vec3 B = vec3(3.18, 1.50*d); X = B-A; len = length(X); X /= len; }
float hubR(float x){ return .9; }
float tipR(float x){ float f = clamp((x-4.)/2.35, 0., 1.1); return 1.17+.5*pow(f,1.15); }
vec3 fireAt(vec3 p){
  vec3 e = vec3(0.); float r = length(p.yz), th = atan(p.z,p.y); if(th<0.) th += TAU;
  if(uFlame>0. && p.x<4.05 && p.x>1.6 && r>.95 && r<2.3){ int i = int(floor(th/TAU*14.)); vec3 A,X; float L; canFrame(i,A,X,L); vec3 q = p-A; float u = dot(q,X), rho = length(q-X*u);
    float fl = float(i)*13.7; vec3 np = vec3(u*3.1 - time*5.2, (q-X*u).yz*5.5) + fl; float n = fbm(np + 1.3*noise(np*.7+time*.8)); float n2 = noise(vec3(u*9.-time*10., (q-X*u).yz*15.)+fl);
    float env = smoothstep(.20,.34,u)*(1.-smoothstep(1.0,1.75,u)*.72); float R = mix(.12,.235,smoothstep(.25,.65,u))*(.80+.5*(n-.45)); float body = smoothstep(R, R*.35, rho)*env;
    float core = body*smoothstep(.34,.72,n*.75+n2*.35+.12*(1.-rho/.25));
    float fil = smoothstep(.40,.66,n*.62+n2*.42); vec3 hot = mix(vec3(1.,.26,.035), vec3(1.,.56,.16), fil); e += uFlame*(hot*body*(.25+3.4*fil) + vec3(1.,.70,.34)*core*fil*fil*15.)*smoothstep(1.85,1.1,u);
    e += uFlame*vec3(.18,.40,1.)*3.6*smoothstep(.16,.24,u)*smoothstep(.52,.28,u)*smoothstep(.22,.08,rho)*(.6+.7*n2); // blue root at the nozzles
    e += uFlame*vec3(1.,.34,.08)*.34*(.4+1.2*fil)*smoothstep(1.1,1.7,u)*smoothstep(.30,.10,rho); }
  if(uAir>2. && p.x<1.55 && p.x>-2.7){ float f = clamp((p.x+2.55)/4., 0., 1.), hb = .5+.37*(1.-pow(1.-f,1.7)), tp = 1.32-.29*f; if(r>hb && r<tp){ float dens = 1.42/(tp*tp-hb*hb); float n = noise(vec3(p.x*3.-time*5.7, th*4., r*7.)); e += mix(vec3(.10,.26,.50), vec3(.80,.46,.22), smoothstep(.35,1.,f))*.062*dens*(.4+1.2*n)*smoothstep(0.,.25,uAir-2.-f); } }
  if(uHeat>0. && p.x>3.7 && p.x<9.6 && r<2.05){ float tip = p.x<6.45? tipR(p.x) : mix(1.70,2.02,(p.x-6.45)/3.05), hub = p.x<6.45? .9 : mix(.86,.1,clamp((p.x-6.45)/2.8,0.,1.)); if(r<tip&&r>hub){ float sw = th*3. - p.x*2.2; float n = fbm(vec3(p.x*2.3-time*5.5, sw, r*5.)); float f = exp(-max(p.x-4.,0.)*.42); e += uHeat*mix(vec3(.80,.16,.04), vec3(1.,.40,.11), f)*(.012+.20*f*f)*(.1+2.0*smoothstep(.42,.72,n)); } }
  if(uHeat>0. && p.x>9.4 && p.x<12.35 && abs(p.z)<1.98 && p.y<12.9 && p.y>-2.2){ float n = fbm(vec3(p.x*1.1+.4*sin(p.y+time), p.y*.75-time*2.4, p.z*1.1)); float f = exp(-max(p.y+1.,0.)*.20); e += uHeat*vec3(.85,.20,.055)*(.012+.17*f)*(.1+2.0*smoothstep(.40,.70,n)); }
  return e; }
vec3 marchFire(vec3 ro, vec3 rd, float tmax, float j){
  if(uHeat<=0. && uFlame<=0. && uAir<=2.) return vec3(0.); vec3 inv = 1./(rd+1e-7), e = vec3(0.);
  // the ring of cans and the annulus
  { vec3 a = (uFlame<=0.&&uHeat<=0. ? vec3(-2.7,-1.34,-1.34)-ro : vec3(-2.7,-2.3,-2.3)-ro)*inv, b = (uFlame<=0.&&uHeat<=0. ? vec3(1.55,1.34,1.34)-ro : vec3(9.5,2.3,2.3)-ro)*inv, mn = min(a,b), mx = max(a,b); float t0 = max(max(mn.x,mn.y),max(mn.z,0.)), t1 = min(min(mx.x,mx.y),min(mx.z,tmax)); if(t1>t0){ const int N = 9; float dt = (t1-t0)/float(N); for(int i=0;i<N;i++) e += fireAt(ro+rd*(t0+dt*(float(i)+j)))*dt; } }
  { vec3 a = (vec3(9.5,-2.2,-2.)-ro)*inv, b = (vec3(12.3,12.9,2.)-ro)*inv, mn = min(a,b), mx = max(a,b); float t0 = max(max(mn.x,mn.y),max(mn.z,0.)), t1 = min(min(mx.x,mx.y),min(mx.z,tmax)); if(t1>t0){ const int N = 5; float dt = (t1-t0)/float(N); for(int i=0;i<N;i++) e += fireAt(ro+rd*(t0+dt*(float(i)+j)))*dt; } }
  return e; }

vec3 marchDim(vec3 ro, vec3 rd, float tmax, float j){ if(uHeat<=0.&&uFlame<=0.) return vec3(0.); vec3 inv = 1./(rd+1e-7), a = (vec3(1.6,-2.3,-2.3)-ro)*inv, b = (vec3(9.5,2.3,2.3)-ro)*inv, mn = min(a,b), mx = max(a,b), e = vec3(0.); float t0 = max(max(mn.x,mn.y),max(mn.z,0.)), t1 = min(min(mx.x,mx.y),min(mx.z,tmax)); if(t1<=t0) return e; float dt = (t1-t0)/4.;
  for(int i=0;i<4;i++){ vec3 p = ro+rd*(t0+dt*(float(i)+j)); float r = length(p.yz), th = atan(p.z,p.y); if(th<0.) th += TAU; if(p.x<4.&&r>1.&&r<2.3){ vec3 A,X; float L; canFrame(int(floor(th/TAU*14.)),A,X,L); vec3 q = p-A; float u = dot(q,X), rho = length(q-X*u); e += uFlame*vec3(1.,.42,.12)*2.2*smoothstep(.22,.08,rho)*smoothstep(.25,.4,u)*smoothstep(1.9,1.2,u)*dt; } else if(p.x>3.8&&r<1.9&&r>.9) e += uHeat*vec3(1.,.34,.09)*.30*exp(-(p.x-4.)*.8)*dt; }
  return e; }

// ---- plume above the stack and mist on the ground: density per metre
float plume(vec3 p){ if(p.y<12.9) return 0.; float h = p.y-12.9; vec3 c = vec3(10.9 + h*.34*uWind + h*h*.012, p.y, 0.); float w = 1.25+h*.16; float r = length((p-c).xz)/w; if(r>1.4) return 0.; float n = fbm(vec3(p.x*.55-time*.35, p.y*.42-time*1.35, p.z*.55)); return smoothstep(1.25,.2,r+ (n-.5)*1.1)*smoothstep(.28,.7,n)*exp(-h*.085)*smoothstep(0.,1.2,h); }
float mist(vec3 p){ float h = p.y-FLOORY; float far = smoothstep(4.,22.,length(vec2(max(abs(p.x)-13.,0.), p.z))); return exp(-h*.62)*far*(.25+1.5*smoothstep(.35,.75,fbm(vec3(p.x*.12-time*.05,h*.35,p.z*.12)))); }

vec3 onb(vec3 n, vec3 v){ float s = n.z>=0.?1.:-1., a = -1./(s+n.z), b = n.x*n.y*a; return v.x*vec3(1.+s*n.x*n.x*a, s*b, -s*n.x) + v.y*vec3(b, s+n.y*n.y*a, -n.y) + v.z*n; }
vec3 toLocal(vec3 n, vec3 v){ return vec3(dot(onb(n,vec3(1,0,0)),v), dot(onb(n,vec3(0,1,0)),v), dot(n,v)); }
vec3 ambient(vec3 n){ vec3 up = vec3(.23,.29,.40), dn = vec3(.095,.080,.068); vec3 c = mix(dn, up, n.y*.5+.5); return c + vec3(.42,.24,.13)*max(dot(n, normalize(vec3(sunDir.x,.15,sunDir.z))),0.)*.8; }
const vec3 KEY = vec3(1.0,.96,.90)*2.35, SUN = vec3(1.,.50,.22)*2.6;

vec3 ground(vec3 p){ float n = fbm(vec3(p.xz*.55,0.)); float g = noise(vec3(p.xz*9.,2.)); vec3 c = mix(vec3(.150,.146,.138), vec3(.095,.093,.088), n)*(.8+.35*g); vec2 jn = abs(fract(p.xz/vec2(4.2,4.2)+.5)-.5)*4.2; c *= mix(.45,1.,smoothstep(.012,.05,min(jn.x,jn.y))); c *= .82+.36*hash(vec3(floor(p.xz/4.2+.5),1.)); float far = smoothstep(14.,30.,length(vec2(max(abs(p.x)-12.,0.),p.z*1.15))); return mix(c, vec3(.045,.055,.034)*(.6+.8*n), far); }

vec3 shadeHit(Hit h, vec3 ro, vec3 rd){ // light leaving a surface met by a secondary ray
  vec3 q = ro+rd*h.t; vec4 a = texelFetch(tTri, at(h.tri), 0), b = texelFetch(tTri, at(h.tri+1), 0), c = texelFetch(tTri, at(h.tri+2), 0); float id = texelFetch(tTri, at(h.tri+3), 0).x;
  vec3 n = normalize(oct(a.w)*(1.-h.uv.x-h.uv.y) + oct(b.w)*h.uv.x + oct(c.w)*h.uv.y), p = q;
  if(h.body==1) p = toRot(q); else if(h.body==2) p = q-covOff;
  Mat m = material(int(id+.5), p, n, 40.); if(h.body==1) n = fromRot(n); if(dot(n,rd)>0.) n = -n;
  float op = openness(q); vec3 dif = m.alb*(m.metal>.5?.75:1.); vec3 L = ambient(n)*op*1.25; float nk = dot(n,keyDir);
  if(nk>0.){ vec3 kd = normalize(keyDir + (vec3(rnd(12),rnd(13),rnd(14))-.5)*.5); if(!shadow(q+n*.004, kd, 60.)) L += KEY*nk*.62; }
  vec3 fire = vec3(0.); if(uHeat>0.){ float d = length(vec2(q.x-2.7, max(length(q.yz)-1.7,0.))); fire = vec3(1.,.42,.14)*uFlame*.55/(1.+d*d*4.)*(op<1.?1.:.15); }
  return dif*(L+fire) + m.emi; }

void main(){
  ivec2 px = ivec2(gl_FragCoord.xy); base = pcg(uint(px.x) + pcg(uint(px.y) + pcg(frame)));
  vec2 ndc = (gl_FragCoord.xy + jit)/res*2.-1.; vec3 rd = normalize(camZ + camX*ndc.x + camY*ndc.y), ro = camP;
  vec4 g0 = texelFetch(gPos, px, 0), g1 = texelFetch(gNor, px, 0); int id = int(g0.w+.5); float T; vec3 col; bool surf = true; vec3 P, N; Mat m; int body = 0;
  if(id>0){ P = g0.xyz; vec3 dv = P-ro; T = length(dv); rd = dv/T; N = g1.xyz; body = int(g1.w+.5); vec3 p = P, n = N; if(body==1){ p = toRot(P); n = toRot(N); } else if(body==2) p = P-covOff; m = material(id, p, n, T); N = body==1? fromRot(m.n) : m.n; if(dot(N,rd)>0.) N = -N; }
  else if(rd.y<-.0005 && (T=(FLOORY-ro.y)/rd.y)<44./max(-rd.z,.05)*1.0 && ro.z+rd.z*T>-46.){ P = ro+rd*T; N = vec3(0,1,0); m.alb = ground(P); m.metal = 0.; m.rough = mix(.86,.70,smoothstep(.52,.7,fbm(vec3(P.xz*.33,5.)))); m.emi = vec3(0.); m.coat = 0.; m.n = N; }
  else { surf = false; T = 400.; }

  if(surf){
    vec3 V = -rd, F0 = mix(vec3(.04), m.alb, m.metal); float NoV = max(dot(N,V),.02), a = max(m.rough*m.rough,.004); vec3 Po = P + N*(.0025+T*.00012);
    col = m.emi;
    // one light per sample: the big soft key, the low sun, or the fire
    float w = rnd(0); bool hotNear = uHeat+uFlame>0. && P.x>.8 && P.x<9.6 && length(P.yz)<3.4; float sunny = dot(N,sunDir); float pk = sunny>0. ? .5 : 1., ps = 1.-pk; if(dot(N,keyDir)<-.42){ pk = sunny>0.? .06 : 1.; ps = 1.-pk; } if(hotNear){ pk *= .68; ps *= .68; } vec3 diff = m.alb*(1.-m.metal)/PI; float metDiff = m.metal*.0; vec3 L; vec3 Li = vec3(0.); float md = 80.;
    bool specToo = false;
    if(w<pk){ vec2 u = vec2(rnd(1),rnd(2)); float ph = u.x*TAU, s = sqrt(u.y)*.42; L = normalize(keyDir + onb(keyDir, vec3(cos(ph)*s, sin(ph)*s, 0.))); Li = KEY*PI*.62/pk; }
    else if(w<pk+ps){ vec2 u = vec2(rnd(1),rnd(2)); float ph = u.x*TAU, s = sqrt(u.y)*.035; L = normalize(sunDir + onb(sunDir, vec3(cos(ph)*s, sin(ph)*s, 0.))); Li = SUN*PI*.8/ps; specToo = true; }
    else { vec3 q; float pw; if(rnd(3)<.72){ int i = int(rnd(1)*14.); vec3 A,X; float ln; canFrame(i,A,X,ln); q = A + X*mix(.35,1.5,rnd(2)); pw = 1.7*uFlame/.72; } else { float th = rnd(1)*TAU; q = vec3(mix(3.8,6.6,rnd(2)), 1.12*cos(th), 1.12*sin(th)); pw = .75*uHeat/.28*(2.1-.72*(q.x-3.8)); } vec3 d = q-Po; md = length(d); L = d/md; md -= .24; Li = vec3(1.,.44,.15)*pw/(.22+dot(d,d))/(1.-pk-ps)*(.92+.08*sin(time*31.)); specToo = true; }
    float NoL = dot(N,L); if(NoL>0. && (md<0. || !shadow(Po, L, md))){ vec3 f = diff*(1.-F0); if(specToo){ vec3 H = normalize(V+L); float NoH = max(dot(N,H),0.), VoH = max(dot(V,H),0.); float al = max(a,.045), D = al*al/(PI*pow(NoH*NoH*(al*al-1.)+1.,2.)); float k = al*.5; float G = 1./((NoL*(1.-k)+k)*(NoV*(1.-k)+k)*4.); f += (F0+(1.-F0)*pow(1.-VoH,5.))*D*G; } col += min(f*NoL*Li, vec3(5.)); }

    // one bounce: a reflection or a diffuse ray
    vec3 Fv = F0+(max(vec3(1.-m.rough),F0)-F0)*pow(1.-NoV,5.); float sF = max(Fv.x,max(Fv.y,Fv.z)); vec3 dA = m.alb*(1.-m.metal); float sD = max(dA.x,max(dA.y,dA.z)); float pS = m.metal>.5? 1. : clamp(sF*2.2/(sF*2.2+sD+1e-4), .25, .8);
    vec3 dir, wt; bool isS = rnd(4)<pS; vec2 u = vec2(rnd(5),rnd(6));
    if(isS){ vec3 Vl = toLocal(N,V); vec3 Vh = normalize(vec3(a*Vl.x,a*Vl.y,Vl.z)); float ph = TAU*u.x, z = (1.-u.y)*(1.+Vh.z)-Vh.z, st = sqrt(clamp(1.-z*z,0.,1.)); vec3 h = normalize(vec3(a*(st*cos(ph)+Vh.x), a*(st*sin(ph)+Vh.y), max(z+Vh.z,1e-4))); vec3 Ll = reflect(-Vl,h); dir = onb(N,Ll); float nl = max(Ll.z,0.); float g1l = 2.*nl/(nl+sqrt(a*a+(1.-a*a)*nl*nl)+1e-5); wt = (F0+(1.-F0)*pow(1.-max(dot(Vl,h),0.),5.))*g1l/pS; if(Ll.z<=0.) wt = vec3(0.); }
    else { float ph = TAU*u.x, s = sqrt(u.y); dir = onb(N, vec3(cos(ph)*s, sin(ph)*s, sqrt(1.-u.y))); wt = dA*(1.-Fv)/(1.-pS); }
    if(max(wt.x,max(wt.y,wt.z))>.001){ Hit h; h.t = 90.; vec3 Lr; if(meet(Po, dir, h, false)) { Lr = shadeHit(h, Po, dir); if(isS) Lr += marchDim(Po, dir, h.t, rnd(8)); }
      else { if(dir.y<0.){ vec3 q = Po+dir*((FLOORY-Po.y)/dir.y); float under = smoothstep(3.6,1.0,abs(q.z))*smoothstep(15.,12.,abs(q.x)); Lr = ground(q)*(ambient(vec3(0,1,0))*1.6+KEY*.42*(1.-under))*(1.-.6*under); Lr = mix(Lr, fogCol(dir), 1.-exp(-length(q-Po)*.012)); } else Lr = sky(dir, isS); if(isS) Lr += marchDim(Po, dir, 30., rnd(8)); }
      col += min(wt*Lr, vec3(10.)); }
  } else { col = backdrop(ro, rd); }

  // air between us and the surface
  float fd = surf? T : 60.; if(surf){ float f = 1.-exp(-max(fd-16.,0.)*.0062); col = mix(col, fogCol(rd), f); }
  { float tm = min(T, 95.); vec3 e = vec3(0.); float tr = 1.; for(int i=0;i<2;i++){ float t = tm*(float(i)+rnd(9))*.5; vec3 p = ro+rd*t; if(p.y>FLOORY && p.y<6.){ float d = mist(p)*.075*tm*.5; float s = 1.-exp(-d); e += tr*s*fogCol(rd)*1.05; tr *= 1.-s; } } col = col*tr + e; }
  if(uHeat>0.){ // hot exhaust leaving the stack: thin, lit from behind
    vec3 inv = 1./(rd+1e-7), a = (vec3(8.,12.9,-6.)-ro)*inv, b = (vec3(27.,34.,6.)-ro)*inv, mn = min(a,b), mx = max(a,b); float t0 = max(max(mn.x,mn.y),max(mn.z,0.)), t1 = min(min(mx.x,mx.y),min(mx.z,T)); if(t1>t0){ float dt = (t1-t0)/4., tr = 1.; vec3 e = vec3(0.); for(int i=0;i<4;i++){ vec3 p = ro+rd*(t0+dt*(float(i)+rnd(10))); float d = plume(p)*uHeat; float s = 1.-exp(-d*dt*.50); e += tr*s*mix(vec3(1.25,.66,.38), vec3(.80,.66,.62), smoothstep(13.,21.,p.y)); tr *= 1.-s; } col = col*tr+e; }
  }
  col += marchFire(ro, rd, T, rnd(11));
  if(any(isnan(col))||any(isinf(col))) col = vec3(0.);
  o = vec4(col, 1.); oN = vec4(surf? N : vec3(0.), surf? log(1.+T) : 6.); }`;

// flow ribbons: thin lit streaks along the gas path
export const FLOW_VS = /* glsl */`#version 300 es
precision highp float; layout(location=0) in vec3 a; layout(location=1) in vec3 b; layout(location=2) in vec4 col; layout(location=3) in vec2 wv; // width, side
uniform mat4 vp; uniform vec3 camP; out vec4 c; out float s;
void main(){ vec3 t = normalize(b), v = normalize(a-camP), n = normalize(cross(t,v)); vec3 p = a + n*wv.x*wv.y; s = wv.y; c = col; gl_Position = vp*vec4(p,1.); }`;
export const FLOW_FS = /* glsl */`#version 300 es
precision highp float; in vec4 c; in float s; out vec4 o; void main(){ float f = 1.-s*s; o = vec4(c.rgb*c.a*f*f, 0.); }`;

export const DOWN_FS = /* glsl */`#version 300 es
precision highp float; uniform sampler2D t; uniform vec2 px; uniform float thr, scale; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy*px; vec3 c = vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ float w = (i==0?2.:1.)*(j==0?2.:1.)/16.; vec3 s = texture(t, uv+vec2(i,j)*px*.5).rgb*scale; if(thr>0.){ float l = max(s.r,max(s.g,s.b)); s *= smoothstep(thr, thr*3., l); s = min(s, vec3(9.)); } c += s*w; } o = vec4(c,1.); }`;
export const UP_FS = /* glsl */`#version 300 es
precision highp float; uniform sampler2D t, hi; uniform vec2 px; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy*px; vec2 q = 1./vec2(textureSize(t,0)); vec3 c = vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) c += texture(t, uv+vec2(i,j)*q).rgb*((i==0?2.:1.)*(j==0?2.:1.)/16.); o = vec4(c*.8+texture(hi,uv).rgb,1.); }`;
export const DENOISE_FS = /* glsl */`#version 300 es
precision highp float; uniform sampler2D t, gN; uniform float step_, scale, ns; out vec4 o; // edge-aware blur: only evens out grain inside one surface
void main(){ ivec2 p = ivec2(gl_FragCoord.xy), sz = textureSize(t,0); vec3 c0 = texelFetch(t,p,0).rgb*scale; vec4 n0 = texelFetch(gN,p,0)*ns; float l0 = dot(c0, vec3(.3,.6,.1)); vec3 s = vec3(0.); float W = 0.;
  for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){ ivec2 q = clamp(p+ivec2(i,j)*int(step_), ivec2(0), sz-1); vec3 c = texelFetch(t,q,0).rgb*scale; vec4 n = texelFetch(gN,q,0)*ns; float l = dot(c, vec3(.3,.6,.1)); vec4 d = n-n0; float w = exp(-float(i*i+j*j)*.28 - dot(d.xyz,d.xyz)*42. - abs(d.w)*26. - abs(l-l0)/(.03+.13*l0)); s += c*w; W += w; }
  o = vec4(s/W, 1.); }`;
export const POST_FS = /* glsl */`#version 300 es
precision highp float; uniform sampler2D t, bl, gP; uniform vec2 res; uniform float expo, time, uHeat, vig; uniform mat4 vp; out vec4 o;
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx)*.1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
vec3 agx(vec3 v){ const mat3 A = mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
  v = A*v; v = clamp(log2(max(v,1e-6)), -12.47393, 4.026069); v = (v+12.47393)/(4.026069+12.47393); vec3 x2=v*v, x4=x2*x2; v = 15.5*x4*x2 - 40.14*x4*v + 31.96*x4 - 6.868*x2*v + .4298*x2 + .1191*v - .00232;
  float l = dot(v, vec3(.2126,.7152,.0722)); v = pow(max(v,0.), vec3(1.38)); l = dot(v, vec3(.2126,.7152,.0722)); v = l + 1.22*(v-l); const mat3 B = mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return clamp(B*v,0.,1.); }
void main(){ vec2 uv = gl_FragCoord.xy/res; // heat shimmer above the stack mouth
  vec2 d = vec2(0.); if(uHeat>0.){ vec4 a = vp*vec4(11.2,14.1,0.,1.), b = vp*vec4(12.9,20.,0.,1.); if(a.w>0.&&b.w>0.){ vec2 p = a.xy/a.w*.5+.5, q = b.xy/b.w*.5+.5; vec2 e = q-p; float h = clamp(dot(uv-p,e)/max(dot(e,e),1e-5),0.,1.4); float w = .10/ max(a.w*.05,.3); float m = smoothstep(w*(1.+h), 0., length((uv-p-e*h)*vec2(res.x/res.y,1.)))*smoothstep(0.,.08,h)*smoothstep(1.4,.5,h); vec2 k = uv*vec2(res.x/res.y,1.)*a.w*1.6; d = (vec2(noise(k*vec2(1.6,1.)-vec2(0.,time*5.)), noise(k*vec2(1.6,1.)+vec2(9.,-time*5.)))-.5)*m*.011*uHeat; } }
  vec3 c = texture(t, uv+d).rgb; c += texture(bl, uv+d).rgb*.075; vec2 q = uv-.5; c *= 1.-vig*dot(q,q)*1.5; c = agx(c*expo); c = pow(c, vec3(1.0)); c += (hash(gl_FragCoord.xy+time)-.5)/255.; o = vec4(c,1.); }`;
