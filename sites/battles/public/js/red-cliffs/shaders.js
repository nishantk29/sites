// The sky, the water and the banks of the night river, and the program that draws every solid thing (ships, crews,
// tents, horses, the cliff, the marsh's trees). soft.js holds what has no hard edge; limbs.js how the figures move.
import { LIMBS_VS, FIGURE_FS } from './limbs.js';

export const LIGHTS = 24;

export const HEAD = `#version 300 es
precision highp float;
uniform float time; uniform vec4 lights[${LIGHTS}]; uniform vec2 wind; uniform float dawn;
uniform vec3 moon;
#define MOON moon
const vec3 FIRE=vec3(1.,.36,.07);
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return noise(p)*.55+noise(p*2.1+7.)*.3+noise(p*4.3+3.)*.15; }
`;

export const ENV_VS = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

export const ENV_FS = HEAD + `
uniform mat4 inv; uniform vec2 res; uniform float blaze; uniform float half_;
out vec4 o;
vec3 sky(vec3 d){
  float h=max(d.y,0.), a=atan(d.x,-d.z), north=.55+.45*cos(a+.15);
  // Night: plum at the horizon, deep blue overhead. By the last step it is a wet grey morning.
  vec3 c=mix(vec3(.36,.24,.34), vec3(.1,.14,.3), smoothstep(0.,.32,h));
  c=mix(c, vec3(.045,.065,.16), smoothstep(.3,.9,h));
  c=mix(c, mix(vec3(.62,.6,.56), vec3(.36,.39,.44), smoothstep(0.,.5,h)), dawn);
  c+=vec3(.6,.15,.03)*blaze*north*exp(-h*9.);
  float m=dot(d,MOON), night=1.-dawn;
  if(h>.02){ vec2 g=vec2(a*130., h*210.), cell=floor(g); float s=step(.984,hash(cell))*smoothstep(.2,.0,length(fract(g)-.3-.4*vec2(hash(cell+3.),hash(cell+5.))));
    c+=s*(.4+.9*hash(cell+9.))*(.7+.3*sin(time*2.+hash(cell)*40.))*smoothstep(.02,.12,h)*(1.-blaze*.6)*night; }
  // The moon, big and low, with its seas, a ring of haze, and a wide wash of light.
  float disc=smoothstep(.99874,.99892,m);
  vec3 face=vec3(1.,.86,.58)*(.86+.2*noise(d.xy*70.)-.16*smoothstep(.5,.7,noise(d.xy*38.+3.)));
  c+=(vec3(1.,.8,.5)*(pow(max(m,0.),260.)*.3+pow(max(m,0.),28.)*.2+pow(max(m,0.),5.)*.06))*night;
  c=mix(c, face, disc*night);
  // Bands of cloud lying along the horizon: dark against the moon, gold where its light catches their edges.
  float band=fbm(vec2(a*2.3+time*.006, h*30.+noise(vec2(a*5.,1.))*2.))*smoothstep(.0,.05,h)*smoothstep(.42,.1,h);
  float cl=smoothstep(.36,.62,band);
  vec3 cloud=mix(vec3(.09,.1,.19), vec3(.95,.7,.42), pow(max(m,0.),30.)*.75*(1.-cl*.6))+vec3(.75,.2,.05)*blaze*north*(.25+.5*(1.-cl));
  c=mix(c, mix(cloud, vec3(.5,.5,.52), dawn), cl*.82);
  // Three ranges of hills, each paler than the one in front, with mist lying between them.
  float r3=.05+.085*fbm(vec2(a*1.7+9.,1.)), r2=.028+.07*fbm(vec2(a*3.1+2.,2.)), r1=.008+.05*fbm(vec2(a*5.+4.,3.))*(.6+.4*noise(vec2(a*23.,0.)));
  vec3 hill=mix(vec3(.13,.16,.33), vec3(.4,.42,.46), dawn);
  float moonside=pow(max(m,0.),6.);
  if(d.y<r3) c=mix(c, hill*1.35+vec3(.3,.2,.1)*moonside, .55);
  if(d.y<r2) c=mix(hill*1.05, hill*1.5, smoothstep(r2-.045,r2,h)*.5)+vec3(.22,.06,.02)*blaze*north+vec3(.2,.14,.08)*moonside*smoothstep(r2-.012,r2,h);
  if(d.y<r1){ float ridge=noise(vec2(a*90.+noise(vec2(h*60.,a*9.))*2.,h*14.));
    c=hill*(.5+.22*ridge)+vec3(.1,.1,.16)*smoothstep(r1-.012,r1,h)*(1.-dawn);
    c+=vec3(.5,.1,.03)*blaze*(.35+.65*ridge)*north*.5; }
  // Mist where the hills meet the river.
  c=mix(c, mix(vec3(.2,.2,.34), vec3(.6,.6,.6), dawn)+vec3(.4,.1,.03)*blaze*north, smoothstep(.03,.0,h)*.6);
  return c;
}
void main(){
  vec2 n=gl_FragCoord.xy/res*2.-1.;
  vec4 a=inv*vec4(n,-1.,1.), b=inv*vec4(n,1.,1.);
  vec3 eye=a.xyz/a.w, d=normalize(b.xyz/b.w-eye);
  if(d.y>-.0015){ o=vec4(sky(d),1.); return; }
  float dist=-eye.y/d.y; vec3 p=eye+d*dist;
  float across=abs(p.z-2.5*sin(p.x/28.))+1.4*(noise(p.xz*.16)-.5)+.5*noise(p.xz*.7);
  vec3 c; float night=1.-dawn;
  if(across<half_){
    // Water: swells and two sizes of ripple, running with the wind and the current.
    vec2 q=p.xz;
    float fade=1./(1.+dist*.012);
    vec2 g=vec2(cos(q.x*.34+time*1.1+q.y*.21)*.018, cos(q.y*.62-time*1.4+q.x*.13)*.032);
    g+=(vec2(noise(q*vec2(.55,1.5)+vec2(time*.5,-time*.9)), noise(q*vec2(.6,1.7)+vec2(9.-time*.4,-time*1.1)))-.5)*vec2(.05,.16)*fade;
    g+=(vec2(noise(q*4.+time*1.7), noise(q*4.3-time*1.9))-.5)*vec2(.03,.07)*fade;
    g+=(vec2(noise(q*13.+time*2.3), noise(q*12.-time*2.1))-.5)*vec2(.02,.04)*fade*fade;
    vec3 N=normalize(vec3(-g.x,1.,-g.y)), r=reflect(d,N); r.y=abs(r.y)+.002;
    float fres=.2+.8*pow(1.-max(dot(-d,N),0.),4.);
    c=mix(vec3(.03,.05,.11)+vec3(.035,.06,.12)*smoothstep(30.,160.,dist), vec3(.2,.23,.24), dawn)+sky(normalize(r))*min(fres*1.7,1.);
    // The moon's road on the water: a soft gold wash, and broken coins of light where a ripple faces it.
    float mr=max(dot(r,MOON),0.), coin=smoothstep(.55,.8,noise(q*vec2(2.2,5.)+vec2(time*.7,-time*1.3)));
    c+=vec3(1.,.78,.42)*(pow(mr,300.)*1.6*(.3+coin)+pow(mr,40.)*.3*coin+pow(mr,9.)*.05)*night;
    for(int i=0;i<${LIGHTS};i++){ float pw=lights[i].w; if(pw<=0.) continue;
      vec3 l=lights[i].xyz-p; float len=length(l); l/=len;
      float s=max(dot(r,l),0.);
      c+=FIRE*pw*(pow(s,160.)*1.+pow(s,18.)*.1)/(1.+len*.012);
      c+=vec3(.7,.17,.03)*pw*.13/(1.+len*len*.02); }
    // Shallows: paler water and a line of foam where it meets the mud.
    c+=vec3(.08,.07,.09)*smoothstep(half_-1.6,half_,across)*(.4+noise(q*2.5+vec2(time,0.)));
  } else {
    float grain=fbm(p.xz*.23), reed=noise(p.xz*vec2(5.,1.6)), wet=smoothstep(.5,.62,fbm(p.xz*.11+4.));
    c=mix(vec3(.08,.085,.14), vec3(.2,.21,.17), dawn)*(.7+1.1*grain)+vec3(.03,.045,.03)*reed*reed*(1.+2.*dawn);
    c+=vec3(.06,.05,.06)*smoothstep(half_+1.6,half_,across);
    // The road to Huarong: trodden mud through the marsh, with ruts and standing water that holds the sky.
    float road=abs((p.x+49.)*.6-(p.z+54.5)*.8), on=smoothstep(3.2,1.6,road)*smoothstep(-22.,-30.,p.z);
    vec3 mud=mix(vec3(.1,.075,.07), vec3(.17,.125,.09), dawn)*(.7+.6*noise(p.xz*vec2(1.2,3.)))*(1.-.35*smoothstep(.3,.0,abs(fract(road*1.4)-.5)));
    c=mix(c, mud, on);
    float pool=max(wet*(1.-on)*step(p.z,-18.), on*smoothstep(.6,.75,noise(p.xz*.9)));
    c=mix(c, sky(normalize(vec3(d.x,.3,d.z)))*.8+.02, pool*.8);
    for(int i=0;i<${LIGHTS};i++){ float pw=lights[i].w; if(pw<=0.) continue;
      vec3 l=lights[i].xyz-p; c+=FIRE*pw*(.03+.08*grain)*4./(1.+dot(l,l)*.022); }
  }
  c=mix(c, sky(normalize(vec3(d.x,.012,d.z))), smoothstep(70.,330.,dist));
  o=vec4(c,1.);
}`;

