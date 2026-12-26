// The painting's shaders. Everything the picture is made of (washes, brush strokes, mist, ice, paper) is worked out here.

// Shared: soft noise, and the mist. Mist fills the ground below `mistTop`; how thick it looks depends on how much of it
// lies between a point and the eye, so summits stand clear and valleys disappear, as they did that morning.
// `chance` is a small sheet of random dots; reading it is far quicker than working the numbers out at every point.
export const NOISE = `
uniform sampler2D chance;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return textureLod(chance,(i+f+.5)/256.,0.).r; }
float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
`;
export const AIR = `
uniform vec3 eye; uniform float mistTop; uniform float mistThick; uniform float drift; uniform vec3 mistLight; uniform vec3 mistShade; uniform float patchy;
uniform vec3 haze; uniform vec3 toSun; uniform vec3 glow; uniform float reach;
// Looking towards a low sun, the air itself lights up.
vec3 aglow(vec3 air, vec3 w){ float k=max(dot(normalize(w-eye),toSun),0.); float s=dot(glow,vec3(.446)); return mix(air,vec3(1.03,.86,.60)*mix(air,vec3(1.),.5),min(1.,s*(pow(k,5.)*.5+pow(k,60.)*.35))); }
vec4 mist(vec3 w){
  if(w.y>mistTop+2.6||mistThick<=.001&&patchy<=.001) return vec4(0.);
  vec3 V=normalize(eye-w);
  float local=patchy*exp(-dot(w.xz-vec2(-42.,42.),w.xz-vec2(-42.,42.))/150.);
  float top=mistTop+local*1.7+(fbm(w.xz*.05+drift*.3)-.5)*1.5;
  float deep=top-w.y;
  if(deep<=0.) return vec4(0.);
  float len=min(deep/max(V.y,.28),length(eye-w)*.16); // the eye may stand in the mist itself: it thickens with distance
  vec2 skin=(w+V*len).xz;
  float n=fbm(skin*.085+vec2(drift,-drift*.4));
  float sunny=smoothstep(-.10,.12,fbm(skin*.085+vec2(drift+.22,-drift*.4+.16))-n+.02);
  float a=1.-exp(-len*(.35+1.1*n)*max(mistThick,local*.8));
  return vec4(aglow(mix(mistShade,mistLight,sunny*.75+n*.35),w),clamp(a,0.,.965));
}
// The same mist with fewer strokes, cheap enough to work out for every corner of every man.
vec4 thin(vec3 w){
  if(w.y>mistTop+2.6||mistThick<=.001&&patchy<=.001) return vec4(0.);
  float local=patchy*exp(-dot(w.xz-vec2(-42.,42.),w.xz-vec2(-42.,42.))/150.);
  vec2 q=w.xz*.05+drift*.3; float deep=mistTop+local*1.7+(.5*noise(q)+.25*noise(q*2.+3.7)+.09-.5)*1.5-w.y;
  if(deep<=0.) return vec4(0.);
  float len=min(deep/max(normalize(eye-w).y,.28),length(eye-w)*.16), n=.75*noise(w.xz*.085+vec2(drift,-drift*.4))+.1;
  return vec4(aglow(mix(mistShade,mistLight,.3+n*.5),w),clamp(1.-exp(-len*(.35+1.1*n)*max(mistThick,local*.8)),0.,.965));
}
vec3 far(vec3 c, vec3 w){ float d=length(eye-w); return mix(c,aglow(haze,w),clamp((d-reach)/(reach*2.2),0.,.78)); }
`;

