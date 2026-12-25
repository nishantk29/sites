// The four shaders of the night river (night.js draws with them). One paints sky, moon, hills, water and banks; one the
// solid things (ships, crews, tents, horses, the cliff); one what has no hard edge (flame, smoke, lantern light, wakes,
// mist, rain); the last closes the night in a little at the picture's edges.
export const LIGHTS = 24;

export const HEAD = `#version 300 es
precision highp float;
uniform float time; uniform vec4 lights[${LIGHTS}]; uniform vec2 wind; uniform float dawn;
const vec3 MOON=normalize(vec3(.4,.085,-.9)), FIRE=vec3(1.,.36,.07);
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
      c+=vec3(.7,.17,.03)*pw*.2/(1.+len*len*.02); }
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
// material also says how the part moves: sails belly, banners fly, oars pull, masts fall, limbs swing.
export const MESH_VS = HEAD + `
layout(location=0) in vec3 p; layout(location=1) in vec3 nrm; layout(location=2) in float mat;
layout(location=3) in vec4 at; layout(location=4) in vec4 ysk; layout(location=5) in vec4 fx; layout(location=6) in vec4 ex;
uniform mat4 vp; uniform float mirror;
out vec3 vN; out vec3 vW; out vec3 vL; flat out float vM; flat out float vK; flat out vec4 vF; flat out vec4 vE;
vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(v.x*c-v.y*s, v.x*s+v.y*c); }
void main(){
  float yaw=ysk.x, size=ysk.y, c=cos(yaw), s=sin(yaw), phase=at.w, way=ysk.w;
  int m=int(mat+.5), k=int(ysk.z+.5);
  vec3 q=p, n=nrm;
  if(m==5){ // an oar: its normal slot holds the thole pin it turns on. All pull together, lift, and swing back.
    vec3 pin=nrm; float st=time*2.6+phase, side=sign(pin.z);
    vec3 r=q-pin; r.xz=rot(r.xz, side*sin(st)*.42*way); r.y+=abs(r.z)*(.5*max(cos(st),0.)*way-.07); r*=mix(.12,1.,min(way*8.,1.));
    q=pin+r; n=vec3(0.,1.,0.);
  }
  if(m==1||m==12||m==13){ // mast, sail and masthead banner: the sail bellies and flaps, furls when moored, and falls when burnt through
    float furl=fx.w, fall=ex.x;
    if(m==1){ q.y=mix(q.y, .3+(q.y-.3)*.16, furl);
      float belly=sin(3.14159*clamp((q.y-.3)/.6,0.,1.))*(1.-furl);
      float off=belly*(.07+.025*sin(time*2.3+phase+q.y*9.)+.02*sin(time*5.1+q.y*17.+phase)*way);
      q.x+=off; }
    if(m==13){ float fl=max(q.x-.2,0.); q.z+=sin(time*6.-fl*26.+phase)*fl*.5; q.y+=sin(time*4.3-fl*19.+phase)*fl*.2; }
    q.xy=vec2(.2,.1)+rot(q.xy-vec2(.2,.1), -fall*1.35); q.y-=fall*.04; n.xy=rot(n.xy,-fall*1.35);
  }
  if(m==3){ float fl=max(q.x-nrm.x,0.); q.z+=sin(time*6.5-fl*30.+phase*3.)*fl*.45; q.y+=sin(time*4.-fl*20.+phase)*fl*.15; n=vec3(0.,0.,1.); }
  if(m==8){ float off=smoothstep(0.,.3,fx.x); q.z+=off*.5; q.y*=1.-off; q.xz*=1.-off*.5; }
  if(m>=20&&m<30){ // a man, facing +x. ex.z is what he is doing: 0 standing guard, 1 walking, 2 rowing, 3 beating a drum,
    // 4 carrying a bundle, 5 lying down, 6 in the water, 7 running. ex.w is how far through his stride he is.
    int pose=int(ex.z+.5); float st=ex.w, sw=sin(st), go=pose==1?.5:pose==7?.95:pose==4?.4:0.;
    if(m==20||m==21){ float sg=m==20?1.:-1.; q.xy=vec2(0.,.42)+rot(q.xy-vec2(0.,.42), sg*sw*go); if(pose==6) q.xy=vec2(0.,.42)+rot(q.xy-vec2(0.,.42), 1.2+sg*sw*.3); }
    if(m==25||m==26){ float sg=m==25?-1.:1., ang=sg*sw*go*.8;
      if(pose==0&&m==26) ang=.25;
      if(pose==2) ang=1.25+.5*sin(time*2.6+phase);
      if(pose==3) ang=1.5+1.1*max(sg*sin(time*9.+phase),-.2);
      if(pose==4) ang=2.6;
      if(pose==6) ang=1.6+1.3*sin(time*4.+phase+sg*1.5);
      if(pose==7) ang=sg*sw*1.1+(m==25?2.2*step(.5,fract(phase)):0.);
      q.xy=vec2(0.,.72)+rot(q.xy-vec2(0.,.72), ang); }
    if(m==27&&(pose>=2)) q*=0.;
    if(m==28&&pose!=4) q*=0.;
    if(pose==2){ float lean=.3*sin(time*2.6+phase); if(q.y>.4) q.xy=vec2(0.,.4)+rot(q.xy-vec2(0.,.4), -lean); if(m==20||m==21) q.xy=vec2(0.,.42)+rot(q.xy-vec2(0.,.42),1.35); q.y-=.3*step(q.y,10.); }
    if(pose==7||pose==4){ q.xy=rot(q.xy, pose==7?-.22:-.3); }
    if(pose==5){ q.xy=rot(q.xy, 1.5); q.y+=.12; }
  }
  if(m>=30&&m<34){ float st=ex.w, sg=(m==30||m==33)?1.:-1., px=m<32?.3:-.3; q.xy=vec2(px,.42)+rot(q.xy-vec2(px,.42), sg*sin(st)*.6*way); }
  float cr=cos(fx.y), sr=sin(fx.y);
  q=vec3(q.x, q.y*cr-q.z*sr, q.y*sr+q.z*cr); n=vec3(n.x, n.y*cr-n.z*sr, n.y*sr+n.z*cr);
  if(k<3){ float cp=cos(fx.z), sp=sin(fx.z); q=vec3(q.x*cp-q.y*sp, q.x*sp+q.y*cp, q.z); n=vec3(n.x*cp-n.y*sp, n.x*sp+n.y*cp, n.z); }
  mat3 turn=mat3(c,0.,s, 0.,1.,0., -s,0.,c);
  vec3 w=turn*q*size+at.xyz;
  vL=p; vN=turn*n;
  if(mirror<0.){ w.y=-w.y; w.x+=sin(w.y*7.+time*2.6+w.z*2.)*.05*(1.+max(-w.y,0.)); }
  vW=w; vM=mat; vK=ysk.z; vF=fx; vE=ex; gl_Position=vp*vec4(w,1.);
}`;

export const MESH_FS = HEAD + `
in vec3 vN; in vec3 vW; in vec3 vL; flat in float vM; flat in float vK; flat in vec4 vF; flat in vec4 vE;
uniform vec3 eye; uniform float mirror; uniform float blaze;
out vec4 o;
void main(){
  if(mirror<0.&&vW.y>0.) discard;
  if(mirror>0.&&vW.y<-.02) discard;
  vec3 N=normalize(vN), V=normalize(eye-vW); if(dot(N,V)<0.) N=-N;
  int k=int(vK+.5), m=int(vM+.5);
  vec3 gold=vec3(.9,.6,.18), red=vec3(.62,.06,.03), lac=vec3(.07,.035,.03);
  vec3 side=k==0||k==4||k==7?vec3(.16,.2,.5):vec3(.75,.38,.1); // indigo for Cao Cao, ochre for the allies
  vec3 base=lac; float gild=0., glow=0., burn=vF.x;
  if(m==0){ // hull planks: black lacquer strakes, a vermilion wale and a gold line under the rail
    float strake=smoothstep(.0,.12,abs(fract(vL.y*42.)-.5))*.5+.5, butt=step(.04,abs(fract(vL.x*7.+floor(vL.y*42.)*.37)-.5));
    base=mix(vec3(.11,.06,.045), vec3(.16,.085,.05), noise(vL.xy*vec2(30.,90.)))*strake*(.75+.25*butt);
    base=mix(base, red, step(.058,vL.y)*step(vL.y,.074)); gild=step(.082,vL.y)*step(vL.y,.092);
  } else if(m==1){ base=k==2?red*.95:k==1?vec3(.42,.24,.07):vec3(.075,.085,.2); float bat=step(.84,fract(vL.y*10.)); base*=1.-bat*.55; base*=.8+.3*noise(vL.zy*vec2(40.,14.));
    if(fbm(vL.zy*vec2(9.,7.)+vE.y)<vE.x*1.5-.1||fbm(vL.zy*11.+3.)<burn*.6-.12) discard;
  } else if(m==2){ base=vec3(.2,.125,.07)*(.8+.3*step(.1,fract(vL.z*26.))); }
  else if(m==3||m==13){ base=k==2?red*1.5:side*1.1; gild=step(.8,fract((vL.y)*30.))*.6; }
  else if(m==4){ // a fighting deck's wall: vermilion boards, a gold rail, and the top cut into merlons
    base=mix(red, red*.55, step(.5,fract(vL.x*11.+vL.z*11.))); gild=step(.75,fract(vL.y*17.))*.8;
  } else if(m==15){ if(fract(vL.x*24.+vL.z*24.)>.55) discard; base=red*.8; }
  else if(m==6){ base=vec3(.8,.2,.05); glow=1.; }
  else if(m==7){ base=vec3(.42,.33,.14)*(.6+.6*noise(vL.xz*vec2(60.,14.))); }
  else if(m==8){ base=mix(red*1.1, side, step(.5,fract(vL.x*5.))*.25)*(.8+.3*noise(vL.xz*30.)); }
  else if(m==9){ base=red*1.3; gild=step(.8,fract(vL.y*30.)); }
  else if(m==10){ base=mix(vec3(.2,.13,.09), vec3(.3,.2,.12), noise(vL.xz*vec2(18.,60.)))*(.7+.3*step(.12,fract(vL.x*9.))); }
  else if(m==11){ base=vec3(.3,.22,.13); }
  else if(m==12){ base=vec3(.17,.1,.06); }
  else if(m==14){ base=k==3?vec3(.4,.33,.25):vec3(.3,.3,.28); }
  else if(m==20||m==21){ base=vec3(.1,.08,.08); }
  else if(m==22){ base=mix(k==5?vec3(.55,.27,.07):vec3(.09,.11,.3), vec3(.16,.13,.12), vE.y*.6)*(.75+.35*step(.56,vL.y)); gild=step(.4,vL.y)*step(vL.y,.43)*.5; }
  else if(m==23){ base=vec3(.5,.34,.24); }
  else if(m==24){ base=k==5?red:vec3(.08,.08,.1); }
  else if(m==25||m==26){ base=k==5?vec3(.45,.22,.06):vec3(.08,.1,.26); }
  else if(m==27){ base=vL.y>1.35?vec3(.6,.6,.62):vec3(.25,.17,.1); }
  else if(m==28){ base=vec3(.45,.4,.18)*(.7+.5*noise(vL.xy*50.)); }
  else if(m>=30&&m<35){ base=mix(vec3(.2,.12,.08), vec3(.34,.24,.16), vE.y); }
  else if(m==40){ if(distance(eye,vW)<5.) discard; // the Red Cliffs: banded rock, a little redder where the fire shows it
    float st=noise(vec2(vW.x*.12, vW.y*2.2+noise(vW.xz*.35)*1.6)), crack=smoothstep(.025,.0,abs(noise(vec2(vW.x*1.3,vW.y*.12+vW.z*.2))-.5));
    base=mix(vec3(.08,.024,.02), vec3(.17,.05,.03), st)*(1.-crack*.5)*(.7+.3*noise(vW.xy*3.)); base=mix(base, vec3(.035,.05,.045), smoothstep(.6,.95,N.y)); }
  else if(m==42){ base=vec3(.05,.06,.09)*(.4+1.2*fbm(vW.xz*.18)); }
  else if(m==41){ base=vec3(.1,.13,.09)*(.6+.8*noise(vW.xz*3.)); }
  base=mix(base,gold,gild);
  base=mix(base,vec3(.012,.008,.008),clamp(burn,0.,1.)*.85);
  float moon=max(dot(N,MOON),0.), rim=pow(1.-max(dot(N,V),0.),3.), night=1.-dawn;
  vec3 amb=mix(vec3(.5,.6,1.), vec3(1.,1.,1.), dawn)*(1.25+.8*max(N.y,0.)+dawn*.35);
  vec3 c=base*(amb+vec3(1.1,.95,.8)*moon*2.*night)+vec3(.2,.23,.38)*(rim*1.1+moon*.14)*night+gold*gild*.3;
  for(int i=0;i<${LIGHTS};i++){ float pw=lights[i].w; if(pw<=0.) continue;
    vec3 l=lights[i].xyz-vW; float d2=dot(l,l); l*=inversesqrt(d2+.01);
    c+=(base*1.7+.014)*FIRE*pw*max(dot(N,l)*.75+.25,0.)*4.2/(1.+d2*(m>=40?.006:.02)); }
  if(k<3&&m!=6){ // lantern light on her own decks, and the fire eating her
    c+=base*vec3(1.4,.6,.2)*vE.w*smoothstep(.5,.1,vL.y);
    if(burn>0.){ float f=fbm(vec2(vL.x*9.+vL.z*7., vL.y*7.-time*3.2));
      c+=mix(vec3(1.,.22,.02), vec3(1.,.72,.25), f)*smoothstep(.46,.8,f+vL.y*.25)*burn*(1.-burn*.5)*2.2; } }
  if(k==3){ c+=vec3(.6,.28,.07)*vE.w*(.8+.2*sin(time*5.+vW.x*3.))*step(.02,vL.y)*(1.-vL.y*1.1);
    if(burn>0.){ float f=fbm(vec2(vL.x*9.+vL.z*7., vL.y*7.-time*3.2)); c+=vec3(1.,.4,.06)*smoothstep(.5,.8,f)*burn*2.; } }
  c+=vec3(1.,.55,.16)*glow*(1.6+.3*sin(time*3.+vW.x*5.))*(1.-clamp(burn*3.,0.,1.));
  c=c/(1.+c*.3);
  if(mirror<0.){ float a=.5/(1.+max(-vW.y,0.)*.9); o=vec4(c*a,a); } else o=vec4(c,1.);
}`;

export const SOFT_VS = HEAD + `
layout(location=0) in vec4 at; layout(location=1) in vec4 sp;
uniform mat4 vp; uniform vec3 right; uniform vec3 up; uniform float mirror;
out vec2 uv; flat out vec4 v; out vec3 vW;
void main(){
  vec2 q=vec2(float(gl_VertexID&1), float(gl_VertexID>>1))*2.-1.;
  int k=int(sp.z+.5); float size=at.w; vec3 w, c=at.xyz, lean=vec3(wind.x,0.,wind.y);
  if(mirror<0.) c.y=-c.y;
  if(k==4){ float cs=cos(sp.x), s=sin(sp.x); w=at.xyz+vec3(cs,0.,s)*q.x*size*sp.w+vec3(-s,0.,cs)*q.y*size; }
  else if(k==0){ // a flame stands on its foot and its top is blown downwind
    float hgt=(q.y*.5+.5)*size*sp.w; w=c+right*q.x*size*.5+(mirror<0.?-up*hgt*.8:up*hgt)+lean*hgt*.45*(q.y*.5+.5); }
  else if(k==2&&mirror<0.){ // a light in the water: a long broken streak running towards the eye
    w=c+right*q.x*size*.2-up*(q.y*.5+.5)*size*(2.2+2.6*sp.x); }
  else if(k==6){ w=c+right*q.x*size*.02+(up*.96+right*.2+lean*.3)*q.y*size; }
  else w=c+right*q.x*size*.5+up*q.y*size*.5*sp.w;
  if(mirror<0.&&k!=2){ w.x+=sin(w.y*5.+time*3.+w.z*2.)*.12; }
  uv=q; v=sp; vW=w; gl_Position=vp*vec4(w,1.);
}`;

export const SOFT_FS = HEAD + `
in vec2 uv; flat in vec4 v; in vec3 vW; uniform float mirror; out vec4 o;
void main(){
  int k=int(v.z+.5); float seed=v.x, power=v.y; vec4 c=vec4(0.);
  if(k==0){ // flame: three tongues that lick up out of one body, torn by noise that climbs them
    vec2 q=vec2(uv.x, uv.y*.5+.5);
    float n=fbm(vec2(q.x*3.+seed, q.y*2.6-time*2.8))+.5*noise(vec2(q.x*7.-seed, q.y*7.-time*5.5));
    float tongue=.55+.45*sin(q.x*7.+seed*3.+sin(time*3.+seed)*1.2), top=.45+.55*tongue*(.6+.5*n);
    q.x+=sin(q.y*5.-time*4.+seed*3.)*.16*q.y;
    float body=(1.-abs(q.x)*(1.5+q.y*1.6)-(n-.7)*q.y*1.5)*smoothstep(top,top*.3,q.y);
    float f=clamp(body*1.5+(n-.78)*.8,0.,1.)*smoothstep(0.,.06,q.y);
    vec3 col=mix(vec3(.5,.03,.0), vec3(.95,.3,.03), smoothstep(.1,.55,f)); col=mix(col, vec3(1.,.78,.32), smoothstep(.5,.9,f));
    float fa=smoothstep(0.,.3,f)*power; c=vec4(col*fa*.9, fa*.72);
  } else if(k==1||k==3){ // smoke, lit from below by what it comes from; and dust or spray kicked up
    float r=length(uv), n=fbm(uv*1.9+seed+vec2(0.,-time*.16)), n2=noise(uv*5.+seed*2.+vec2(time*.1,-time*.3));
    float a=smoothstep(1.,.1,r+(n-.5)*1.1+(n2-.5)*.25)*power;
    vec3 under=vec3(.85,.26,.05)*smoothstep(.5,-1.,uv.y+(n-.5)*.8)*clamp(power*1.8,0.,1.)*(1.-dawn);
    vec3 col=k==1?(vec3(.05,.04,.06)*(.5+n)+under*(.5+.9*n2)+vec3(.1,.11,.16)*smoothstep(-.2,.9,uv.y)*n):mix(vec3(.2,.13,.11), vec3(.4,.4,.42), dawn)*(.6+.8*n);
    c=vec4(col*a,a*(k==1?.92:.8));
  } else if(k==2){ // a point of light and its halo; in the water, a streak broken by the ripples
    if(mirror<0.){ float y=uv.y*.5+.5, br=smoothstep(.35,.6,noise(vec2(vW.x*2.+vW.z*3., y*9.-time*1.6+seed*7.)));
      float g=exp(-uv.x*uv.x*5.)*pow(1.-y,1.3)*br*smoothstep(0.,.05,y);
      c=vec4((seed>.5?vec3(1.,.68,.3):vec3(1.,.4,.1))*g*power*.75,0.);
    } else { float r=length(uv); float g=exp(-r*r*22.)+exp(-r*r*4.)*.26;
      c=vec4((seed>.5?vec3(1.,.74,.36):vec3(1.,.42,.1))*g*power*(1.-smoothstep(.7,1.,r)),0.); }
  } else if(k==4){ // wake: two arms of broken foam behind a hull
    float x=uv.x*.5+.5, arm=abs(abs(uv.y)-(1.-x)*.85);
    float a=(smoothstep(.22,.0,arm)+.35*smoothstep(.5,.0,abs(uv.y)))*smoothstep(0.,.55,x)*smoothstep(1.,.85,x)*noise(vec2(x*16.-time*5.+seed, uv.y*9.))*power;
    c=vec4(mix(vec3(.5,.46,.6), vec3(.8,.8,.8), dawn)*a, a*.5);
  } else if(k==6){ // a streak of rain
    float a=smoothstep(1.,.0,abs(uv.x))*smoothstep(1.,.6,abs(uv.y))*power; c=vec4(vec3(.7,.72,.76)*a,a*.5);
  } else { // mist lying on the water, silvered by the moon
    float a=smoothstep(1.,0.,length(uv))*fbm(uv*vec2(3.,1.4)+seed+vec2(time*.05,0.))*power;
    c=vec4(mix(vec3(.2,.2,.33), vec3(.6,.6,.6), dawn)*a, a*.8);
  }
  if(mirror<0.&&k!=2) c*=.3;
  o=c;
}`;

export const SHADE_FS = `#version 300 es
precision highp float; uniform vec2 res; out vec4 o;
void main(){
  // Only the corners close in: the near water has to stay readable.
  vec2 v=gl_FragCoord.xy/res;
  float corner=smoothstep(.55,1.05,length(v-.5)*1.25)*.3;
  o=vec4(vec3(1.-corner),1.);
}`;
