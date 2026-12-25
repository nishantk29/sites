// The print's look, as GLSL. Everything goes through `sheet()`: flat inks, graded by hand-wiped bands (bokashi), on
// fibrous paper. The sea and sky are one picture drawn behind everything else.
const HEAD = `#version 300 es
precision highp float;
uniform vec3 uShade, uLight, uInk, uSun; uniform float uPx, uClock;
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*17.13); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ return .55*noise(p)+.3*noise(p*2.1+7.)+.15*noise(p*4.3+19.); }
vec3 sheet(vec3 c){
  vec2 q=gl_FragCoord.xy/uPx;
  float fibre=noise(vec2(q.x*.09,q.y*.7))*.5+noise(vec2(q.x*.8,q.y*.11))*.5, speck=hash(floor(q));
  c*=.965+.05*fibre+.025*speck;
  return mix(c, c*c*(3.-2.*c), .12);
}`;

export const SKY_VS = `#version 300 es
in vec2 p; uniform mat4 uInv; out vec3 vRay; out vec3 vFrom;
void main(){ vec4 a=uInv*vec4(p,-1.,1.), b=uInv*vec4(p,1.,1.); vFrom=a.xyz/a.w; vRay=b.xyz/b.w-a.xyz/a.w; gl_Position=vec4(p,0.,1.); }`;