export const QUAD_VS = `#version 300 es
out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;

// Painted once: the ground seen from straight above. `land` holds normals (rg), height (b) and ponds (a); `drawn` holds the
// pen and brush work done on a canvas (roads, streams, village ground, woods).
export const GROUND_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D land; uniform sampler2D drawn;
${NOISE}
void main(){
  vec2 p=uv*200.-100.;
  vec4 l=texture(land,uv); vec2 slope=(l.rg-.5)*2.; float h=l.b;
  // Fields: long narrow strips, turned a different way in each parish.
  vec2 w=p+vec2(fbm(p*.07)-.5,fbm(p*.07+9.)-.5)*9.;
  vec2 parish=floor(w/17.); float turn=(hash(parish)-.5)*2.4+.5;
  vec2 q=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*w;
  vec2 size=vec2(1.5+hash(parish+3.)*1.6,7.+hash(parish+7.)*6.);
  vec2 id=floor(q/size), f=fract(q/size); float k=hash(id+parish*13.), k2=hash(id*1.7+parish);
  vec3 stubble=vec3(.87,.80,.66), plough=vec3(.68,.57,.46), winter=vec3(.63,.69,.52), fallow=vec3(.77,.74,.62), frost=vec3(.90,.89,.83);
  vec3 c=k<.30?stubble:k<.52?plough:k<.72?winter:fallow;
  c=mix(c,frost,.18+.42*k2*k2);
  float furrow=sin(q.x*14.+noise(q*2.)*2.); c*=1.+(k<.52?.055:.02)*furrow;
  float edge=min(min(f.x,1.-f.x)*size.x,min(f.y,1.-f.y)*size.y);
  c*=1.-.20*smoothstep(.16,.0,edge)*(.4+.6*noise(q*1.3));
  // Strokes: noise dragged down the slope, so the brush follows the shape of the hills.
  vec2 dir=normalize(slope+vec2(.02,.031)); float s=0.,s2=0.;
  for(int i=-7;i<8;i++){ vec2 a=p+dir*float(i)*.26; s+=noise(a*2.6); s2+=noise(a*5.5+40.); }
  s/=15.; s2/=15.;
  float steep=smoothstep(.03,.30,length(slope));
  vec3 bank=mix(vec3(.69,.68,.52),vec3(.61,.58,.48),noise(p*.2));
  c=mix(c,bank,steep*.62);
  c*=.80+.42*s+.10*s2*(1.+steep);
  // Low wet ground is cooler; high ground carries more frost, put on with a dry brush.
  c=mix(c,c*vec3(.86,.95,.92),smoothstep(.16,.04,h)*.7);
  float dry=smoothstep(.56,.72,s2*.6+noise(p*.9)*.5); c=mix(c,vec3(.95,.94,.90),dry*(.22+.34*smoothstep(.2,.5,h)));
  // The wooded hills to the north.
  float wood=smoothstep(.50,.62,h+(fbm(p*.12)-.5)*.22)*smoothstep(-48.,-66.,p.y);
  vec3 trees=mix(vec3(.38,.46,.42),vec3(.56,.52,.42),fbm(p*.5)); trees*=.72+.5*noise(p*2.3);
  c=mix(c,trees,wood*.85);
  c*=.93+.14*fbm(p*.035+3.);
  vec4 d=texture(drawn,uv); c=mix(c,d.rgb/max(d.a,.001),d.a);
  float pond=smoothstep(.42,.58,l.a+(noise(p*1.7)-.5)*.12);
  o=vec4(c,pond);
}`;

