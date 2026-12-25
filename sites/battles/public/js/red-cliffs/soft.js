// What has no hard edge on the night river: flame, smoke, sparks and burning scraps, lantern light and its streak in
// the water, wakes, mist and rain, each a small sheet turned to face the eye; and the shade at the picture's corners.
import { HEAD } from './shaders.js';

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
  if(k==0){ // flame: one body with a white-gold heart low down; rising air bends it, eddies part its top into tongues
    // that curl, and pieces tear off and go out. Its edge is dark vermilion.
    vec2 q=vec2(uv.x, uv.y*.5+.5); float y=q.y, t=time*(1.5+fract(seed*1.7)*.7);
    float x=q.x+(fbm(vec2(seed*3.1, y*1.3-t*.8))-.5)*1.15*y+(noise(vec2(q.x*2.+seed*5., y*3.-t*1.9))-.5)*.55*y*y;
    float n=fbm(vec2(x*2.6+seed*9., y*2.3-t*2.1)), n2=noise(vec2(x*7.+seed*4., y*6.-t*4.4));
    float part=abs(sin(x*(2.2+fract(seed*2.3)*2.4)+seed*6.+n*2.6));
    float heat=(1.-abs(x)/(.8*(1.-pow(y,1.9))+.07))*(1.-.45*y)+(n-.5)*(.55+1.7*y)+(n2-.5)*.5*y-smoothstep(.22,.9,y)*part*.95*(1.-n)-y*y*.6;
    float f=clamp(heat*smoothstep(0.,.05,y),0.,1.4);
    vec3 col=mix(vec3(.3,.02,.0), vec3(.86,.15,.02), smoothstep(.02,.3,f)); col=mix(col, vec3(1.,.46,.06), smoothstep(.3,.7,f));
    col=mix(col, vec3(1.,.78,.34), smoothstep(.7,1.05,f)*smoothstep(.85,.2,y)); col=mix(col, vec3(1.,.95,.82), smoothstep(1.,1.3,f)*smoothstep(.4,.0,y));
    float fa=smoothstep(0.,.22,f)*power; c=vec4(col*fa*(.62+.42*f), fa*(.42+.4*smoothstep(0.,.35,f)*(1.-smoothstep(.6,1.1,f))));
  } else if(k==7){ // a burning scrap of sail or matting, tumbling: charred, with a bright edge
    float a=seed*40.+time*(3.+fract(seed*9.)*4.), cs=cos(a), sn=sin(a); vec2 u=vec2(uv.x*cs-uv.y*sn, uv.x*sn+uv.y*cs)*vec2(1.,1.8+sin(a*.7));
    float d=max(abs(u.x),abs(u.y))+(noise(uv*5.+seed*30.)-.5)*.5, in_=smoothstep(.8,.6,d);
    c=vec4(mix(vec3(1.,.5,.1), vec3(.05,.02,.01), smoothstep(.65,.3,d))*in_*power, in_*power*.8);
  } else if(k==1||k==3){ // smoke, lit from below by what it comes from; and dust or spray kicked up
    float r=length(uv), n=fbm(uv*1.9+seed+vec2(0.,-time*.16)), n2=noise(uv*5.+seed*2.+vec2(time*.1,-time*.3));
    float a=smoothstep(.98,.3,r+(n-.5)*1.15+(n2-.5)*.4)*power;
    vec3 under=vec3(.85,.26,.05)*smoothstep(.5,-1.,uv.y+(n-.5)*.8)*clamp(power*1.8,0.,1.)*(1.-dawn);
    vec3 col=k==1?(vec3(.085,.07,.09)*(.5+n)+under*(.7+1.1*n2)+vec3(.17,.17,.24)*smoothstep(-.2,.9,uv.y)*n):mix(vec3(.2,.13,.11), vec3(.4,.4,.42), dawn)*(.6+.8*n);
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
