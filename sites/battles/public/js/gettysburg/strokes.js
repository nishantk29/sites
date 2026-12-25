// The shaders of the print. One crayon for everything: a flat hand-laid wash, the stone's grain rubbed into the shaded side, and an
// ink line where a form turns away. MAN_VS swings every joint of a man, a horse or a gun from what figures.js says he is doing,
// and the same sum lays his shadow on the ground.
import { SHEET, CELLS, ROWS } from './paint.js';

export const CRAYON = `
uniform vec3 sun; uniform vec3 wash; uniform float night; uniform vec3 eye; uniform vec3 haze; uniform vec2 fogd;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float grain(vec2 w){ float px=sqrt(length(dFdx(w))*length(dFdy(w)))*1.5; float l=log2(1./px), a=floor(l), f=l-a;
  return mix(noise(w*exp2(a)),noise(w*exp2(a+1.)+17.),f); }
// Distance pales everything towards the colour of the far hills, as a printer's blue tint stone did.
vec3 air(vec3 c, vec3 p){ float d=length(p-eye); return mix(c,haze,smoothstep(fogd.x,fogd.y,d)*.9); }
vec3 crayon(vec3 colour, vec3 N, vec2 w, float bare){
  float flatLight=max(sun.y,.2), light=dot(N,sun);
  float dark=(clamp(.06+(flatLight-light)*1.5,0.,.9)+night*.06)*bare;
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
precision highp float; in vec3 ray; uniform float tick; uniform vec3 low; uniform vec3 high; ${CRAYON} out vec4 o;
float fbm(vec2 p){ return noise(p)*.5+noise(p*2.1+7.)*.3+noise(p*4.3+19.)*.2; }
void main(){ vec3 d=normalize(ray); float az=atan(d.x,-d.z), y=d.y;
  vec3 c=mix(low,high,smoothstep(0.,.42,y));
  vec2 u=d.xz/(max(y,0.)+.16)*1.25+vec2(tick*.006,0.); float m=fbm(u), puff=smoothstep(.5,.62,m)*smoothstep(.0,.07,y);
  float under=smoothstep(.5,.75,fbm(u+vec2(.0,.09))), g=grain(gl_FragCoord.xy*.6);
  vec3 cloud=mix(vec3(1.,.985,.94),mix(vec3(.80,.78,.80),low,.35),under*.75); cloud=mix(cloud,vec3(.45,.43,.45),smoothstep(g-.1,g+.3,under*.55)*.25);
  c=mix(c,cloud*mix(vec3(1.),wash,.6),puff*.92);
  float far=.016+.030*noise(vec2(az*4.,3.))+.012*noise(vec2(az*11.,9.))+.02*smoothstep(.6,2.2,-az)*smoothstep(3.,2.2,-az);
  float nearer=.004+.016*noise(vec2(az*7.,21.));
  if(y<far) c=mix(haze*vec3(.70,.80,1.02),haze,smoothstep(far,0.,y)*.6);
  if(y<nearer) c=mix(haze*vec3(.78,.9,.86),haze,.35);
  if(y<0.) c=haze*vec3(.93,.98,.90);
  o=vec4(c,1.); }`;

export const LAND_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 vp; out vec3 vN; out vec3 vW;
void main(){ vN=n; vW=p; gl_Position=vp*vec4(p,1.); }`;
export const LAND_FS = `#version 300 es
precision highp float; in vec3 vN; in vec3 vW; uniform sampler2D map; uniform sampler2D trod; uniform float now; ${CRAYON} out vec4 o;
void main(){ vec3 c=texture(map,vW.xz/${(SHEET * 2).toFixed(1)}+.5).rgb; float d=length(vW-eye);
  if(max(abs(vW.x)-72.,abs(vW.z)-70.)>0.){ o=vec4(air(mix(c,haze,.5)*wash,vW),1.); return; }
  // Close to, the wash breaks into strokes: blades in the meadow, stalks in the wheat.
  float close=1.-smoothstep(14.,60.,d), ripe=smoothstep(.02,.14,c.r-c.g)*step(c.b,.55);
  float blades=noise(vW.xz*vec2(9.,34.))*.6+noise(vW.xz*vec2(41.,11.))*.4;
  c*=1.+(blades-.5)*(.22+.25*ripe)*close; c=mix(c,c*vec3(1.08,1.02,.8),ripe*close*.4*step(.55,blades));
  // Where a division has crossed, the crop lies flat and the earth shows.
  float first=texture(trod,vW.xz/vec2(144.,140.)+.5).r*255., worn=first<254.?smoothstep(first-.5,first+1.5,now):0.;
  c=mix(c,vec3(.72,.64,.47)*(.85+.3*noise(vW.xz*5.)),worn*(.34+.3*ripe));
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
  if(vF.z<.5&&vF.w>.5){ vec2 q=abs(fract(vF.xy*vec2(4.,2.))-.5); if(q.x<.16&&q.y<.26) c=mix(c,mix(vec3(.2,.17,.15),vec3(1.,.8,.4),night),.75*near); }
  if(vF.z>.5) c*=.9+.14*step(.5,fract(vF.y*7.));
  float line=1.-smoothstep(.7,1.9,min(e.x,e.y)); o=vec4(air(mix(c,vec3(.15,.12,.1)*wash,line*(.3+.55*near)),vW),1.); }`;

// Fences, walls, boulders, stooks: plain coloured faces already in their places.
export const PROP_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; uniform mat4 vp; out vec3 vN; out vec3 vC; out vec3 vW;
void main(){ vN=n; vC=c; vW=p; gl_Position=vp*vec4(p,1.); }`;
export const PROP_FS = `#version 300 es
precision highp float; in vec3 vN; in vec3 vC; in vec3 vW; ${CRAYON} out vec4 o;
void main(){ vec3 n=normalize(vN); float rim=1.-abs(dot(n,normalize(eye-vW)));
  vec3 c=crayon(vC,n,vW.xz*3.+vW.y*5.,1.); c=mix(c,vec3(.17,.14,.12)*wash,smoothstep(.7,.95,rim)*.5); o=vec4(air(c,vW),1.); }`;