// Where hills throw shade, worked out for the sun's place in the sky at this hour. Drawn small and read back softly.
export const SHADE_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D high; uniform vec3 sun;
float H(vec2 p){ vec4 t=texture(high,p); return (t.r*65280.+t.g*255.)/65535.*22.-3.; }
void main(){
  float h=H(uv), s=1.; vec2 d=sun.xz/200.; 
  for(int i=1;i<26;i++){ float k=.7*float(i)+.03*float(i*i); vec2 p=uv+d*k; if(p.x<0.||p.y<0.||p.x>1.||p.y>1.) break;
    s=min(s,1.-smoothstep(-.02,.05,(H(p)-h-sun.y*k)/k)); }
  o=vec4(s,0.,0.,1.);
}`;

export const LAND_VS = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 vp; out vec3 w; void main(){ w=p; gl_Position=vp*vec4(p,1.); }`;
export const LAND_FS = `#version 300 es
precision highp float; in vec3 w; out vec4 o;
uniform sampler2D ground; uniform sampler2D land; uniform sampler2D shade; uniform vec3 sun; uniform vec3 sunTint; uniform vec3 shadeTint; uniform vec3 paper; uniform float day;
uniform vec4 holes[7]; uniform float crack; uniform sampler2D tread; uniform float now; uniform float frost;
${NOISE}${AIR}
float cracks(vec2 p){ // distance to the edge between scattered cells
  vec2 i=floor(p), f=fract(p); float a=9.,b=9.;
  for(int y=-1;y<2;y++) for(int x=-1;x<2;x++){ vec2 g=vec2(x,y); vec2 r=g+vec2(hash(i+g),hash(i+g+31.))-f; float d=dot(r,r); if(d<a){b=a;a=d;} else if(d<b) b=d; }
  return sqrt(b)-sqrt(a);
}
void main(){
  vec2 uv=w.xz/200.+.5; vec4 g=texture(ground,uv); vec4 l=texture(land,uv);
  vec2 s=(l.rg-.5)*2.; vec3 N=normalize(vec3(-s.x,.62,-s.y));
  float sh=texture(shade,uv).r;
  float d=max(dot(N,sun),0.)/max(sun.y,.25);
  float lit=clamp(d*.62,0.,1.25)*mix(.0,1.,sh)*day;
  // Washes go on in a few steps, each with a soft edge.
  float step3=(floor(lit*3.5)+smoothstep(.3,.7,fract(lit*3.5)))/3.5; lit=mix(lit,step3,.45);
  // Frost: the paper left nearly bare, thickest in hollows and shade. Where men have marched it is broken and the wet earth shows.
  float n1=noise(w.xz*1.3), n2=noise(w.xz*4.1+9.);
  vec2 trod=texture(tread,uv).rg; float been=smoothstep(.02,.98,trod.g+(n1-.5)*.55+(n2-.5)*.5+(noise(w.xz*11.)-.5)*.25)*smoothstep(0.,.025,now-trod.r+(n2-.5)*.012);
  vec3 base=g.rgb; float rime=frost*smoothstep(.18,.75,n1*.45+n2*.25+.45*(1.-sh)+.28)*(1.-.35*step(.5,g.a));
  base=mix(base,vec3(.945,.95,.955),rime*.52*(1.-been)); base=mix(base,base*vec3(.86,.80,.74)+(n2-.5)*.10,been*(.5+.4*n1));
  // Close to, the wash breaks into the brush's own strokes: stubble and dead grass, clods, frost caught on the ridges, boot marks.
  float close=1.-smoothstep(5.,24.,length(eye-w));
  if(close>0.&&g.a<.4){ vec2 a1=mat2(.8,.6,-.6,.8)*w.xz, a2=mat2(.6,-.8,.8,.6)*w.xz; float keep=close*(1.-smoothstep(.35,1.1,max(fwidth(a1.x),fwidth(a1.y))*18.));
    float s1=smoothstep(.62,.72,noise(a1*vec2(26.,5.))), s2=smoothstep(.64,.74,noise(a2*vec2(23.,5.5)+31.)), s3=smoothstep(.60,.70,noise(w.xz*vec2(7.,9.)+4.));
    base=mix(base,base*vec3(.76,.69,.60),s1*keep*.55); base=mix(base,mix(base*vec3(1.12,1.07,.92),vec3(.97,.975,.985),rime*(1.-been)),s2*keep*.6);
    base=mix(base,base*vec3(.80,.74,.70),s3*close*(.18+.42*been)); }
  vec3 c=base*mix(shadeTint,sunTint,clamp(lit,0.,1.15));
  // Frozen ponds: the sky lying on grey ice, with a darker shore. Near the dyke the ice breaks.
  if(g.a>.01){
    float shore=smoothstep(.25,.75,g.a)*(1.-smoothstep(.75,.995,g.a));
    vec3 V=normalize(eye-w); float sheen=pow(1.-V.y,2.);
    float streak=noise(vec2(w.x*.35+w.z*.12,w.z*1.5))*.6+noise(w.xz*3.)*.25;
    vec3 ice=mix(vec3(.66,.74,.77),vec3(.92,.92,.90),streak)*mix(shadeTint,sunTint,.55+.35*sheen)*mix(.75,1.,day);
    vec2 look=normalize(w.xz-eye.xz); float path=pow(max(dot(look,normalize(toSun.xz)),0.),26.)*(.35+.9*streak); ice+=glow*path*.6;
    float near=exp(-pow(length((w.xz-vec2(-30.,51.))*vec2(.085,.13)),2.))*crack;
    if(near>.01){ vec2 cp=w.xz*.42+vec2(noise(w.xz*.7),noise(w.xz*.7+7.))*1.1;
    ice=mix(ice,vec3(.25,.32,.36),near*smoothstep(.25,.6,noise(w.xz*.35+2.))*(1.-smoothstep(.0,.035,cracks(cp)))); }
    for(int i=0;i<7;i++){ vec2 r=(w.xz-holes[i].xy); float R=holes[i].z; if(R>.01){
      float e=length(r)+(noise(r*2.2+float(i)*5.)-.5)*.9; ice=mix(ice,vec3(.95,.96,.95),smoothstep(R+.7,R+.05,e+(noise(r*7.)-.5)*.5)*.5); ice=mix(ice,mix(vec3(.30,.40,.45),vec3(.12,.18,.23),smoothstep(0.,.9,R-e))+.12*noise(r*4.+drift*6.),smoothstep(R+.05,R-.15,e)); } }
    c=mix(c,ice,smoothstep(.4,.6,g.a)); c=mix(c,vec3(.33,.33,.30),shore*.55);
  }
  c=far(c,w);
  vec4 m=mist(w); c=mix(c,m.rgb,m.a);
  // The sheet was never painted to its corners: the washes stop at a ragged edge. Far off they melt into the sky instead.
  float r=max(abs(w.x)*.98,abs(w.z)); float rag=r>70.?(fbm(w.xz*.22)-.5)*15.+(noise(w.xz*1.4)-.5)*3.:0.;
  float gone=smoothstep(86.,90.,r+rag); float away=smoothstep(reach,reach*1.55,length(eye-w));
  float pool=smoothstep(80.,87.,r+rag)*(1.-gone); c*=1.-.14*pool*(1.-away);
  c=mix(c,mix(paper,aglow(haze,w),away),max(gone,smoothstep(93.,99.,r)));
  o=vec4(c,1.);
}`;