export const SKY_FS = `${HEAD}
in vec3 vRay; in vec3 vFrom; out vec4 o;
uniform vec3 uEye, uZen, uMid, uHor, uDeep, uSea, uFar, uFoam, uSunCol; uniform float uNight, uGlow; uniform vec3 uAtoll; uniform vec4 uFires[5];
// One row of carved wave lines: short, bowed strokes, thick in the middle, each in its own cell.
float strokes(vec2 q, float fw, float seed, float keep){
  vec2 g=vec2(3.4,.92); float row=floor(q.y/g.y);
  q.x+=hash(vec2(row,seed))*g.x+uClock*.16*(hash(vec2(row,seed+3.))-.2);
  vec2 id=floor(q/g), f=(fract(q/g)-.5)*g; float h=hash(id+seed), h2=hash(id*1.7+seed+5.);
  if(h>keep) return 0.;
  float len=.55+h2*1.05, x=f.x/len; if(abs(x)>=1.) return 0.;
  float bow=(1.-x*x), y=f.y-(h2-.5)*.4-.13*bow+.035*sin(f.x*5.+h*20.);
  float th=.062*bow*(.62+.38*sin(uClock*.8+h*40.));
  return 1.-smoothstep(th-fw*.6, th+fw*.6, abs(y));
}
float carved(vec2 p, float s, float fw, float seed, float keep){
  float l=max(-2.,log2(s/42.)), k=floor(l), f=smoothstep(.55,1.,l-k), a=exp2(k), b=a*2.;
  return mix(strokes(p/a+seed*9., fw/a, seed+k, keep), strokes(p/b+seed*9., fw/b, seed+k+1., keep), f);
}
float isle(vec2 p, vec2 c, vec2 r, float a){ p-=c; p=mat2(cos(a),-sin(a),sin(a),cos(a))*p; return length(p/r)+.13*(noise(p*2.4+c)-.5); }
float line(vec2 p, vec2 a, vec2 b){ vec2 d=b-a, e=p-a; return length(e-d*clamp(dot(e,d)/dot(d,d),0.,1.)); }
void main(){
  vec3 rd=normalize(vRay); vec3 c; vec2 sunFlat=normalize(uSun.xz), dir=normalize(rd.xz);
  float toward=dot(dir,sunFlat);
  if(rd.y<-.0008){
    float s=-uEye.y/rd.y; vec2 p=uEye.xz+rd.xz*s;
    float fw=max(length(dFdx(p)),length(dFdy(p))); fw=min(fw,s*.02+.02);
    float swell=fbm(p*vec2(.028,.075)+vec2(uClock*.006,0.)), patchy=fbm(p*vec2(.09,.2)+40.);
    // Three cut blocks of blue, then the long graded wipe towards the horizon.
    c=mix(uDeep,uSea,.25+.55*smoothstep(.3,.7,swell));
    c=mix(c,mix(uDeep,uSea,.15),.55*smoothstep(.535,.545,patchy)); c=mix(c,uSea*1.08,.45*smoothstep(.385,.375,patchy));
    float away=smoothstep(70.,520.,s); c=mix(c,uFar,away*.92);
    // The grain of the block shows in the flat colour.
    float grain=sin((p.y*1.7+fbm(p*vec2(.05,.35))*9.)*2.2); c*=1.+.018*grain*(1.-away);
    float path=smoothstep(.9,1.,toward)*uGlow*smoothstep(20.,160.,s);
    c=mix(c,uSunCol,path*.38);
    float fade=1.-smoothstep(260.,900.,s);
    float dark=carved(p,s,fw,2.,.5), pale=carved(p+vec2(.4,.31),s,fw,1.,.42+.3*smoothstep(.45,.7,swell));
    c=mix(c,uDeep*.72,dark*.55*fade); c=mix(c,mix(uFoam,uSunCol*1.1,path),pale*.8*fade);
    // Fires stain the water round them after dark.
    for(int i=0;i<5;i++){ float d=length((p-uFires[i].xy)*vec2(1.,.8)); float g=uFires[i].z*exp(-d*.2)*(.35+.65*uNight);
      c=mix(c,vec3(.93,.36,.13),clamp(g*(.42+pale*.7),0.,.85)); }
    // Midway: a ring of reef round a pale lagoon, with two low islands on its south side.
    vec2 m=(p-uAtoll.xy)/uAtoll.z; fw/=uAtoll.z; float r=length(m*vec2(.9,1.))+.5*(noise(p*.8)-.5);
    if(r<11.){
      vec3 lag=mix(uSea,vec3(.55,.83,.76)*mix(vec3(1.),uShade*1.15,uNight),.72);
      c=mix(c,mix(uSea,lag,.45),smoothstep(10.2,8.6,r)*.7); c=mix(c,lag,smoothstep(7.5,7.2,r)); c=mix(c,lag*1.09,.6*smoothstep(5.2,5.,r));
      float reef=smoothstep(.42,.3,abs(r-7.6))*step(.33,noise(vec2(atan(m.x,m.y)*7.,3.))); c=mix(c,uFoam,reef*.9);
      c=mix(c,uFoam,.7*strokes(p*1.6,fw*1.6,7.,.3)*step(r,7.));
      vec3 sand=vec3(.93,.84,.62)*uLight, scrub=vec3(.42,.55,.34)*uLight, tar=vec3(.86,.8,.68)*uLight;
      float a=isle(m,vec2(-2.3,4.),vec2(2.6,1.75),.25), b=isle(m,vec2(3.,4.4),vec2(2.1,1.5),-.15);
      float d=min(a,b); vec3 land=mix(sand,scrub,smoothstep(.76,.72,d));
      float run=min(line(m,vec2(1.8,4.),vec2(4.3,4.8)),min(line(m,vec2(1.9,5.),vec2(4.1,3.7)),line(m,vec2(3.,3.4),vec2(3.1,5.4)))); land=mix(land,tar,smoothstep(.2,.15,run));
      land=mix(land,uInk,.85*smoothstep(.93,.96,d)); c=mix(c,land,smoothstep(1.01,.99,d));
    }
  } else {
    float e=max(rd.y,0.); c=mix(uHor,uMid,smoothstep(0.,.13,e)); c=mix(c,uZen,smoothstep(.08,.42,e));
    float az=atan(rd.x,rd.z), d=length(vec2(acos(clamp(toward,-1.,1.))*sign(dir.x*sunFlat.y-dir.y*sunFlat.x),e-asin(uSun.y)));
    c=mix(c,uSunCol,uGlow*.5*exp(-d*5.)); c=mix(c,uSunCol*1.12,uGlow*smoothstep(.052,.05,d));
    // Long bars of cloud low in the sky, sharp above and wiped away below.
    // The bearing jumps from one end of its range to the other due north, so the bars are blended into themselves there.
    float join=smoothstep(2.5,3.1416,az), az2=az-6.28318;
    for(int i=0;i<4;i++){ float y=.022+.034*float(i)+.012*mix(noise(vec2(az*2.+float(i)*9.,1.)),noise(vec2(az2*2.+float(i)*9.,1.)),join), k5=5.-float(i)*.7, n=mix(fbm(vec2(az*k5+float(i)*13.+uClock*.003,2.)),fbm(vec2(az2*k5+float(i)*13.+uClock*.003,2.)),join);
      float w=max(0.,n-.47)*.13; float k=smoothstep(y+w+.0012,y+w-.0012,e)*smoothstep(y-.022*min(1.,w*40.),y+.004,e)*smoothstep(.0,.012,w); c=mix(c,mix(uHor,uFoam,.45),k*.8); }
    if(uNight>0.){ vec2 g=vec2(az*34.,e*46.), id=floor(g); vec2 f=fract(g)-.5; float h=hash(id); c+=uNight*.7*smoothstep(.09,.03,length(f-.6*(vec2(h,hash(id+9.))-.5)))*step(.82,h)*smoothstep(.05,.2,e); }
  }
  o=vec4(sheet(c),1.);
}`;

