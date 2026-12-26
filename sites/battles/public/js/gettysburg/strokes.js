// The shaders of the print. One crayon for everything: a flat hand-laid wash, the stone's grain rubbed into the shaded side, and an
// ink line where a form turns away. MAN_VS swings every joint of a man, a horse or a gun from what figures.js says he is doing,
// and the same sum lays his shadow on the ground.
import { SHEET, CELLS, ROWS } from './paint.js';

export const CRAYON = `
uniform vec3 sun; uniform vec3 wash; uniform float night; uniform vec3 eye; uniform vec3 haze; uniform vec2 fogd; uniform float mist;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float grain(vec2 w){ float px=sqrt(length(dFdx(w))*length(dFdy(w)))*1.5; float l=log2(1./px), a=floor(l), f=l-a;
  return mix(noise(w*exp2(a)),noise(w*exp2(a+1.)+17.),f); }
// Distance pales everything towards the colour of the far hills, as a printer's blue tint stone did.
// Morning mist lies in the low ground and thins as you climb out of it.
vec3 air(vec3 c, vec3 p){ float d=length(p-eye); c=mix(c,haze*mix(vec3(1.),vec3(.93,.97,.90),smoothstep(100.,320.,d)),smoothstep(fogd.x,fogd.y,d)*.9);
  return mix(c,mix(haze,vec3(.95,.96,.96),.75),mist*smoothstep(6.,36.,d)*(1.-smoothstep(1.,4.2,p.y))*(.45+.45*noise(p.xz*.1))); }
vec3 crayon(vec3 colour, vec3 N, vec2 w, float bare){
  float flatLight=max(sun.y,.2), light=dot(N,sun);
  float dark=clamp(.06+(flatLight-light)*1.5*(1.-.5*night),0.,.9)*bare;
  float g=grain(w), ink=smoothstep(g-.2,g+.22,dark);
  vec3 c=mix(colour*(1.-.22*smoothstep(.12,.8,dark)),vec3(.2,.17,.16),ink*.34);
  c+=max(light-flatLight,0.)*vec3(.3,.26,.17)*bare;
  return c*wash;
}`;

// The sky: a warm pale wash, clouds drawn with the side of the crayon, and the blue line of South Mountain round the horizon.
export const SKY_VS = `#version 300 es
layout(location=0) in vec2 q; uniform mat4 inv; out vec3 ray;
void main(){ vec4 a=inv*vec4(q,-1.,1.), b=inv*vec4(q,1.,1.); ray=b.xyz/b.w-a.xyz/a.w; gl_Position=vec4(q,.9999,1.); }`;
export const SKY_FS = `#version 300 es
precision highp float; in vec3 ray; uniform float tick; uniform vec3 low; uniform vec3 high; uniform float rain; ${CRAYON} out vec4 o;
float fbm(vec2 p){ return noise(p)*.5+noise(p*2.1+7.)*.3+noise(p*4.3+19.)*.2; }
void main(){ vec3 d=normalize(ray); float az=atan(d.x,-d.z), y=d.y;
  vec3 c=mix(low,high,pow(smoothstep(-.03,.62,y),.72));
  // Heaped summer clouds: soft at the edge, flat and grey underneath, white where the sun is on them.
  vec2 u=d.xz/(max(y,0.)+.2)*1.05+vec2(tick*.006,0.); u+=vec2(fbm(u*1.9+3.),fbm(u*1.9+11.))*.35;
  float m=fbm(u)+.22*rain, puff=smoothstep(.5,.7,m)*smoothstep(.01,.12,y);
  float under=smoothstep(.45,.8,fbm(u+vec2(sun.x,sun.z)*.09+vec2(.0,.05))+.25*rain), g=grain(gl_FragCoord.xy*.6);
  vec3 cloud=mix(vec3(1.,.985,.95),mix(vec3(.74,.75,.80),low,.3),under*.8); cloud=mix(cloud,vec3(.45,.45,.5),smoothstep(g-.1,g+.3,under*.5)*.2);
  c=mix(c,vec3(.66,.68,.72),rain*.8); c=mix(c,cloud*mix(vec3(1.),wash,.6),puff*.9);
  // Two ranges of wooded hills. Trees roughen their crests, crayon runs down their sides, and the air pales them towards the foot: a flat blue band would be a lake.
  float far=.012+.044*noise(vec2(az*3.4,3.))+.020*noise(vec2(az*9.,9.))+.003*noise(vec2(az*70.,2.))+.02*smoothstep(.6,2.2,-az)*smoothstep(3.,2.2,-az);
  float nearer=.003+.026*noise(vec2(az*6.,21.))+.007*noise(vec2(az*17.,4.))+.003*noise(vec2(az*110.,5.)), slope=noise(vec2(az*46.+y*90.,y*60.)), tooth=(g-.5)*.10;
  c=mix(c,mix(haze*vec3(.94,.98,1.0),haze*vec3(.66,.74,.84),smoothstep(0.,far,y))+(slope-.5)*.07+tooth,(1.-smoothstep(far-.002,far+.002,y))*.9);
  c=mix(c,mix(haze*vec3(.93,.97,.90),haze*vec3(.62,.73,.62),smoothstep(-.004,nearer,y))+(slope-.5)*.09+tooth,1.-smoothstep(nearer-.0015,nearer+.0015,y));
  c=mix(c,haze*vec3(.93,.97,.90)+tooth,1.-smoothstep(-.004,.0,y));
  c=mix(c,haze,mist*(1.-smoothstep(.0,.16,y))*.7);
  o=vec4(c,1.); }`;

