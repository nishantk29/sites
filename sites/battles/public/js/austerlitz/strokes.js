// The shader that moves the people: every joint of a man, a horse or a gun is swung here, from what troops.js says each one is
// doing. The same sum draws the figure and its shadow, so a shadow always takes the step its owner takes.
import { NOISE, AIR } from './shaders.js';

// Read the height of the ground between four samples of the height sheet, so that a long shadow lies along the slope it falls on.
const GROUND = `
uniform sampler2D high;
float tall(ivec2 q){ vec4 t=texelFetch(high,clamp(q,ivec2(0),ivec2(400)),0); return (t.r*65280.+t.g*255.)/65535.*22.-3.; }
float groundAt(vec2 p){ vec2 g=(p+100.)*2.; ivec2 i=ivec2(floor(g)); vec2 f=g-floor(g); return mix(mix(tall(i),tall(i+ivec2(1,0)),f.x),mix(tall(i+ivec2(0,1)),tall(i+ivec2(1,1)),f.x),f.y); }
`;

export const TROOP_VS = `#version 300 es
layout(location=0) in vec3 p0; layout(location=1) in vec3 n0; layout(location=2) in vec3 c0; layout(location=3) in float joint;
// at: place and size. go: way it faces, stride, how hard the legs work, slope it lies on. act: aim, thrust, ramrod, fallen. own: luck, trade, kick, how far his colours have faded.
layout(location=4) in vec4 at; layout(location=5) in vec4 go; layout(location=6) in vec4 act; layout(location=7) in vec4 own;
uniform mat4 vp; uniform vec3 sun; uniform float casts; uniform sampler2D shade; uniform float day; uniform float time; uniform float tick;
${NOISE}${AIR}${GROUND}
out vec3 tint; out vec3 N; out vec4 fog; out vec3 pos; out vec3 look; // look: light, faded, luck
vec3 p, n;
void tip(float y, float z, float a){ float c=cos(a), s=sin(a); vec2 q=p.yz-vec2(y,z); p.yz=vec2(y,z)+vec2(q.x*c-q.y*s,q.x*s+q.y*c); n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c); }
void roll(float a){ float c=cos(a), s=sin(a); p.xy=vec2(p.x*c-p.y*s,p.x*s+p.y*c); n.xy=vec2(n.x*c-n.y*s,n.x*s+n.y*c); }
void turn(float a){ float c=cos(a), s=sin(a); p.xz=vec2(p.x*c-p.z*s,p.x*s+p.z*c); n.xz=vec2(n.x*c-n.z*s,n.x*s+n.z*c); }
const float PI=3.14159265;

void man(int j){
  float step=go.y, g=go.z, aim=act.x, thrust=act.y, ram=act.z, fell=act.w, luck=own.x; int trade=int(own.y+.5);
  float s=(j&1)==1?1.:-1., up=1.-smoothstep(.0,.5,fell);
  // Legs. A foot swings forward in the air with its knee bent and goes back straight, on the ground.
  if(j>1&&j<6){
    float a=step+(s>0.?PI:0.), swing=sin(a)*.44*min(g,1.45), knee=-max(0.,cos(a))*.95*min(g,1.5)-.1*max(0.,g-1.)*3.;
    swing=mix(swing,s>0.?-.30:.34,max(aim,thrust*(1.-min(1.,g)))*(1.-min(1.,g))); if(s<0.) knee-=.30*max(aim,thrust)*(1.-min(1.,g));
    swing=mix(swing,s*.32*(luck-.3),fell); knee=mix(knee,-.55*fract(luck*7.+s*.3),fell);
    if(j>3) tip(.26,0.,knee);
    tip(.47,0.,swing);
  } else {
    // Arms: r is the right one, l the left; x is the shoulder, y the elbow.
    float beat=sin(step*2.), sway=sin(tick*.7+luck*20.)*.03; vec2 r=vec2(.22+sway,1.42), l=vec2(sin(step)*.42*min(g,1.3),.28+.3*max(0.,g-.9)); float hold=.12+luck*.10+.05*beat*min(1.,g), across=.172, drop=0.;
    r=mix(r,vec2(.92,1.42),aim); l=mix(l,vec2(1.42,.18),aim); hold=mix(hold,-PI*.5+.05*(luck-.5)+.30*own.z,aim); across=mix(across,.10,aim);
    float jab=thrust*(1.-min(1.,g))*max(0.,sin(time*4.2+luck*30.));
    r=mix(r,vec2(-.25+.55*jab,1.30-.4*jab),thrust); l=mix(l,vec2(.55+.4*jab,.95-.4*jab),thrust); hold=mix(hold,-1.32,thrust); across=mix(across,.12,thrust);
    float stroke=sin(time*7.+luck*9.); r=mix(r,vec2(1.75+.35*stroke,.75),ram); l=mix(l,vec2(.62,1.25),ram); hold=mix(hold,.06,ram); across=mix(across,.02,ram); drop=ram*.12;
    if(trade==1){ r=vec2(.05+.1*luck,.25); l=vec2(.05,.3); }                                                       // laid his musket down
    if(trade==2){ float d=time*13.+luck*6.; r=vec2(.35,1.15+.35*sin(d)); l=vec2(.35,1.15-.35*sin(d)); }             // drummer
    if(trade==3){ float call=max(max(aim,thrust),.75*smoothstep(.55,.9,sin(time*.8+luck*20.))); r=mix(vec2(.10,1.5),vec2(2.5+.25*sin(time*3.+luck*9.),.25),call); } // officer
    if(trade==4){ r=vec2(.95,.75); l=vec2(.85,.95); }                                                                 // colours
    if(trade==5){ r=vec2(.35+.75*thrust+.1*sin(tick+luck*9.),.45); l=vec2(.30+.8*thrust,.5); }                        // gunner
    r=mix(r,vec2(1.1+luck*1.6,.35),fell); l=mix(l,vec2(2.4-luck*1.4,.5),fell);
    bool right=s>0.; vec2 q=right?r:l;
    if(j>5&&j<10){ if(j>7) tip(.62,0.,q.y); tip(.79,0.,q.x); if(!right) p.x+=.20*max(max(aim,thrust*.7),ram)*smoothstep(.02,-.30,p.z); if(right) p.x-=(.172-across)*smoothstep(.0,-.2,p.z); }
    if(j==10){
      if(trade==1||trade==5) p*=0.;
      p.y-=drop; tip(0.,0.,hold); p.x+=across;
      vec2 e=vec2(-.17,0.), h=vec2(-.19,0.); h=vec2(h.x*cos(r.y),h.x*sin(r.y)); vec2 k=e+h; k=vec2(k.x*cos(r.x)-k.y*sin(r.x),k.x*sin(r.x)+k.y*cos(r.x));
      p.yz+=mix(vec2(.79,0.)+k,vec2(.12,.1),fell); p.z+=.06*own.z;
    }
    if(j==11){ float k=clamp((p.z+.19)/.86,0.,1.); p.z=mix(p.z,-.19+(p.z+.19)*.45,fell); p.x+=sin(k*6.5-tick*4.6-at.x)*.085*k; p.y-=k*k*.10*(1.-.5*min(1.,g)); p.z-=k*.05; n.z+=cos(k*6.5-tick*4.6-at.x)*.6*k; }
    if(j==1){ float a=(sin(tick*.45+luck*40.)*.5*(1.-min(1.,g*2.))-.16*aim)*up; turn(a); if(trade==1) tip(.84,0.,-.35); }
    float lean=-.05*g-.13*max(0.,g-.8)-.20*thrust+.10*own.z+(luck-.5)*.05; if(trade==5) lean-=.35*thrust; if(trade==1) lean-=.10;
    lean=mix(lean,.12,fell); tip(.47,0.,lean);
  }
  p.x*=1.+(luck-.5)*.10; p.y+=.022*g*abs(cos(step))-.03*max(aim,thrust)*(1.-min(1.,g));
  // Hit: he is thrown back or pitches forward, and lies along the slope.
  if(fell>0.){ float side=luck>.55?1.:-1.; tip(0.,0.,(side*1.5+go.w)*fell*fell); roll((fract(luck*13.)-.5)*1.1*fell); p.y=max(p.y,0.)+.075*fell; p.y=mix(p.y,.03+p.y*.8,fell); }
}

void horse(int j){
  float step=go.y, g=go.z, thrust=act.y, fell=act.w, luck=own.x, run=smoothstep(.95,1.5,g), up=1.-fell; int trade=int(own.y+.5);
  float wave=tick*5.+luck*30.;
  if(j>25&&j<34){
    int k=(j-26)&3; bool low=j>29; float walk=k==0?0.:k==1?PI:k==2?4.71:1.57, bound=k==0?0.:k==1?.7:k==2?3.0:3.7;
    float a=step+mix(walk,bound,run), z=k>1?.42:-.33, swing=sin(a)*(.40+.34*run)*min(g,1.1), bend=-max(0.,cos(a))*(.75+.65*run)*min(g,1.1);
    swing=mix(swing,(k>1?-.5:.55)*(.5+luck*.5),fell); bend=mix(bend,-.7,fell);
    if(low) tip(.37,z+(k>1?.03:0.),bend); tip(.72,z,swing);
  } else if(j==21||j==22){
    if(j==22){ float k=smoothstep(.85,1.3,p0.y); p.z+=(.05+.10*min(g,1.4))*.7*(.6+.4*sin(wave+p0.y*9.)); p.y+=.03*run*sin(wave*1.3+p0.z*20.); p.x+=sin(wave*.8+p0.y*12.)*.05; }
    tip(.82,-.36,(.07*sin(step*2.)*min(g,1.)-.30*run+.10*sin(tick*.6+luck*30.)*(1.-min(1.,g)))*up);
  } else if(j==23){
    float k=clamp((.84-p0.y)/.54,0.,1.); p.x+=sin(wave*.9-k*3.)*(.05+.08*min(g,1.))*k; p.y+=sin(wave*1.1-k*4.)*.07*run*k; tip(.84,.54,-(.15+.35*min(g,1.)+.75*run)*up);
  } else if(j==24||j==25){
    float ride=-.05*g-.24*run-.10*thrust;
    if(j==25){ float cut=thrust*(1.15+.75*sin(time*5.+luck*30.)); if(trade==6) cut=-1.25*thrust; tip(1.27,.03,cut+.05*sin(step*2.)*min(g,1.)); }
    tip(.95,.06,ride*up); p.y+=.05*run*sin(step+1.2)+.015*min(g,1.)*sin(step*2.);
  }
  p.y+=.09*run*max(0.,sin(step+.6))*up; tip(.72,0.,.10*run*sin(step+2.2)*up);
  if(fell>0.){ float side=luck>.5?1.:-1.; roll(side*1.42*fell*fell); p.y=max(p.y,0.); p.y=mix(p.y,p.y*.86+.04,fell); }
}

void main(){
  p=p0; n=n0; int j=int(joint+.5);
  if(j<20) man(j); else if(j<34) horse(j); else if(j==34&&go.y!=0.) tip(.35,0.,-go.y);
  float lay=j>33?go.w:0.; if(lay!=0.) tip(0.,0.,lay);
  turn(go.x); vec3 w=p*at.w+at.xyz;
  vec2 g=at.xz/200.+.5; float light=mix(.30,1.,texture(shade,g).r)*day;
  if(casts>.5){ vec2 away=-normalize(sun.xz+1e-4); float h=max(0.,w.y-at.y); vec2 q=w.xz+away*h*min(3.4,length(sun.xz)/max(sun.y,.12)); w=vec3(q.x,groundAt(q)+.045,q.y); }
  tint=c0;
  // No two horses of a team are the same bay: some chestnut, some near black, a grey now and then. Only the hide changes, not the cloth.
  if(j>19&&j<34&&c0.r>c0.g&&c0.g>=c0.b*.98&&c0.r-c0.b<.42&&j!=24&&j!=25){ float k=fract(own.x*17.3+at.w*3.); tint=k>.90?mix(c0,vec3(.72,.70,.68),.75):c0*mix(vec3(.72,.70,.74),vec3(1.65,1.42,1.18),k); }
  N=n; pos=w; look=vec3(light,own.w,own.x);
  fog=thin(casts>.5?at.xyz:w);
  gl_Position=vp*vec4(w,1.); if(casts>.5) gl_Position.z-=3.6/gl_Position.w; // 0.9 of a unit nearer, so the bulge of a slope does not swallow a long shadow
}`;