// Ships and planes: three flat tones and an ink outline. A propeller is a square whose colour carries its place on the
// circle: the shader cuts three broad strokes out of it that turn, and the ring they turn in.
const POSE = `
mat3 turn(vec3 a){ float cy=cos(a.x),sy=sin(a.x),cp=cos(-a.y),sp=sin(-a.y),cr=cos(a.z),sr=sin(a.z);
  return mat3(cy,0.,-sy, 0.,1.,0., sy,0.,cy)*mat3(1.,0.,0., 0.,cp,sp, 0.,-sp,cp)*mat3(cr,sr,0., -sr,cr,0., 0.,0.,1.); }`;
export const SOLID_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 r; layout(location=3) in vec3 col;
layout(location=4) in vec3 at; layout(location=5) in vec3 ang; layout(location=6) in vec2 size;
uniform mat4 uVP; uniform float uLine, uFlat; uniform vec2 uView;
out vec3 vN; out vec3 vC; out vec3 vW; out vec3 vP; out float vY; flat out float vSpin; ${POSE}
void main(){ mat3 m=turn(ang); vec3 w=m*(p*size.x)+at; vN=m*n; vC=col; vW=w; vP=p; vY=w.y; vSpin=size.y;
  if(uFlat>.5) w=vec3(w.x-w.y*.32,.03,w.z+w.y*.22);
  gl_Position=uVP*vec4(w,1.);
  if(uLine>0.){ vec4 q=uVP*vec4(w+m*r*.02,1.); vec2 d=(q.xy/q.w-gl_Position.xy/gl_Position.w)*uView; float l=length(d); if(l>1e-5) gl_Position.xy+=d/l*uLine*clamp(46./gl_Position.w,.45,1.9)/uView*2.*gl_Position.w; }
}`;
export const SOLID_FS = `${HEAD}
in vec3 vN; in vec3 vC; in vec3 vW; in vec3 vP; in float vY; flat in float vSpin; uniform float uLine, uFlat, uWarm; uniform vec4 uFires[5]; out vec4 o;
void main(){
  bool prop=vC.z==0.&&vC.x>1.5&&vC.x<4.1&&vC.y>1.5; if(prop&&(uFlat>.5||uLine>0.)) discard;
  if(uFlat>.5){ if(vY<0.) discard; o=vec4(uInk*.7,.34*(1.-smoothstep(1.2,3.4,vY))); return; }
  if(vY<-.02) discard;
  if(uLine>0.){ o=vec4(uInk,1.); return; }
  if(prop){
    vec2 q=vC.xy-3.; float d=length(q), a=atan(q.y,q.x), on=step(.75,vSpin), f=fwidth(d)+.004;
    float k=abs(fract((a+(uClock*21.+vSpin*9.)*on)/2.0944+.5)-.5)*2.0944, wide=mix(.13/max(d,.13),.34+.22*sin(d*9.),on);
    float blade=step(k,wide*mix(1.,.55,on))*step(d,.95)*step(.1,d), ring=on*step(abs(d-.93),max(f*.75,.012))*step(f,.09);
    if(d<.16) blade=1.; if(max(blade*mix(1.,step(.36,fract(d*6.+k*1.4)),on*step(.16,d)),ring)<.5) discard;
    o=vec4(sheet(mix(uInk*1.6,uLight,on*.62)),1.); return;
  }
  vec3 ink=vC; float seam=0.;
  if(ink.x>5.5){ ink.x-=6.; seam=smoothstep(.12,.0,abs(fract(vP.z*3.2)-.5)-.0); } else if(ink.x>3.5){ ink.x-=4.; seam=smoothstep(.12,.0,abs(fract(vP.x*5.5)-.5)); }
  ink*=1.-.16*seam;
  float d=dot(normalize(vN),normalize(uSun+vec3(0.,.55,0.)));
  vec3 low=mix(uShade,uLight,.14); vec3 tone=mix(low,mix(uShade,uLight,.62),smoothstep(-.06,-.02,d)); tone=mix(tone,uLight,smoothstep(.36,.4,d));
  vec3 c=ink*tone*(.95+.1*fract(vSpin*7.3));
  for(int i=0;i<5;i++){ float q=uFires[i].z*exp(-length(vW.xz-uFires[i].xy)*.34); c+=ink*vec3(1.1,.4,.1)*q*uWarm; }
  o=vec4(sheet(c),1.);
}`;

// Wakes and torpedo tracks, cut like the foam of a carved wave: a scalloped crest along each edge with fingers reaching in
// from it, and broken water down the middle. A torpedo's track (k over 5) is a firm thin line of bubbles.
export const WAKE_VS = `#version 300 es
layout(location=0) in vec4 v; layout(location=1) in vec3 k; uniform mat4 uVP; out vec2 q; out vec3 s; void main(){ q=v.zw; s=k; gl_Position=uVP*vec4(v.x,.02,v.y,1.); }`;
export const WAKE_FS = `${HEAD}
in vec2 q; in vec3 s; uniform vec3 uFoam, uDeep; out vec4 o;
void main(){ float age=s.y, wide=s.z, x=abs(q.x), run=q.y, side=sign(q.x);
  if(s.x>5.){ float a=smoothstep(1.,.7,x)*step(.2+age*.75,noise(vec2(run*3.,q.x*2.)))*(1.-smoothstep(.7,1.,age)); if(a<.02) discard; o=vec4(sheet(uFoam),a); return; }
  float fromEdge=(1.-x)*wide, strong=min(1.,s.x);
  float bay=abs(sin(run*1.15+side*.6+noise(vec2(run*.6,side))*2.)), crest=.1+.42*bay*bay;
  float hold=noise(vec2(run*.9+side*7.,x*3.));
  float edge=smoothstep(.0,.03,fromEdge-.03)*smoothstep(crest+.03,crest,fromEdge)*step(age*.95,hold+.12);
  float finger=step(crest,fromEdge)*step(fromEdge,crest+.75*(1.-age))*step(.62,noise(vec2(run*4.2,side*3.+fromEdge*.8)))*step(age*.8,hold);
  float mid=x*wide, churn=step(mid,(.5*wide+.1)*(1.-age*.7))*step(.34+age*.42,noise(vec2(run*2.1,mid*3.4*side)))*step(age,.92);
  float vein=step(.5,noise(vec2(run*.9,mid*5.*side+3.)))*step(abs(fract(mid*1.6)-.5),.07)*step(age*1.1,hold);
  float a=max(max(edge,finger*.9),max(churn*.85,vein*.6))*strong*(1.-smoothstep(.8,1.,age));
  // The water between the two crests is smoother and darker, so the white stands on something.
  float pool=.3*strong*(1.-smoothstep(.45,1.,age))*step(crest,fromEdge); vec3 c=mix(uDeep,uFoam,step(.02,a)); a=max(a,pool); if(a<.02) discard; o=vec4(sheet(c),a*.95); }`;

// Tracer, and anything else small and quick: a short line that keeps its width however far away it is.
export const STREAK_VS = `#version 300 es
layout(location=0) in vec2 c; layout(location=1) in vec3 a; layout(location=2) in vec3 b; layout(location=3) in vec2 k; uniform mat4 uVP; uniform vec2 uView; uniform float uPx; out vec2 q; flat out float kind;
void main(){ vec4 A=uVP*vec4(a,1.), B=uVP*vec4(b,1.); q=c; kind=k.y; if(A.w<.5||B.w<.5){ gl_Position=vec4(2.,2.,2.,1.); return; }
  vec2 d=(B.xy/B.w-A.xy/A.w)*uView; float l=length(d); d=l>1e-4?d/l:vec2(0.,1.); vec4 P=c.x<0.?A:B; float w=k.x*uPx*clamp(30./P.w,.55,1.8);
  P.xy+=(vec2(-d.y,d.x)*c.y+d*c.x)*w/uView*P.w; gl_Position=P; }`;
export const STREAK_FS = `${HEAD}
in vec2 q; flat in float kind; out vec4 o;
void main(){ float d=max(abs(q.y),smoothstep(.8,1.,abs(q.x))); if(kind>.5){ o=vec4(uInk,1.); return; } o=vec4(mix(vec3(1.,.93,.62),vec3(.78,.2,.1),step(.5,d)),1.); }`;

// Smoke, cloud, splashes and shell bursts: cards that face the eye, cut out like the curls of a carved block.
export const PUFF_VS = `#version 300 es
layout(location=0) in vec2 c; layout(location=1) in vec4 at; layout(location=2) in vec4 k;
uniform mat4 uVP; uniform vec3 uRight, uUp; uniform float uTall; out vec2 q; flat out vec4 vK; out float vH;
void main(){ vec2 s=vec2(at.w); if(k.x>.5&&k.x<1.5) s*=vec2(1.9,.8); if(k.x>1.5&&k.x<2.5) s*=vec2(.72,1.35);
  vec3 up=k.x>1.5&&k.x<2.5?vec3(0.,1.,0.):uUp; q=c*1.18; vK=k; vec3 w=at.xyz+uRight*c.x*1.18*s.x+up*c.y*1.18*s.y; vH=w.y; gl_Position=uVP*vec4(w,1.); }`;
export const PUFF_FS = `${HEAD}
in vec2 q; flat in vec4 vK; in float vH; uniform vec3 uFoam, uHor, uSunCol, uDeep; uniform vec2 uSide; uniform float uNight; out vec4 o;
// vK: kind, age 0..1, seed, heat
void main(){
  float kind=vK.x, age=vK.y, seed=vK.z, heat=vK.w; vec2 p=q; if(vH<0.) discard;
  float d=1e3, inner=1e3, lit=0.;
  if(kind<1.5||kind>2.5){ float ragged=kind>3.5&&kind<4.5?.16*(noise(p*3.2+seed*50.)-.5):0.;
    // A clump of round lobes; each keeps part of its own edge as an inner curl.
    for(int i=0;i<7;i++){ float a=float(i)*.9+seed*7., h=hash(vec2(float(i),seed*91.)); vec2 m=i==0?vec2(0.):vec2(cos(a),sin(a))*(.42+.16*h); float r=i==0?.6:.3+.15*h;
      if(kind>.5&&kind<1.5){ m.y=m.y*.8-.05; }
      if(kind>4.5){ m*=vec2(1.15,.62); m.y+=.12*h; r*=.8; }
      float e=length(p-m)-r+ragged; if(e<d){ d=e; } if(e<0.&&dot(p-m,uSide)>-.02) inner=min(inner,abs(e+.05)); }
    if(kind>.5&&kind<1.5) d=max(d,-p.y-.42);
  } else {
    // A column of water: a thick stem that breaks into jets, each ending in a claw, with drops thrown off the top.
    float rise=smoothstep(0.,.16,age)*(1.-.8*smoothstep(.4,1.,age)); vec2 g=vec2(p.x,(p.y+1.)/max(.12,rise)-1.);
    for(int i=0;i<5;i++){ float u=float(i)-2., h=hash(vec2(float(i),seed*77.)), top=.86-.3*abs(u)-.25*h, lean=u*(.17+.12*smoothstep(-1.,1.,g.y)), w=(.17-.028*abs(u))*(1.+.25*sin(g.y*9.+h*30.))*smoothstep(-1.5,-.2,-g.y+top*.2);
      float e=max(abs(g.x-lean)-w,g.y-top); e=min(e,length((g-vec2(lean+.05*sign(u),top))*vec2(1.,.8))-(.13+.05*h)); if(e<d) d=e; if(e<0.) inner=min(inner,abs(abs(g.x-lean)-w*.45)); }
    for(int i=0;i<5;i++){ float h=hash(vec2(float(i)+9.,seed*51.)), a=float(i)*.62+.3; d=min(d,length(g-vec2(cos(a)*(.35+.5*h),-.1+sin(a)*(.6+.3*h)))-.035-.03*h); }
  }
  float fw=fwidth(d)+.004; float a=1.-smoothstep(-fw,fw,d); if(a<.01) discard;
  float line=kind>1.5&&kind<2.5?.022:.055, edge=smoothstep(-line-fw,-line+fw,d), curl=1.-smoothstep(.012,.012+fw*1.6,inner); float s=dot(p,uSide)+.18*(noise(p*3.+seed*20.)-.5);
  vec3 c, ink=uInk;
  if(kind<.5){ vec3 dark=vec3(.105,.095,.11), mid=vec3(.24,.215,.225), pale=vec3(.47,.42,.4); mid=mix(mid,pale,age*.6);
    c=mix(dark,mid,smoothstep(-.12,-.06,s)); c=mix(c,mix(mid,pale,.75)*mix(vec3(1.),uLight,.8),smoothstep(.34,.4,s)); c*=mix(vec3(1.),uLight,.45); ink=vec3(.05,.045,.06);
    vec3 fire=mix(vec3(.78,.16,.08),vec3(.98,.62,.2),smoothstep(-.1,-.6,p.y+.25*s)); c=mix(c,fire,heat*smoothstep(.55,-.35,p.y));
    a*=1.-smoothstep(.62,1.,age); }
  else if(kind<1.5){ c=mix(mix(uHor,uShade,.45),uFoam*uLight,smoothstep(-.32,.3,p.y+s*.35)); c=mix(c,uFoam*mix(vec3(1.),uLight,.6),smoothstep(.2,.25,s+p.y*.5)); ink=mix(uShade,uInk,.4);
    a*=smoothstep(-.42,.12,p.y)*heat; edge*=smoothstep(-.1,.3,p.y); curl*=smoothstep(-.1,.2,p.y)*.6; }
  else if(kind<2.5){ c=mix(uFoam*mix(vec3(1.),uLight,.7),uShade,.3*step(s,-.12)); a*=1.-smoothstep(.8,1.,age); ink=mix(uShade,uInk,.6); }
  else if(kind<3.5){ c=mix(vec3(.83,.18,.09),vec3(.97,.55,.16),smoothstep(-.1,-.16,d)); c=mix(c,vec3(1.,.88,.55),smoothstep(-.34,-.4,d)); a*=1.-smoothstep(.5,1.,age); ink=vec3(.35,.06,.05); }
  else if(kind<4.5){ s+=.9*(noise(p*3.6+seed*31.)-.5); c=mix(vec3(.1,.09,.11),vec3(.27,.25,.26)*mix(vec3(1.),uLight,.5),smoothstep(.1,.16,s)); c=mix(c,vec3(1.,.72,.28),heat); a*=(1.-smoothstep(.55,1.,age))*.94; }
  // Foam: white claws with a blue shade under them.
  else { c=mix(uFoam*mix(vec3(1.),uLight,.6),mix(uShade,uDeep,.45),.6*step(p.y+.25*s,-.22)); a*=1.-smoothstep(.82,1.,age); ink=mix(uShade,uInk,.55); }
  // Smoke is one mass: its lobes are printed tone on tone, and only the young smoke by the fire keeps a firm line.
  float firm=kind<.5?mix(.55,.16,smoothstep(.05,.4,age)):1.;
  c=mix(c,ink,max(edge*.85,curl*.5)*firm); o=vec4(sheet(c),a);
}`;