export const LAND_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 vp; out vec3 vN; out vec3 vW;
void main(){ vN=n; vW=p; gl_Position=vp*vec4(p,1.); }`;
export const LAND_FS = `#version 300 es
precision highp float; in vec3 vN; in vec3 vW; uniform sampler2D map; uniform sampler2D trod; uniform sampler2D words; uniform float names; uniform float now; ${CRAYON} out vec4 o;
void main(){ vec2 st=vW.xz/${(SHEET * 2).toFixed(1)}+.5; vec3 c=texture(map,st).rgb; float d=length(vW-eye);
  if(max(abs(vW.x)-72.,abs(vW.z)-70.)>0.){ o=vec4(air(c*vec3(.86,.93,.86)*(.9+.14*noise(vW.xz*.05))*wash,vW),1.); return; }
  float ripe=smoothstep(.02,.14,c.r-c.g)*step(c.b,.55), road=1.-smoothstep(.05,.1,distance(c,vec3(.918,.859,.714))), turf=(1.-road)*(1.-ripe);
  // Where a division has crossed, the crop lies flat and the earth shows.
  float first=texture(trod,vW.xz/vec2(144.,140.)+.5).r*255., worn=first<254.?smoothstep(first-.5,first+1.5,now):0.;
  // Close to, the wash breaks into the crayon's own strokes: blades and tufts, clover, a stone, stalks and stubble, hoof marks in the road.
  float close=1.-smoothstep(7.,30.,d);
  if(close>0.){ vec2 p=vW.xz, a1=mat2(.8,.6,-.6,.8)*p, a2=mat2(.6,-.8,.8,.6)*p;
    float keepIt=close*(1.-smoothstep(.35,1.1,max(fwidth(a1.x),fwidth(a1.y))*24.));
    float s1=smoothstep(.68,.76,noise(a1*vec2(34.,6.5))), s2=smoothstep(.7,.78,noise(a2*vec2(30.,7.)+31.)), s3=smoothstep(.6,.7,noise(p*vec2(30.,5.)+9.));
    c=mix(c,c*vec3(.84,.9,.74),s1*keepIt*.55*turf); c=mix(c,c*vec3(1.13,1.14,.9),s2*keepIt*.55*turf);
    c=mix(c,mix(c*vec3(.74,.66,.5),c*vec3(1.12,1.08,.8),step(.5,noise(p*vec2(9.,40.)))),s3*keepIt*.7*ripe*(1.-.6*worn));
    vec2 cell=floor(p*2.4), in2=fract(p*2.4)-.5; float h=hash(cell), r=length(in2-(vec2(hash(cell+7.),hash(cell+13.))-.5)*.5);
    if(h>.78){ float stone=step(.972,h); c=mix(c,mix(c*vec3(.74,.9,.66),vec3(.80,.78,.72)*(.8+.4*smoothstep(-.1,.1,in2.y)),stone),(1.-smoothstep(.09,.13,r*(1.+stone)))*close*turf*.85); }
    if(h>.6&&h<.7){ c=mix(c,mix(vec3(.97,.95,.84),vec3(.95,.8,.32),step(.655,h)),(1.-smoothstep(.028,.045,r))*close*turf*.9); } // daisies and buttercups
    c=mix(c,c*vec3(.84,.8,.74),smoothstep(.56,.68,noise(p*vec2(7.,11.)))*close*road*.7);
    c=mix(c,c*vec3(.86,.78,.6),step(.62,noise(p*vec2(28.,31.)))*keepIt*worn*.5); }
  c=mix(c,vec3(.72,.64,.47)*(.85+.3*noise(vW.xz*5.)),worn*(.34+.3*ripe));
  // The lettered names belong to the map seen from above; near the ground they are left off.
  vec4 L=texture(words,st); c=c*(1.-L.a*names)+L.rgb*names;
  c*=mix(vec3(.95,1.,.96),vec3(1.1,1.06,.98),smoothstep(.6,4.6,vW.y)); o=vec4(air(crayon(c,normalize(vN),vW.xz,1.),vW),1.); }`;

export const HOUSE_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 face;
layout(location=3) in vec3 at; layout(location=4) in vec3 size; layout(location=5) in float turn; layout(location=6) in vec3 wall; layout(location=7) in vec3 roof;
uniform mat4 vp; out vec3 vN; out vec3 vC; out vec4 vF; out vec3 vW;
void main(){ float c=cos(turn), s=sin(turn); mat3 r=mat3(c,0.,s, 0.,1.,0., -s,0.,c);
  vec3 w=r*(p*size)+at; vN=normalize(r*(n/size)); vC=face.z>.5?roof:wall; vF=face; vW=w; gl_Position=vp*vec4(w,1.); }`;