// Every solid thing is one shape drawn many times. A vertex carries its place, its facing and a material number; the
// material also says how the part moves: sails belly, banners stream downwind, oars pull, masts fall, limbs swing.
export const MESH_VS = HEAD + `
layout(location=0) in vec3 p; layout(location=1) in vec3 nrm; layout(location=2) in float mat;
layout(location=3) in vec4 at; layout(location=4) in vec4 ysk; layout(location=5) in vec4 fx; layout(location=6) in vec4 ex;
uniform mat4 vp; uniform float mirror;
out vec3 vN; out vec3 vW; out vec3 vL; flat out float vM; flat out float vK; flat out vec4 vF; flat out vec4 vE; flat out vec2 vO;
vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(v.x*c-v.y*s, v.x*s+v.y*c); }
${LIMBS_VS}
void main(){
  float yaw=ysk.x, size=ysk.y, c=cos(yaw), s=sin(yaw), phase=at.w, way=ysk.w, roll=fx.y;
  int m=int(mat+.5), k=int(ysk.z+.5);
  vec3 q=p, n=nrm, L=p; vec2 own=vec2(fract(phase*7.31+ex.y*3.7), fract(phase*3.17+ex.y*9.1));
  if(m==5){ // an oar: its normal slot holds the thole pin it turns on. All pull together, lift, and swing back.
    vec3 pin=nrm; float st=time*2.6+phase, side=sign(pin.z);
    vec3 r=q-pin; r.xz=rot(r.xz, side*sin(st)*.42*way); r.y+=abs(r.z)*(.5*max(cos(st),0.)*way-.07); r*=mix(.12,1.,min(way*8.,1.));
    q=pin+r; n=vec3(0.,1.,0.);
  }
  if(m==13&&k<2&&fract(phase*5.3)>.4) q*=0.; // not every ship flies a pennant
  if(m==3||m==13){ // cloth on a pole: its normal slot holds the pole, how far up the cloth, and its length. It streams
    // the way the wind blows, whichever way the ship lies, and a wave runs down it.
    float fl=q.x-nrm.x, a=time*4.4-fl*23.+phase*3.+nrm.y, wz=sin(a)*fl*.36+sin(time*1.3+phase)*fl*.2, dz=cos(a)*-23.*fl*.36+sin(a)*.36;
    vec2 lw=normalize(vec2(c*wind.x+s*wind.y, -s*wind.x+c*wind.y)+vec2(.001,0.));
    q.xz=vec2(nrm.x,q.z)+fl*lw+wz*vec2(-lw.y,lw.x); q.y+=sin(a*.6+1.)*fl*.1-fl*fl*.9;
    n=normalize(vec3(-lw.y-dz*lw.x*.35, .15, lw.x-dz*lw.y*.35)); L=vec3(fl/nrm.z, nrm.y, 0.);
  }
  if(m==1||m==12||m==13){ // mast, sail and masthead pennant: the sail bellies and flaps, furls when moored, and falls when burnt through
    float furl=fx.w, fall=ex.x;
    if(m==1){ q.y=mix(q.y, .3+(q.y-.3)*.16, furl);
      float belly=sin(3.14159*clamp((q.y-.3)/.6,0.,1.))*(1.-furl);
      q.x+=belly*(.07+.025*sin(time*2.3+phase+q.y*9.)+.02*sin(time*5.1+q.y*17.+phase)*way); }
    q.xy=vec2(.2,.1)+rot(q.xy-vec2(.2,.1), -fall*1.35); q.y-=fall*.04; n.xy=rot(n.xy,-fall*1.35);
  }
  // Huang Gai's load: the heap grows on the deck as the ships are filled, and its cloth slides off when they are lit.
  if(m==7||m==8){ q.y=.08+(q.y-.08)*ex.z; q*=step(.02,ex.z); }
  if(m==8){ float off=smoothstep(0.,.3,fx.x); q.z+=off*.5; q.y*=1.-off; q.xz*=1.-off*.5; }
  if(m==48||m==49){ float flap=sin(time*10.+phase*7.)*.9*way+.5*(1.-way); q.yz=rot(q.yz, (m==48?1.:-1.)*flap*step(.001,abs(q.z))); q.z*=mix(.3,1.,way); }
  bool isman=(m>=20&&m<30)||(m>=50&&m<60), ishorse=(m>=30&&m<40)||(m>=60&&m<68);
  if(isman){ man(q,n,m,k,int(ex.z+.5),ex.w,fx.y,phase,own); if(int(ex.z+.5)==5) roll=0.; }
  if(ishorse) horse(q,n,m,int(ex.z+.5),ex.w,way,phase);
  float cr=cos(roll), sr=sin(roll);
  q=vec3(q.x, q.y*cr-q.z*sr, q.y*sr+q.z*cr); n=vec3(n.x, n.y*cr-n.z*sr, n.y*sr+n.z*cr);
  if(k<3||k==8){ float cp=cos(fx.z), sp=sin(fx.z); q=vec3(q.x*cp-q.y*sp, q.x*sp+q.y*cp, q.z); n=vec3(n.x*cp-n.y*sp, n.x*sp+n.y*cp, n.z); }
  mat3 turn=mat3(c,0.,s, 0.,1.,0., -s,0.,c);
  vec3 w=turn*q*size+at.xyz;
  vL=L; vN=turn*n; vO=own;
  if(mirror<0.){ w.y=-w.y; w.x+=sin(w.y*7.+time*2.6+w.z*2.)*.05*(1.+max(-w.y,0.)); }
  vW=w; vM=mat; vK=ysk.z; vF=fx; vE=ex; gl_Position=vp*vec4(w,1.);
}`;