export const SKY_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform vec3 paper; uniform vec3 skyTop; uniform vec3 ahead; uniform vec3 right; uniform vec3 up; uniform float aspect; uniform float slide; uniform float cloudy;
${NOISE}${AIR}
void main(){
  vec2 p=uv*2.-1.; p.x-=slide; vec3 r=normalize(ahead+right*p.x*.2875*aspect+up*p.y*.2875);
  float turn=atan(r.x,-r.z), rise=r.y; vec2 q=vec2(turn*4.5,rise*24.);
  vec3 c=mix(haze,skyTop,smoothstep(-.02,.24,rise)*.95);
  // Wet bands of cloud, left as bare paper on their sunny side.
  float n=fbm(q*vec2(1.2,1.9)+3.), m=fbm(q*vec2(1.2,1.9)+3.+vec2(.10,.16));
  float bank=smoothstep(.46,.66,n)*smoothstep(-.02,.06,rise);
  c=mix(c,mix(skyTop*vec3(.86,.84,.88),paper*1.03,smoothstep(-.06,.08,n-m)),bank*cloudy);
  c=aglow(c,eye+r);
  float disc=smoothstep(.99935,.99958,dot(r,toSun)); c=mix(c,vec3(1.,.97,.88),disc*smoothstep(1.,1.6,dot(glow,vec3(1.)))); 
  // Beyond the painted ground but nearer than the haze there is only bare paper.
  float len=r.y<-.002?eye.y/-r.y:9999.; c=mix(paper,c,smoothstep(reach,reach*1.55,len)); o=vec4(min(c,vec3(1.04)),1.);
}`;

// Trees and scrub: upright cut-outs from the painted sheet that turn to face the eye and give a little in the wind. The same
// data draws their shadows.
export const TREE_VS = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 at; layout(location=2) in vec4 how;
uniform mat4 vp; uniform vec3 right; uniform vec3 up; uniform vec2 sheet; uniform vec3 sun; uniform vec3 ahead; uniform float low; uniform float casts; uniform sampler2D shade; uniform float day; uniform float tick;
${AIR.replace('vec4 mist', NOISE + 'vec4 mist')}
out vec2 uv; out vec4 fog; out float light; out float fade; out vec3 pos;
void main(){
  // at: x, y, z, height. how: cell, facing (1 or -1), strength, its own beat in the wind.
  float col=mod(how.x,sheet.x), row=floor(how.x/sheet.x);
  uv=(vec2(col+(how.y>0.?q.x+.5:.5-q.x)*.97+.015,row+1.-q.y*.97-.015))/sheet;
  float bend=q.y*q.y*.05*(sin(tick*1.3+how.w)+.5*sin(tick*2.9+how.w*2.))*at.w*(how.x<9.5||how.x>11.5?1.:0.);
  // Down among the men no tree may stand between the reader and what is going on, nor right beside his head.
  float tall=at.w;
  if(how.x<10.5&&low>0.){ vec2 rel=at.xz-eye.xz, dir=normalize(ahead.xz); float along=dot(rel,dir), side=abs(rel.x*dir.y-rel.y*dir.x), d=length(rel);
    tall*=mix(1.,smoothstep(2.4,4.6,d)*max(max(smoothstep(.75,1.15,side/(1.4+max(along,0.)*.34)),smoothstep(17.,22.,along)),step(along,0.)),low); }
  vec3 p;
  if(casts>.5){ vec2 away=-normalize(sun.xz+1e-4); float len=min(3.4,length(sun.xz)/max(sun.y,.12))*step(how.x,9.5);
    p=at.xyz+vec3(right.x,0.,right.z)*q.x*tall*.9+vec3(away.x,0.,away.y)*q.y*tall*len; p.y+=.07; }
  else p=at.xyz+right*q.x*tall+up*(q.y-.03)*tall+right*bend;
  vec2 g=at.xz/200.+.5; light=mix(.35,1.,texture(shade,g).r)*day; fade=how.z; pos=p;
  fog=mist(at.xyz+vec3(0.,q.y*at.w,0.));
  gl_Position=vp*vec4(p,1.); gl_Position.z-=(casts>.5?.004:.012)*gl_Position.w;
}`;
export const TREE_FS = `#version 300 es
precision highp float; in vec2 uv; in vec4 fog; in float light; in float fade; in vec3 pos; out vec4 o;
${NOISE}${AIR}
uniform sampler2D art; uniform vec3 sunTint; uniform vec3 shadeTint; uniform float casts;
void main(){
  vec4 t=texture(art,uv);
  if(casts>.5){ float a=min(1.,t.a*1.2)*.34*light*fade*(1.-fog.a); if(a<.05) discard; o=vec4(vec3(.23,.22,.33),a); return; }
  if(t.a<.22) discard;
  vec3 c=t.rgb/t.a; c=mix(c,vec3(.93,.87,.74),.08); c*=mix(shadeTint*1.1,sunTint*1.04,.35+.65*light);
  c*=1.-.34*pow(max(dot(normalize(pos-eye),toSun),0.),3.)*light; c=far(c,pos); c=mix(vec3(.80,.74,.62),c,fade);
  c=mix(c,fog.rgb,fog.a*.94); o=vec4(c,clamp((t.a-.22)*2.2,0.,1.));
}`;