export const HOUSE_FS = `#version 300 es
precision highp float; in vec3 vN; in vec3 vC; in vec4 vF; in vec3 vW; ${CRAYON} out vec4 o;
void main(){ vec2 f=fwidth(vF.xy), e=min(vF.xy,1.-vF.xy)/f; float near=1.-smoothstep(.06,.3,max(f.x,f.y)); vec3 c=crayon(vC,normalize(vN),vW.xz+vW.y,1.);
  if(vF.z<.5&&vF.w>.5){ vec2 q=abs(fract(vF.xy*vec2(5.,2.))-vec2(.5,.45)); float pane=step(q.x,.13)*step(q.y,.2), frame=step(q.x,.19)*step(q.y,.26)-pane, bar=step(abs(q.x),.02)+step(abs(q.y-.02),.02);
    c=mix(c,vec3(.93,.9,.82)*wash,frame*.8*near); c=mix(c,mix(mix(vec3(.25,.27,.3),vec3(.5,.55,.6),step(.5,bar)),vec3(1.,.8,.4),night),pane*.8*near); c*=1.-.1*step(.5,fract(vF.y*9.))*near; }
  if(vF.z>.5) c*=.9+.14*step(.5,fract(vF.y*7.));
  float line=1.-smoothstep(.7,1.9,min(e.x,e.y)); o=vec4(air(mix(c,vec3(.15,.12,.1)*wash,line*(.3+.55*near)),vW),1.); }`;