export const MAN_VS = `#version 300 es
layout(location=0) in vec3 p0; layout(location=1) in vec3 n0; layout(location=2) in vec3 c0; layout(location=3) in float joint;
// at: place and size. go: way he faces, stride, how hard the legs work, lean. act: aim, ram, kneel, fallen. own: luck, faded, carry, kick.
layout(location=4) in vec4 at; layout(location=5) in vec4 go; layout(location=6) in vec4 act; layout(location=7) in vec4 own;
uniform mat4 vp; uniform vec3 sun; uniform float casts; uniform float tick; uniform float role;
out vec3 tint; out vec3 N; out vec3 pos; out vec2 look;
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
  if(j<20) man(j); else if(j<34) horse(j); else p.z+=go.y;
  turn(go.x); vec3 w=p*at.w+at.xyz;
  if(casts>.5){ vec2 away=-normalize(sun.xz+1e-4); float h=max(0.,w.y-at.y); w=vec3(w.x+away.x*h*min(2.6,length(sun.xz)/max(sun.y,.12)),at.y+.03,w.z+away.y*h*min(2.6,length(sun.xz)/max(sun.y,.12))); }
  tint=c0; N=n; pos=w; look=vec2(own.y,own.x);
  gl_Position=vp*vec4(w,1.); if(casts>.5) gl_Position.z-=.004*gl_Position.w;
}`;

export const MAN_FS = `#version 300 es
precision highp float; in vec3 tint; in vec3 N; in vec3 pos; in vec2 look; uniform float casts; ${CRAYON} out vec4 o;
void main(){
  if(casts>.5){ o=vec4(mix(vec3(1.),vec3(.60,.60,.72),.8*(1.-smoothstep(fogd.x,fogd.y,length(pos-eye)))),1.); return; }
  vec3 n=normalize(N), V=normalize(eye-pos); float d=dot(n,sun), g=grain(gl_FragCoord.xy*.55+look.y*40.);
  float lit=smoothstep(-.2,.3,d+(g-.5)*.3);
  vec3 c=tint*(.9+look.y*.2); c=mix(c,vec3(.62,.6,.53),look.x*.72);
  c*=mix(.66,1.1,lit); c=mix(c,vec3(.17,.14,.13),smoothstep(g-.15,g+.3,(1.-lit)*.7)*.3);
  // The drawn line: ink where the form turns away from the eye.
  c=mix(c,vec3(.15,.12,.11),smoothstep(.55,.88,1.-abs(dot(n,V)))*.85);
  o=vec4(air(c*wash,pos),1.); }`;

// Drawings from the sheet (trees, smoke, flashes): one quad each, turned to the camera.
export const DRAWING_VS = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 at; layout(location=2) in vec4 look; layout(location=3) in vec4 tint;
uniform mat4 vp; uniform vec3 right; uniform vec3 up; uniform vec3 eye; uniform float pull; out vec2 uv; out vec4 vT; out vec3 vW;
void main(){ float w=at.w*look.y, h=at.w*look.z; vec3 p=at.xyz+right*(q.x-.5)*w+up*(q.y-look.w)*h;
  vec2 c=vec2(mod(look.x,${CELLS}.),floor(look.x/${CELLS}.)); uv=(c+vec2(q.x,1.-q.y))/vec2(${CELLS}.,${ROWS}.); vT=tint; vW=p;
  gl_Position=vp*vec4(p,1.); vec4 near=vp*vec4(p+normalize(eye-p)*pull,1.); gl_Position.z=near.z/near.w*gl_Position.w; }`;
export const DRAWING_FS = `#version 300 es
precision highp float; in vec2 uv; in vec4 vT; in vec3 vW; uniform sampler2D map; uniform float cut; ${CRAYON} out vec4 o;
void main(){ vec4 c=texture(map,uv); float f=smoothstep(fogd.x,fogd.y,length(vW-eye))*.9;
  if(cut>.5){ float a=(c.a-.45)/max(fwidth(c.a),.0001)+.5; if(a<=0.||length(vW.xz-eye.xz)<11.) discard; // a tree the artist stands under is left out o=vec4(mix(c.rgb/max(c.a,.01)*vT.rgb*wash,haze,f),clamp(a,0.,1.)); }
  else { float a=c.a*vT.a; o=vec4(mix(c.rgb*vT.rgb*wash*vT.a,haze*a,f*.6),a); } }`;