// Houses: white walls, dark roofs, and an ink line on every edge.
export const HOUSE_VS = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 b; layout(location=3) in vec4 at; layout(location=4) in vec4 size; layout(location=5) in vec3 roof;
uniform mat4 vp; uniform sampler2D shade;
${AIR.replace('vec4 mist', NOISE + 'vec4 mist')}
out vec3 N; out vec3 B; out vec3 C; out vec4 fog; out float sh; out vec3 pos; out vec3 own; flat out vec3 side; flat out vec4 made;
void main(){
  float c=cos(at.w), s=sin(at.w); vec3 q=p; if(p.y>1.01) q.z*=size.w; // a ridge, or a point for a steeple
  q.y=p.y>1.01?1.+(p.y-1.)*(size.w<.5?3.2:1.):p.y; q*=size.xyz; if(p.y<.01) q.y=-1.5; own=q; // walls go into the ground, so none hangs over a slope
  side=n; made=size; mat3 r=mat3(c,0.,-s,0.,1.,0.,s,0.,c);
  pos=r*q+at.xyz; N=normalize(r*(n/size.xyz)); B=b; C=(p.y>1.01||n.y>.2)?roof:vec3(.93,.90,.82); sh=texture(shade,at.xz/200.+.5).r; fog=mist(pos); gl_Position=vp*vec4(pos,1.);
}`;
export const HOUSE_FS = `#version 300 es
precision highp float; in vec3 N; in vec3 B; in vec3 C; in vec4 fog; in float sh; in vec3 pos; in vec3 own; flat in vec3 side; flat in vec4 made; out vec4 o; uniform vec3 sun; uniform vec3 sunTint; uniform vec3 shadeTint; uniform float day;
${NOISE}${AIR}
float in1(float x, float half_, float soft){ return 1.-smoothstep(half_-soft,half_+soft,abs(x)); }
// Whitewash over stone, small windows with shutters and a plank door; the roof is laid in rows.
vec3 built(vec3 c){
  float near=1.-smoothstep(28.,75.,length(eye-pos)), s=.012+length(fwidth(own))*.6; if(near<=0.) return c;
  if(side.y>.2){ float row=own.y*6.5, k=floor(row), up=fract(row), a=fract(own.z*3.1+k*.5); c*=mix(1.,mix(.72,1.08,smoothstep(0.,.35,up))*(.88+.24*hash(vec2(k,floor(own.z*3.1+k*.5))))*(a<.07?.86:1.),near); return c; }
  bool longWall=abs(side.x)>.5; float x=longWall?own.z:own.x, end=(longWall?made.z:made.x)*.5, y=own.y;
  c*=mix(1.,.90+.16*noise(vec2(x*5.+made.x*9.,y*5.)),near); c=mix(c,vec3(.52,.49,.46)*(.85+.3*hash(floor(vec2(x*4.,y*7.)))),near*(1.-smoothstep(.17-s,.17+s,y)));
  if(y>made.y||made.w<.5) return c;
  float id=floor(x/.78+.5), f=x-id*.78; if(abs(id*.78)>end-.3) return c;
  vec3 paint=hash(vec2(made.z*7.,made.x))<.5?vec3(.30,.40,.33):vec3(.50,.35,.24);
  if(longWall&&id==0.){ float door=in1(f,.21,s)*(1.-smoothstep(1.08-s,1.08+s,y)); c=mix(c,vec3(.36,.29,.23),near*door); c=mix(c,paint*(fract(f*12.)<.12?.7:1.),near*in1(f,.17,s)*(1.-smoothstep(1.03-s,1.03+s,y))); return c; }
  float h=y-.80; c=mix(c,paint,near*in1(f,.25,s)*in1(h,.19,s)); c=mix(c,vec3(.80,.76,.68),near*in1(f,.135,s)*in1(h,.20,s));
  return mix(c,vec3(.20,.23,.29),near*in1(f,.11,s)*in1(h,.17,s)*(1.-in1(f,.012,s*.5))*(1.-in1(h,.012,s*.5)));
}
void main(){
  float d=max(dot(normalize(N),sun),0.)*sh*day; vec3 c=built(C)*mix(shadeTint*1.05,sunTint*1.08,smoothstep(.05,.6,d));
  vec3 w=fwidth(B); vec3 e=smoothstep(vec3(0.),w*1.3,B); float line=1.-min(e.x,min(e.y,e.z)); c=mix(c,vec3(.24,.19,.17),line*.6*(1.-smoothstep(130.,260.,length(eye-pos))));
  c=far(c,pos); o=vec4(mix(c,fog.rgb,fog.a*.94),1.);
}`;

// Powder smoke: soft, lit from the sun's side, thinning as it drifts.
export const SMOKE_VS = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 at; layout(location=2) in vec4 how; uniform mat4 vp; uniform vec3 right; uniform vec3 up; uniform vec3 eye; out vec2 uv; out vec4 k;
void main(){ uv=q*vec2(2.,2.)-vec2(0.,1.); k=how; float near=length(eye-at.xyz); k.y*=at.w>1.3?mix(.10,1.,smoothstep(15.,42.,near)):mix(.8,1.,smoothstep(12.,30.,near)); vec3 p=at.xyz+right*uv.x*at.w+up*(uv.y*.8+.5)*at.w; gl_Position=vp*vec4(p,1.); gl_Position.z-=.02*gl_Position.w; }`;
export const SMOKE_FS = `#version 300 es
precision highp float; in vec2 uv; in vec4 k; out vec4 o; uniform vec3 sunTint; uniform vec3 shadeTint; uniform vec2 sunSide; uniform vec3 mistLight; uniform vec3 mistShade; uniform float tick;
${NOISE}
void main(){
  // k: seed, strength, age (0 to 1), and 1 for a flash at the muzzle or -1 for a shred of mist.
  if(k.w<-.5){ vec2 q=uv*vec2(1.,2.1); float m=fbm(uv*vec2(1.1,2.)+k.x*13.+vec2(tick*.03,0.)), b=smoothstep(1.,.2,length(q)+(m-.5)*1.1)*k.y; if(b<.004) discard; o=vec4(mix(mistShade,mistLight,smoothstep(-.5,.5,uv.y+(m-.5)*1.4)),b); return; }
  float n=fbm(uv*1.5+k.x*17.+k.z*.6), r=length(uv)+(n-.5)*.95; float a=smoothstep(.95,.25,r)*k.y; if(a<.004) discard;
  float lit=smoothstep(-.5,.7,dot(uv,sunSide)+(n-.5)*1.6); vec3 c=mix(vec3(.74,.72,.74)*mix(shadeTint,vec3(.86),.35)*1.12,vec3(.97,.95,.90)*sunTint,lit);
  c=mix(c,vec3(1.,.70,.32),k.w*smoothstep(.5,.0,length(uv+vec2(0.,.35)))); o=vec4(c,max(a,k.w*smoothstep(.35,.0,length(uv+vec2(0.,.35)))));
}`;