// Fences, walls, boulders, stooks: plain coloured faces already in their places.
export const PROP_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; uniform mat4 vp; out vec3 vN; out vec3 vC; out vec3 vW;
void main(){ vN=n; vC=c; vW=p; gl_Position=vp*vec4(p,1.); }`;
export const PROP_FS = `#version 300 es
precision highp float; in vec3 vN; in vec3 vC; in vec3 vW; ${CRAYON} out vec4 o;
void main(){ vec3 n=normalize(vN); float rim=1.-abs(dot(n,normalize(eye-vW)));
  vec3 base=vC; if(abs(vC.r-vC.g)<.06&&vC.r>.5&&vC.r<.85){ float l=noise(vW.xz*5.+vW.y*7.), m=noise(vW.xz*17.+vW.y*13.); base=mix(base,vec3(.62,.68,.52),smoothstep(.55,.7,l)*.45); base*=.9+.2*m; base=mix(base,vec3(.86,.85,.8),smoothstep(.72,.8,m)*.35); }
  vec3 c=crayon(base,n,vW.xz*3.+vW.y*5.,1.); c=mix(c,vec3(.17,.14,.12)*wash,smoothstep(.75,.97,rim)*.4); o=vec4(air(c,vW),1.); }`;

export const MAN_VS = `#version 300 es
layout(location=0) in vec3 p0; layout(location=1) in vec3 n0; layout(location=2) in vec3 c0; layout(location=3) in float joint;
// at: place and size. go: way he faces, stride, how hard the legs work, lean. act: aim, ram, kneel, fallen. own: luck, faded, carry, kick.
layout(location=4) in vec4 at; layout(location=5) in vec4 go; layout(location=6) in vec4 act; layout(location=7) in vec4 own;
uniform mat4 vp; uniform vec3 sun; uniform float casts; uniform float tick; uniform float role; uniform vec3 eye;
out vec3 tint;
// No two men were dressed alike, least of all in Lee's army: jackets of grey, butternut and brown, blankets of any colour.
// From high above, the far figure keeps the plain red and blue of the page's key.
vec3 dress(vec3 c){ float a=fract(own.x*7.31), b=fract(own.x*13.7);
  if(distance(c,vec3(.659,.627,.573))<.02) c=a<.38?vec3(.6,.59,.57):a<.74?vec3(.66,.55,.38):vec3(.5,.42,.33);
  else if(distance(c,vec3(.71,.341,.247))<.02) c=b<.62?vec3(.66,.22,.165):b<.82?vec3(.45,.36,.28):vec3(.74,.7,.6);
  else if(distance(c,vec3(.659,.22,.165))<.02) c=mix(b<.55?c:b<.8?vec3(.64,.47,.33):vec3(.58,.54,.5),c,smoothstep(16.,34.,eye.y));
  else if(distance(c,vec3(.184,.341,.533))<.02) c*=.8+.4*a;
  else if(distance(c,vec3(.612,.447,.282))<.02) c=a<.36?c:a<.58?vec3(.45,.27,.17):a<.74?vec3(.36,.28,.22):a<.88?vec3(.7,.5,.3):vec3(.66,.64,.61); // bays, browns, a chestnut, a few greys
  else if(distance(c,vec3(1.,0.,1.))<.02) c=a<.34?vec3(.75,.16,.14):a<.67?vec3(.93,.9,.82):vec3(.2,.5,.3);
  return c; } out vec3 N; out vec3 pos; out vec3 look; out vec3 raw; out vec3 kind;
vec3 p, n; const float PI=3.14159265;
void tip(float y, float z, float a){ float c=cos(a), s=sin(a); vec2 q=p.yz-vec2(y,z); p.yz=vec2(y,z)+vec2(q.x*c-q.y*s,q.x*s+q.y*c); n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c); }
void roll(float a){ float c=cos(a), s=sin(a); p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c); n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c); }
void turn(float a){ float c=cos(a), s=sin(a); p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c); n.xz=vec2(n.x*c-n.z*s,n.x*s+n.z*c); }
// The musket in one of its places: slid along its own length, leant, and set down at a point of the body.
vec3 held(vec3 q, float slide, float a, vec3 to){ q.y+=slide; float c=cos(a), s=sin(a); return vec3(q.x, q.y*c-q.z*s, q.y*s+q.z*c)+to; }