export const MESH_FS = HEAD + `
in vec3 vN; in vec3 vW; in vec3 vL; flat in float vM; flat in float vK; flat in vec4 vF; flat in vec4 vE; flat in vec2 vO;
uniform vec3 eye; uniform float mirror;
out vec4 o;
${FIGURE_FS}
void main(){
  if(mirror<0.&&vW.y>0.) discard;
  if(mirror>0.&&vW.y<-.02) discard;
  vec3 N=normalize(vN), V=normalize(eye-vW); if(dot(N,V)<0.) N=-N;
  int k=int(vK+.5), m=int(vM+.5);
  // Cao Cao's ships are indigo lacquer, the allies' ochre and brown; both are trimmed with gold. Vermilion is kept for
  // the cloths on Huang Gai's ships and for the fire.
  bool cao=k==0||k==4||k==7; float load=k==2?vE.z:0.;
  vec3 gold=vec3(.92,.64,.2), red=vec3(.66,.07,.03), side=cao?vec3(.13,.17,.52):vec3(.62,.33,.075);
  vec3 base=vec3(.07,.05,.05); float gild=0., glow=0., burn=vF.x, ember=0.;
  if(m==0){ // hull planks: lacquered strakes, a bright wale and a gold line under the rail
    float strake=smoothstep(.0,.12,abs(fract(vL.y*42.)-.5))*.5+.5, butt=step(.04,abs(fract(vL.x*7.+floor(vL.y*42.)*.37)-.5)), grain=noise(vL.xy*vec2(30.,90.));
    base=(cao?mix(vec3(.03,.045,.13), vec3(.065,.09,.25), grain):mix(vec3(.2,.11,.045), vec3(.36,.2,.075), grain))*strake*(.75+.25*butt);
    base=mix(base, cao?vec3(.16,.22,.62):vec3(.8,.47,.12), step(.058,vL.y)*step(vL.y,.074)); gild=step(.082,vL.y)*step(vL.y,.092);
    ember=(1.-strake)*1.6+.5*smoothstep(.55,.8,noise(vL.xy*vec2(14.,40.)+time*.3));
  } else if(m==1){ // the sail: battened matting. Fire takes it from the edges inwards and leaves a glowing rim.
    base=mix(cao?vec3(.07,.085,.24):vec3(.5,.3,.09), red, load); float bat=step(.84,fract(vL.y*10.)); base*=1.-bat*.55; base*=.8+.3*noise(vL.zy*vec2(40.,14.));
    float edge=min(1.-abs(vL.z)/.2, min(vL.y-.28,.92-vL.y)*2.6), eat=max(burn*.75, vE.x*1.6)-edge-(fbm(vL.zy*vec2(11.,8.)+vE.y*9.)-.5)*.7;
    if(eat>.12) discard;
    ember=smoothstep(-.12,.12,eat)*3.; base=mix(base, vec3(.02,.012,.01), smoothstep(-.4,.1,eat));
  } else if(m==2){ base=(cao?vec3(.13,.11,.12):vec3(.25,.16,.08))*(.8+.3*step(.1,fract(vL.z*26.))); }
  else if(m==3||m==13){ // cloth in the side's colour with a border
    base=side*(.8+.3*noise(vL.xy*vec2(9.,5.))); float edge=max(abs(vL.y-.5)*2., vL.x);
    if(edge>.8){ if(cao) gild=.95; else base=vec3(.22,.1,.04); } else if(abs(vL.y-.5)<.09&&vL.x>.25&&vL.x<.6) gild=cao?0.:.9;
    if(m==13&&k==2) base=mix(base, red*1.4, load);
  } else if(m==4){ // a fighting deck's wall: lacquered boards, a gold rail, and the top cut into merlons
    base=cao?side*.62:vec3(.34,.17,.05); base=mix(base, base*.8, step(.5,fract(vL.x*11.+vL.z*11.))); gild=step(.8,fract(vL.y*17.))*(cao?.8:.38);
  } else if(m==15){ if(fract(vL.x*24.+vL.z*24.)>.55) discard; base=side*.5; }
  else if(m==6){ base=vec3(.9,.45,.1); glow=1.; }
  else if(m==7){ base=vec3(.42,.33,.14)*(.6+.6*noise(vL.xz*vec2(60.,14.))); }
  else if(m==8){ base=red*(.8+.35*noise(vL.xz*30.))*(.75+.25*step(.5,fract(vL.x*5.))); }
  else if(m==9){ base=vL.y>.255?vec3(.6,.5,.34):side*.8; gild=step(.8,fract(vL.y*30.)); }
  else if(m==10){ base=mix(vec3(.2,.13,.09), vec3(.3,.2,.12), noise(vL.xz*vec2(18.,60.)))*(.7+.3*step(.12,fract(vL.x*9.))); if(cao) base=base.bgr*.9; }
  else if(m==12||m==16||m==47){ base=m==47?vec3(.1,.075,.055)*(.8+.4*noise(vW.xy*9.)):vec3(.17,.1,.06); }
  else if(m==14){ // a tent: hemp cloth in panels, a dark door, the pole's cap
    float a=atan(vL.z,vL.x); base=(k==3?vec3(.4,.34,.26):vec3(.3,.3,.28))*(.8+.25*step(.5,fract(a*1.91)))*(.85+.3*noise(vL.xz*20.+vL.y*9.));
    if(abs(a)<.28&&vL.y<.34) base=vec3(.03,.025,.03); if(vL.y>.66) base=side*.6; }
  else if(m==40){ if(distance(eye,vW)<5.) discard; // the Red Cliffs: standing rock, streaked down its faces, split by cracks and beds
    float u=vW.x+vW.z*.6, y=vW.y, cx=u*.42+noise(vec2(u*.9,y*.09))*.3, col=floor(cx);
    float joint=smoothstep(.07,.0,abs(fract(cx)-.5))*step(.45,hash(vec2(col,3.)))*(.5+noise(vec2(u,y*.7)));   // upright joints between columns of rock
    float by=y*.24+noise(vec2(u*.15,y*.2))*.8+hash(vec2(col,9.))*3., bed=smoothstep(.03,.0,abs(fract(by)-.5))*.4*noise(vec2(u*.8,y)); // beds, stepped from column to column
    float tone=hash(vec2(col,floor(by))), streak=noise(vec2(u*2.6, y*.2));          // each block its own tone; stains run down
    base=mix(vec3(.075,.03,.025), vec3(.2,.075,.05), tone*.25+streak*.75); base=mix(base, vec3(.12,.1,.095), noise(vec2(u*.4,y*.6))*.45);
    base*=(1.-max(joint,bed)*.75)*(.5+.5*smoothstep(0.,3.5,y))*(.8+.3*noise(vec2(u,y)*4.));
    base=mix(base, vec3(.045,.06,.04)*(.6+.8*noise(vW.xz*4.)), smoothstep(.45,.8,N.y));
    // lanterns of the allied camp at its foot
    float lx=abs(fract((vW.x+8.)/6.)-.5)*6., lit=step(-11.,vW.x)*step(vW.x,49.)*(1.-dawn);
    base+=base*vec3(2.,.95,.35)*lit/(1.+lx*lx*.6+y*y*.4); }
  else if(m==42){ base=vec3(.05,.06,.08)*(.4+1.2*fbm(vW.xz*.18)); }
  else if(m==41){ base=mix(vec3(.1,.13,.08), vec3(.25,.25,.15), dawn*.7)*(.6+.8*noise(vW.xz*3.))*(.6+vL.y); }
  else if(m==43){ base=vec3(.025,.05,.04)*(.6+.9*noise(vW.xy*5.)); }
  else if(m==44){ base=vec3(.08,.045,.04)*(.5+noise(vW.xz*2.5)); }
  else if(m==45){ base=vec3(.2,.11,.09); glow=-.55; }
  else if(m==46){ base=mix(vec3(.09,.08,.09), vec3(.2,.18,.16), dawn)*(.7+.5*noise(vW.xy*7.)); }
  else if(m==48||m==49){ base=vec3(.02,.02,.03); }
  else base=figure(m,k,vO,vE.y,gild);
  base=mix(base,gold,gild);
  base=mix(base,vec3(.012,.008,.008),clamp(burn,0.,1.)*.85);
  float moonl=max(dot(N,MOON),0.), rim=pow(1.-max(dot(N,V),0.),3.), night=1.-dawn;
  vec3 amb=mix(vec3(.5,.6,1.), vec3(1.,1.,1.), dawn)*(1.25+.8*max(N.y,0.)+dawn*.35);
  vec3 c=base*(amb+vec3(1.1,.95,.8)*moonl*(m>=40&&m<46?.7:2.)*night)+vec3(.2,.23,.38)*(rim*1.1+moonl*.14)*night*(m>=40?.5:1.)+gold*gild*.3;
  if(glow<0.) c+=vec3(.5,.5,.62)*-glow*night;
  for(int i=0;i<${LIGHTS};i++){ float pw=lights[i].w; if(pw<=0.) continue;
    vec3 l=lights[i].xyz-vW; float d2=dot(l,l); l*=inversesqrt(d2+.01);
    c+=(base*1.5+.014)*FIRE*pw*max(dot(N,l)*.75+.25,0.)*3.4/(1.+d2*(m>=40&&m<46?.006:.02)); }
  if(k<3&&m!=6){ // lantern light on her own decks, and the fire eating her: seams and scorched patches glow from inside
    c+=base*vec3(1.4,.6,.2)*vE.w*smoothstep(.5,.1,vL.y)*(cao?1.:.25);
    if(burn>0.){ float f=fbm(vec2(vL.x*9.+vL.z*7., vL.y*7.-time*2.2));
      c+=mix(vec3(1.,.16,.01), vec3(1.,.7,.22), f)*(smoothstep(.5,.85,f+vL.y*.2)+ember*(.45+.4*f))*burn*(1.-burn*.35)*1.5; } }
  if(k==3){ c+=vec3(.6,.28,.07)*vE.w*(.8+.2*sin(time*5.+vW.x*3.))*step(.02,vL.y)*(1.-vL.y*1.1);
    if(burn>0.){ float f=fbm(vec2(vL.x*9.+vL.z*7., vL.y*7.-time*3.2)); c+=vec3(1.,.4,.06)*smoothstep(.5,.8,f)*burn*2.*(1.-dawn); } }
  if(glow>0.) c+=vec3(1.,.6,.2)*glow*(1.6+.3*sin(time*3.+vW.x*5.))*(1.-clamp(burn*3.,0.,1.));
  c=c/(1.+c*.3);
  if(mirror<0.){ float a=.5/(1.+max(-vW.y,0.)*.9); o=vec4(c*a,a); } else o=vec4(c,1.);
}`;