export const TROOP_FS = `#version 300 es
precision highp float; in vec3 tint; in vec3 N; in vec4 fog; in vec3 pos; in vec3 look; out vec4 o;
uniform vec3 sun; uniform vec3 sunTint; uniform vec3 shadeTint; uniform vec3 paper; uniform float casts;
${NOISE}${AIR}
void main(){
  if(casts>.5){ float a=.42*look.x*(1.-look.y)*(1.-fog.a); if(a<.02) discard; o=vec4(mix(vec3(.30,.29,.47),shadeTint*.55,.4),a); return; }
  vec3 n=normalize(N), V=normalize(eye-pos); float d=dot(n,sun), wet=noise(pos.xz*7.+pos.y*11.+look.z*50.);
  float lit=smoothstep(-.12,.46,d+(wet-.5)*.42)*look.x;
  // The wash: thin on the sunny side, where the paper shows through; loaded with violet in the shade; darkest where it dries, at the edge.
  vec3 c=tint*(1.+(look.z-.5)*.14); c=mix(c,vec3(1.,.985,.95),lit*(.10+.16*wet)); c*=mix(shadeTint*.98,sunTint*1.10,.10+.90*lit);
  c*=1.-.30*smoothstep(.52,1.,1.-abs(dot(n,V)));
  c+=glow*.16*pow(max(dot(-V,toSun),0.),4.)*smoothstep(.5,1.,1.-abs(dot(n,V)))*look.x;
  c=mix(c,vec3(.84,.79,.68)*mix(shadeTint,sunTint,look.x),look.y);
  float far=clamp((length(eye-pos)-reach)/(reach*2.2),0.,.55); c=mix(c,aglow(haze,pos),far);
  o=vec4(mix(c,fog.rgb*mix(1.,.86,fog.a),fog.a*.84),1.);
}`;