void man(int j){
  float step=go.y, g=go.z, aim=act.x, ram=act.y, kneel=act.z, fell=act.w, luck=own.x, carry=own.z; int r0=int(role+.5);
  float s=(j&1)==1?1.:-1.;
  if(j>1&&j<6){
    // A foot swings forward in the air with its knee bent and goes back straight, on the ground.
    float a=step+(s>0.?PI:0.), swing=sin(a)*.5*min(g,1.5), knee=-max(0.,cos(a))*.95*min(g,1.5)-go.w*.5;
    swing=mix(swing,s>0.?-.22:.26,max(aim,ram)*(1.-min(1.,g))*(1.-kneel));
    swing=mix(swing,s<0.?1.35:.05,kneel); knee=mix(knee,s<0.?-1.35:-1.5,kneel);
    swing=mix(swing,s*.3*(luck-.3),fell); knee=mix(knee,-.6*fract(luck*7.+s*.3),fell);
    if(j>3) tip(.27,0.,knee);
    tip(.47,0.,swing+go.w*.35);
  } else {
    // Arms: x swings at the shoulder, y bends the elbow. r is the right arm, l the left.
    float beat=sin(step*2.), stroke=sin(tick*7.+luck*9.);
    vec2 r=vec2(.16,1.25), l=vec2(sin(step)*.4*min(g,1.3),.25+.3*max(0.,g-.9));
    r=mix(r,vec2(-.15,.85),carry); l=mix(l,vec2(.75,.7),carry);
    r=mix(r,vec2(.9,1.42),aim); l=mix(l,vec2(1.42,.16),aim);
    r=mix(r,vec2(1.55+.4*stroke,.7),ram); l=mix(l,vec2(.7,.9),ram);
    if(r0==1){ float call=max(aim,.8*smoothstep(.2,.8,sin(tick*.8+luck*20.))); r=mix(vec2(.1,1.4),vec2(2.5+.25*sin(tick*3.+luck*9.),.25),call); l=vec2(.1,.3); }
    if(r0==2){ float d=tick*13.+luck*6.; r=vec2(.35,1.15+.35*sin(d)); l=vec2(.35,1.15-.35*sin(d)); }
    if(r0==3){ r=vec2(.95,.75); l=vec2(.85,.95); }
    if(r0==5){ r=mix(vec2(.1,.3),vec2(1.+.45*stroke,.35),ram); l=mix(vec2(.1,.3),vec2(.9+.45*stroke,.4),ram); }
    if(r0==6) l=vec2(.12+.04*beat,1.85); // an arm in a sling
    r=mix(r,vec2(1.1+luck*1.6,.35),fell); l=mix(l,vec2(2.4-luck*1.4,.5),fell);
    bool right=s>0.; vec2 q=right?r:l;
    if(j>5&&j<10){ if(j>7) tip(.62,0.,q.y); tip(.79,0.,q.x); if(!right) p.x+=.18*max(aim,ram)*smoothstep(.02,-.3,p.z); if(right) p.x-=.08*aim*smoothstep(0.,-.2,p.z); }
    if(j==10){
      if(r0==5) p*=0.;
      vec3 a=held(p,.3,.26+.04*beat*min(g,1.),vec3(.17,.5,-.09)), b=held(p,0.,-1.2,vec3(.16,.56,-.1));
      vec3 c=held(p,.3,-PI*.5+.22*own.w+.04*(luck-.5),vec3(.115,.8,-.02+.05*own.w)), d=held(p,.3,.05,vec3(.03,-.2*(1.-kneel)+.2*kneel,-.2));
      p=mix(mix(mix(a,b,carry),c,aim),d,ram); p=mix(p,held(p0,.3,1.45,vec3(.25,.1,.1)),fell);
    }
    if(j==12){ p=ram>.5?p+vec3(.03,.72+.2*stroke,-.214):vec3(0.); }
    if(j==11){ float k=clamp((p.z+.17)/.92,0.,1.); p.x+=sin(k*6.5-tick*4.6-at.x)*.09*k; p.y-=k*k*.1*(1.-.5*min(1.,g)); n.z+=cos(k*6.5-tick*4.6-at.x)*.6*k; }
    if(j==1) turn(sin(tick*.45+luck*40.)*.45*(1.-min(1.,g*2.))*(1.-aim)*(1.-fell));
    float lean=-.05*g-go.w-.1*aim*(1.-kneel)-.22*ram*float(r0==5)+(luck-.5)*.06;
    tip(.47,0.,mix(lean,.1,fell));
  }
  p.y-=.2*kneel; p.x*=1.+(luck-.5)*.12; p.y+=.022*g*abs(cos(step));
  // Hit: thrown back or pitched forward, and down.
  if(fell>0.){ float side=luck>.55?1.:-1.; tip(0.,0.,side*1.5*fell*fell); roll((fract(luck*13.)-.5)*1.1*fell); p.y=max(p.y,0.)*mix(1.,.8,fell)+.03*fell; }
}