// Last: the paper. Pigment gathers at the edges of a wash and in the grain, and the margin is left bare.
export const PAPER_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D scene; uniform vec2 size; uniform float ratio; uniform vec3 paper; uniform float dim;
${NOISE}
void main(){
  vec2 px=uv*size/ratio; vec2 one=ratio/size;
  vec2 wob=(vec2(noise(px*.045),noise(px*.045+31.))-.5)*2.2+(vec2(noise(px*.22),noise(px*.22+17.))-.5)*1.;
  vec2 q=uv+wob*one;
  // Wet paint settles in flat dabs with a clean edge: of the four corners round a point, take the colour of the calmest one.
  vec3 sum[4], sq[4]; for(int i=0;i<4;i++){ sum[i]=vec3(0.); sq[i]=vec3(0.); }
  vec2 dab=one*mix(.52,.84,noise(px*.02+3.));
  for(int y=-2;y<3;y++) for(int x=-2;x<3;x++){ vec3 t=texture(scene,q+vec2(x,y)*dab).rgb, t2=t*t;
    if(x<1&&y<1){ sum[0]+=t; sq[0]+=t2; } if(x>-1&&y<1){ sum[1]+=t; sq[1]+=t2; } if(x<1&&y>-1){ sum[2]+=t; sq[2]+=t2; } if(x>-1&&y>-1){ sum[3]+=t; sq[3]+=t2; } }
  vec3 c=vec3(0.), soft=(sum[0]+sum[1]+sum[2]+sum[3])/36.; float all=0.;
  for(int i=0;i<4;i++){ vec3 m=sum[i]/9., v=abs(sq[i]/9.-m*m); float k=1./(1e-4+pow(v.r+v.g+v.b,1.5)*90.); c+=m*k; all+=k; } c=mix(c/all,texture(scene,q).rgb,.30);
  const vec3 Y=vec3(.3,.59,.11);
  float edge=clamp(dot(soft-c,Y),-.2,.2); c=mix(c,soft,.10); c*=1.-clamp(edge,0.,.2)*1.5;
  float tone=dot(c,Y); float grain=(noise(px*.9)-.5)*.6+(noise(px*.42+5.)-.5)*.5+(hash(floor(px*1.6))-.5)*.25;
  c+=grain*(.028+.085*(1.-tone)); 
  c=mix(c,c*c*(3.-2.*c),.22); c=mix(vec3(dot(c,Y)),c,.88);
  o=vec4(c*dim,1.);
}`;

export const NAME_VS = `#version 300 es
layout(location=0) in vec2 q; layout(location=1) in vec4 box; layout(location=2) in vec4 part; out vec2 uv; void main(){ vec2 k=q+vec2(.5,0.); uv=vec2(part.x+k.x*part.z,part.y+(1.-k.y)*part.w); gl_Position=vec4(box.xy+k*box.zw,0.,1.); }`;
export const NAME_FS = `#version 300 es
precision highp float; in vec2 uv; out vec4 o; uniform sampler2D words; uniform float dim; void main(){ vec4 t=texture(words,uv); o=vec4(t.rgb*dim,t.a); }`;
