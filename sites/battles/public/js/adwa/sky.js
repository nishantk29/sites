// The sky over Adwa when you stand among the men: flat bands of colour with a scalloped edge and a black line, and the
// far mountains cut out in front of it, the tall narrow peaks and flat-topped ambas this country is known for. It is
// painted by direction, so it turns with you. Night is blue with stars, evening is red.
export const SKY_VS = `#version 300 es
out vec2 p; void main(){ p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2))*2.-1.; gl_Position=vec4(p,.9999,1.); }`;
export const SKY_FS = `#version 300 es
precision highp float;
in vec2 p; uniform vec3 f; uniform vec3 r; uniform vec3 u; uniform vec2 k; uniform float night; uniform float dawn; uniform float dusk;
out vec4 o;
float hash(float n){ return fract(sin(n*127.1+3.7)*43758.5453); }
const vec3 INK=vec3(.106,.082,.071);
const float TURN=6.2831853;                                  // whole numbers of things in a full turn, so the painting has no seam
float px;                                                    // one pixel, as an angle
float line(float d,float w){ return smoothstep(w*.5-.6,w*.5+.6,abs(d)/px); }
// One row of mountains, painted one over another. Each stands on its own stretch of the horizon and leans over its
// neighbours; which of them is in front is drawn by lot. n of them go round the horizon. Gives the paint and, in a,
// whether there is a mountain here.
vec4 ridge(float az,float el,float n,float seed,float tall,vec3 a,vec3 b,vec3 mark){
  if(el>tall) return vec4(0.);
  float c=az/TURN*n, front=-1., top=0., id=0., rim=1.;
  for(int pass=0;pass<2;pass++) for(float j=-2.;j<=2.;j++){
    float at=floor(c)+j, i=mod(at,n)+seed, h=hash(i), w=.6+.5*hash(i+9.), x=abs(c-at-.5-(hash(i+5.)-.5)*.5)/w, s=hash(i+2.), rank=hash(i+7.);
    float shape=s>.55?min(1.,(1.-x)*3.4)*.78:s>.25?pow(max(0.,1.-x),1.35):min(1.-x,.62+.5*max(0.,.42-x)*2.);
    float ledge=.3+.2*rank, drop=s>.55?tall*.045:0., e=tall*(.42+.58*h)*max(0.,shape), cut=e-drop*step(ledge,x);   // flat tops step down once
    if(pass==0){ if(el<cut&&rank>front){ front=rank; top=e; id=i; } }
    else if(e>0.&&rank>=front){ rim=min(rim,line(el-cut,2.4)); if(drop>0.&&el<e&&el>e-drop) rim=min(rim,line((x-ledge)*w/n*TURN,2.4)); }
  }
  if(front<0.) return vec4(INK,1.-rim);
  float v=(top-el)/.0125, band=floor(v), g=fract(v);
  vec3 m=mod(band+floor(hash(id)*3.),2.)<.5?a:b;
  float dots=length(vec2(fract(az/TURN*326.)-.5,(g-.5)*.8));
  if(mod(band,3.)>1.5) m=mix(mark,m,smoothstep(.13,.2,dots));
  return vec4(mix(INK,m,min(rim,line(min(g,1.-g)*.0125,1.3))),1.);
}
void main(){
  vec3 d=normalize(f+r*p.x*k.x+u*p.y*k.y); float el=asin(clamp(d.y,-1.,1.)), az=atan(d.z,d.x); px=k.y*2./max(1.,1./fwidth(p.y)*2.);
  // The bands, low to high. The edges are scallops, as the old painters drew cloud.
  float s1=.066+.012*abs(sin(az*9.)), s2=.128+.016*abs(sin(az*6.5+1.)), s3=.2+.02*abs(sin(az*5.+2.));
  vec3 c=vec3(.957,.902,.74);
  c=mix(c,vec3(.93,.77,.42),step(s1,el)); c=mix(c,vec3(.62,.77,.72),step(s2,el)); c=mix(c,vec3(.32,.53,.65),step(s3,el));
  vec3 eve=vec3(.98,.82,.5); eve=mix(eve,vec3(.93,.55,.27),step(s1,el)); eve=mix(eve,vec3(.78,.27,.17),step(s2,el)); eve=mix(eve,vec3(.42,.14,.2),step(s3,el));
  vec3 rose=vec3(.98,.86,.7); rose=mix(rose,vec3(.95,.66,.5),step(s1,el)); rose=mix(rose,vec3(.72,.55,.62),step(s2,el)); rose=mix(rose,vec3(.35,.42,.62),step(s3,el));
  vec3 dark=vec3(.16,.23,.5); dark=mix(dark,vec3(.105,.155,.4),step(s1,el)); dark=mix(dark,vec3(.075,.11,.31),step(s2,el)); dark=mix(dark,vec3(.05,.07,.22),step(s3,el));
  c=mix(c,rose,dawn); c=mix(c,eve,dusk); c=mix(c,dark,night);
  float edge=min(min(line(el-s1,1.6),line(el-s2,1.6)),line(el-s3,1.6)); c=mix(mix(c,INK,.75),c,edge);
  if(night>.02){ vec2 q=vec2(az/TURN*138.,el*22.), i=floor(q), g=fract(q)-.5; i.x=mod(i.x,138.); float h=hash(i.x+i.y*57.);
    g-=(vec2(hash(i.x+i.y*57.+1.),hash(i.x+i.y*57.+2.))-.5)*.6; float star=abs(g.x)*abs(g.y)*260.+length(g)*7.;
    if(h>.55&&el>.05) c=mix(c,vec3(.98,.94,.8),night*(1.-smoothstep(.55,.9,star))); }
  // Two rows of far mountains, the nearer one stronger in colour.
  vec4 m=ridge(az+.4,el,32.,31.,.105,vec3(.66,.63,.62),vec3(.76,.68,.55),vec3(.96,.92,.85));
  m.rgb=mix(mix(m.rgb,m.rgb*vec3(1.05,.66,.5),dusk),m.rgb*vec3(.24,.32,.72),night); c=mix(c,m.rgb,m.a);
  m=ridge(az,el,44.,3.,.068,vec3(.5,.55,.33),vec3(.7,.42,.25),vec3(.95,.8,.36));
  m.rgb=mix(mix(m.rgb,m.rgb*vec3(1.,.62,.5),dusk),m.rgb*vec3(.2,.28,.66),night); c=mix(c,m.rgb,m.a);
  // The plain at their feet.
  vec3 low=vec3(.79,.66,.37); low=mix(mix(low,low*vec3(1.,.62,.5),dusk),low*vec3(.2,.28,.66),night);
  c=mix(c,low,step(el,.013)); c=mix(INK,c,line(el-.013,1.6));
  o=vec4(c,1.);
}`;