void horse(int j){
  float step=go.y, g=go.z, fell=act.w, luck=own.x, run=smoothstep(.95,1.5,g);
  if(j>25&&j<30){ int k=j-26; float walk=k==0?0.:k==1?PI:k==2?4.71:1.57, z=k>1?.42:-.33; tip(.74,z,sin(step+walk)*(.4+.3*run)*min(g,1.1)); }
  else if(j==21) tip(.8,-.36,.07*sin(step*2.)*min(g,1.)-.25*run+.12*sin(tick*.6+luck*30.)*(1.-min(1.,g)));
  else if(j==22){ float k=clamp((.84-p0.y)/.54,0.,1.); p.x+=sin(tick*4.5+luck*30.-k*3.)*.07*k; tip(.84,.54,-(.15+.5*min(g,1.))); }
  p.y+=.07*run*max(0.,sin(step+.6));
  if(fell>0.){ roll((luck>.5?1.:-1.)*1.42*fell*fell); p.y=max(p.y,0.)*.86+.04; }
}

void main(){
  p=p0; n=n0; int j=int(joint+.5);
  if(j<20) man(j); else if(j<34) horse(j); else { if(j==34) tip(.27,p0.z>0.?.5:-.5,-own.w); p.z+=go.y; if(go.w!=0.) tip(.3,0.,-go.w); } // a gun stands on its slope, not level across it
  turn(go.x); vec3 w=p*at.w+at.xyz;
  if(casts>.5){ vec2 away=-normalize(sun.xz+1e-4); float h=max(0.,w.y-at.y); w=vec3(w.x+away.x*h*min(1.15,length(sun.xz)/max(sun.y,.12)),at.y+.03,w.z+away.y*h*min(1.15,length(sun.xz)/max(sun.y,.12))); }
  // For the hand that draws the face, the buttons and the folds: the place on the still model, and what is there (head, coat front, cloth).
  bool coat=distance(c0,vec3(.184,.341,.533))<.02||distance(c0,vec3(.659,.627,.573))<.02, legs=distance(c0,vec3(.561,.69,.8))<.02||distance(c0,vec3(.612,.541,.424))<.02;
  raw=j==23?p0-vec3(0.,.53,.06):p0; kind=vec3(j!=1&&j!=23?0.:distance(c0,vec3(.875,.682,.541))<.012?1.:distance(c0,vec3(.89,.71,.58))<.012?2.:0., j==0&&coat?1.:0., j<10&&(coat||legs)?1.:0.);
  tint=dress(c0); N=n; pos=w; look=vec3(own.y,own.x,own.w*step(joint,13.));
  gl_Position=vp*vec4(w,1.); if(casts>.5) gl_Position.z-=.004*gl_Position.w;
}`;

export const MAN_FS = `#version 300 es
precision highp float; in vec3 tint; in vec3 N; in vec3 pos; in vec3 look; in vec3 raw; in vec3 kind; uniform float casts; ${CRAYON} out vec4 o;
float mark(float d, float soft){ float w=max(length(vec2(dFdx(d),dFdy(d))),soft); return 1.-smoothstep(-w,w,d); }
// A face: hair and beard as the wearer's luck has them, brows, eyes, a mouth.
vec3 faceAt(vec3 skin, vec3 p, float luck, bool shaved){
  float x=abs(p.x), y=p.y, front=smoothstep(.0,-.03,p.z), shade=fract(luck*5.7), cut=shaved?1.:fract(luck*9.3);
  vec3 hair=shade<.36?vec3(.20,.14,.11):shade<.68?vec3(.36,.24,.15):shade<.9?vec3(.60,.43,.26):vec3(.62,.59,.55); hair*=.78+.5*noise(vec2(atan(p.x,p.z)*22.,y*60.));
  vec3 c=skin*mix(.92,1.06,fract(luck*3.1)); c=mix(c,c*vec3(1.03,.80,.72),front*(1.-smoothstep(.006,.02,length(vec2(x-.034,(y-.902)*1.1))))*.55);
  float jaw=.893+.55*max(0.,x-.036), chin=y-jaw, lip=max(abs(y-.8935-.12*x)-.0042,x-.021);
  if(cut<.42) c=mix(c,hair,smoothstep(.02,.0,p.z)*mark(max(chin,.002-length(vec2(x*.5,y-.8855))),.0008));                 // a full beard, the mouth left clear
  else if(cut<.62) c=mix(c,hair,front*mark(max(abs(x)-.016,y-.876),.0008));                                               // a tuft on the chin
  if(cut<.8) c=mix(c,hair,front*mark(lip,.0006));                                                                         // a moustache
  c=mix(c,hair,max(mark(max(.012-p.z-.02*smoothstep(.9,.94,y),.872-y),.001),mark(max(abs(p.z-.0)-.012,.9-y),.001)*step(.045,x))); // hair behind, and before the ear
  float eye=length(vec2((x-.0235)/.0112,(y-.9235)/.0052))-1.;
  c=mix(c,c*.72,front*mark(length(vec2((x-.0235)/.017,(y-.9245)/.0095))*.01-.01,.0006)*.6);
  c=mix(c,vec3(.93,.90,.84),front*mark(eye*.0052,.0004)); c=mix(c,vec3(.13,.11,.11),front*mark(max(length(vec2(x-.0225,y-.9238))-.0044,eye*.0052),.0004));
  c=mix(c,vec3(.16,.12,.11),front*mark(abs(eye*.0052)-.0008,.0004)*smoothstep(.921,.925,y));
  c=mix(c,hair*.8,front*mark(max(abs(y-.9365-.1*(x-.0235))-.0021,abs(x-.024)-.0125),.0005));
  return mix(c,vec3(.46,.22,.19),front*mark(max(abs(y-.8845)-.0013,x-.0135),.0005)*.8); }
void main(){
  if(casts>.5){ o=vec4(mix(vec3(1.),vec3(.60,.60,.72),.62*(1.-smoothstep(fogd.x,fogd.y,length(pos-eye)))),1.); return; }
  vec3 n=normalize(N), V=normalize(eye-pos); float d=dot(n,sun), g=grain(gl_FragCoord.xy*.55+look.y*40.);
  float lit=smoothstep(-.2,.3,d+(g-.5)*.3), far=length(pos-eye), close=1.-smoothstep(6.,11.,far);
  vec3 c=tint*(.9+look.y*.2);
  if(kind.x>.5) c=faceAt(tint,raw,look.y,kind.x>1.5);
  if(close>0.){
    if(kind.y>.5&&raw.z<0.&&raw.y<.81){ // the coat's opening and its four buttons
      float open=mark(abs(raw.x-.006)-.0012,.0006), button=mark(length(vec2(raw.x+.004,mod(raw.y-.575,.066)-.033))-.0062,.0006)*step(.54,raw.y);
      c=mix(c,vec3(.15,.12,.11),open*.7*close); c=mix(c,vec3(.80,.62,.30),button*close); }
    if(kind.z>.5){ // folds: short ink strokes that follow the cloth round
      float a=atan(raw.x-sign(raw.x)*.07*step(raw.y,.47),raw.z), f=noise(vec2(a*2.2+look.y*30.,raw.y*17.+a*1.3)), fold=1.-smoothstep(.0,.05,abs(f-.5));
      c*=1.-.34*fold*smoothstep(.35,.65,noise(vec2(a*5.,raw.y*9.+look.y*50.)))*close; } } c=mix(c,vec3(.62,.6,.53),look.x*.72);
  c*=mix(.66,1.1,lit); c=mix(c,vec3(.17,.14,.13),smoothstep(g-.15,g+.3,(1.-lit)*.7)*.3);
  // The drawn line: ink where the form turns away from the eye.
  c=mix(c,vec3(.15,.12,.11),smoothstep(mix(.55,.74,close),mix(.88,.93,close),1.-abs(dot(n,V)))*.85);
  c+=vec3(.7,.45,.15)*look.z*(.25+.75*night);
  o=vec4(air(c*wash,pos),1.); }`;

// Drawings from the sheet (trees, smoke, flashes): one quad each, turned to the camera. A tree the artist stands under is left out.
export const DRAWING_VS = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 at; layout(location=2) in vec4 look; layout(location=3) in vec4 tint;
uniform mat4 vp; uniform vec3 right; uniform vec3 up; uniform vec3 eye; uniform float pull; uniform vec2 grid; uniform float cut; uniform vec4 aim; uniform sampler2D trod; uniform float now; uniform float tick;
out vec2 uv; out vec4 vT; out vec3 vW; out float keep;
void main(){ float w=at.w*look.y, h=at.w*look.z, lean=0.; keep=1.;
  if(cut>.5){ vec2 rel=at.xz-eye.xz; float d=length(rel);
    if(tint.a>1.5){ // a crop or a tuft: it lies down where a division has crossed, and is not drawn far off
      float first=texture(trod,at.xz/vec2(144.,140.)+.5).r*255.; if(first<254.) h*=1.-(look.w<.015?.78:.3)*smoothstep(first-.5,first+1.5,now); // corn and wheat stay down, grass springs back
      keep=1.-smoothstep(24.,32.,d); lean=sin(tick*1.3+at.x*2.+at.z)*.02; }
    else { // a tree: none may stand between the artist and what he is drawing, nor right over his head
      float along=dot(rel,aim.xy), side=abs(rel.x*aim.y-rel.y*aim.x);
      float wood=step(1.5,aim.w); // in the woods on Culp's Hill he draws from among the trunks: only a narrow way is cleared
      float open=max(smoothstep(1.,1.7,side/(mix(1.4,.6,wood)+max(along,0.)*mix(.3,.08,wood))),smoothstep(aim.z+.8,aim.z+3.4,along)); if(along<0.) open=1.;
      keep=mix(1.,open,min(aim.w,1.))*smoothstep(mix(5.,1.6,wood),mix(9.,3.2,wood),d); lean=sin(tick*.7+at.x+at.z*.7)*.012; } }
  vec3 p=at.xyz+right*((q.x-.5)*w+lean*(q.y-look.w)*h)+up*(q.y-look.w)*h;
  vec2 c=vec2(mod(look.x,grid.x),floor(look.x/grid.x)); uv=(c+vec2(q.x,1.-q.y))/grid; vT=tint; vW=p;
  gl_Position=vp*vec4(p,1.); vec4 near=vp*vec4(p+normalize(eye-p)*pull*(tint.a>1.5&&cut>.5?.1:1.),1.); gl_Position.z=near.z/near.w*gl_Position.w; }`;
export const DRAWING_FS = `#version 300 es
precision highp float; in vec2 uv; in vec4 vT; in vec3 vW; in float keep; uniform sampler2D map; uniform float cut; ${CRAYON} out vec4 o;
void main(){ vec4 c=texture(map,uv); float f=smoothstep(fogd.x,fogd.y,length(vW-eye))*.9;
  if(cut>.5){ float a=clamp((c.a-.4)/max(fwidth(c.a),.0001)+.5,0.,1.)*keep; if(a<.03) discard; o=vec4(air(c.rgb/max(c.a,.01)*vT.rgb*wash,vW),a); }
  else { float a=c.a*vT.a; o=vec4(mix(c.rgb*vT.rgb*wash*vT.a,haze*a,f*.6),a); } }`;

// Rain on 4 July: slanting strokes over the whole print, and a grey veil.
export const RAIN_FS = `#version 300 es
precision highp float; uniform float tick; uniform float rain; uniform vec3 haze; out vec4 o;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){ vec2 p=gl_FragCoord.xy/700.; p.x+=p.y*.2; float a=0.;
  for(int i=0;i<2;i++){ float n=float(i), col=floor(p.x*(150.+n*90.)); float ph=fract(p.y*(1.1+n*.5)+tick*(1.6+hash(vec2(col,n))*1.2)+hash(vec2(col,n+3.)));
    a+=step(.78,hash(vec2(col,n+9.)))*smoothstep(0.,.06,ph)*smoothstep(.34,.1,ph)*(.5-.2*n); }
  a=(a*.55+.14)*rain; o=vec4(mix(haze,vec3(.93,.95,.98),.7)*a,a); }`;
