// How the turned figures move and what they wear, as two pieces of shader text (shaders.js sets them into the program
// that draws every solid thing). A man's parts are numbered 20 to 28 and 50 to 58, a horse's and its rider's 30 to 39
// and 60 to 67 (figures.js). What a man is doing comes as a number (march.js names them); how far through his stride he
// is comes from the ground his unit has covered, so a man who stands does not walk.
import { HIP, KNEE, SHOULDER, ELBOW } from './figures.js';

export const LIMBS_VS = `
void hinge(inout vec3 q, inout vec3 n, vec2 at, float a){ float c=cos(a), s=sin(a); vec2 d=q.xy-at; q.xy=at+vec2(d.x*c-d.y*s, d.x*s+d.y*c); n.xy=vec2(n.x*c-n.y*s, n.x*s+n.y*c); }
// own.x and own.y are the man's own two numbers: they choose his kit, his build and his beat.
void man(inout vec3 q, inout vec3 n, int m, int k, int pose, float st, float fall, float phase, vec2 own){
  float sw=sin(st), cw=cos(st), idle=sin(time*1.1+phase*5.), sg=1.;
  bool helm=own.x>(k==5?.7:.5), bow=own.y>.76, ji=own.y<.3, shield=!bow&&own.x>.3&&own.x<.82;
  float hipL=.05, hipR=-.06, kneeL=0., kneeR=0., shL=.08, shR=.32, elL=.25, elR=.95, lean=(own.x-.5)*.1, drop=0., tool=0., lie=0.;
  bool arms=true, legs=pose==1||pose==4||pose==9||pose==11||pose==7;
  if(pose==0){ lean+=idle*.03; shL+=idle*.06; hipL+=own.y*.12; }
  if(legs){ float go=pose==7?.95:pose==1?.56:.44, lift=pose==7?1.35:pose==11?1.25:.85;
    hipL=sw*go; hipR=-sw*go; kneeL=.12+max(cw,0.)*lift; kneeR=.12+max(-cw,0.)*lift; shL=-sw*.42; shR=.3+sw*.1; lean+=.08; drop=abs(cw)*.02; }
  if(pose==7){ shL=-sw*.95; shR=sw*.95; elL=1.3; elR=1.3; lean+=.24; tool=.55; }
  if(pose==11){ lean+=.12; shL=.5-sw*.3; elL=.9; }
  if(pose==2){ float pull=sin(time*2.6+phase); hipL=1.38; hipR=1.34; kneeL=1.25; kneeR=1.2; drop=-.3; lean=.12+.3*pull; shL=1.0+.4*pull; shR=shL; elL=.75-.6*pull; elR=elL; }
  if(pose==3){ float b=sin(time*9.+phase); shL=1.25+.95*max(b,-.2); shR=1.25+.95*max(-b,-.2); elL=.5; elR=.5; hipL=.2; hipR=-.2; lean=.06; }
  if(pose==4){ shL=2.75; shR=2.75; elL=.5; elR=.5; lean+=.24; }
  if(pose==5){ lie=(own.x>.5?1.5:-1.5)*fall; hipL=.15+own.y*.7*fall; kneeL=(.2+own.y*1.1)*fall; hipR=-.1; kneeR=.3*fall; shL=(2.6*own.x-.4)*fall; shR=(2.4-own.y*2.)*fall; elL=.6; elR=.4; lean=0.; }
  if(pose==6){ float a=time*4.+phase; lie=-1.3; hipL=.3*sin(a*1.5); hipR=-hipL; kneeL=.3; kneeR=.3; shL=1.7+1.2*sin(a); shR=1.7-1.2*sin(a); elL=.3; elR=.3; lean=0.; }
  if(pose==8){ hipL=.36; hipR=-.3; kneeL=.3; shL=1.2; elL=.2; shR=1.0; elR=.75; lean=.05; }
  if(pose==9){ lean+=.5; shL=-.55+sw*.1; shR=-.5-sw*.1; elL=.25; elR=.25; kneeL+=.25; kneeR+=.25; drop-=.03; }
  if(pose==10){ float j=.5+.5*sin(time*5.+phase*9.); hipL=.46; hipR=-.42; kneeL=.42; kneeR=.1; drop=-.03; lean=.1+.2*j; shR=.25+.85*j; elR=1.1-.7*j; shL=1.0; elL=1.05; tool=1.2+(own.y-.5)*.3; }
  // What this man does not carry is folded away to nothing.
  bool gear=pose==0||pose==1||pose==7||pose==10||pose==11||(pose==5&&fall<.99);
  if((m==24&&helm)||(m==57&&!helm)||(m==28&&pose!=4)) q*=0.;
  if((m==27||m==58)&&(!gear||bow)) q*=0.;
  if(m==58&&!ji) q*=0.;
  if(m==55&&(!gear||!shield)) q*=0.;
  if(m==56&&!(pose==8||(bow&&gear))) q*=0.;
  q.z*=m==27||m==58||m==55?1.:.9+.24*own.y;
  if(m==50||m==51){ hinge(q,n,vec2(0.,${KNEE}), -(m==50?kneeL:kneeR)); }
  if(m==20||m==21||m==50||m==51){ hinge(q,n,vec2(0.,${HIP}), m==20||m==50?hipL:hipR); }
  if(m==52){ float w=clamp((${HIP}+.07-q.y)/.28,0.,1.); q.x+=w*.16*(q.z<0.?hipL:hipR)+w*.03*sin(time*2.+phase+q.z*9.); }
  if(m==53||m==54){ hinge(q,n,vec2(0.,${ELBOW}), m==53?elL:elR); }
  if(m==25||m==26||m==53||m==54){ hinge(q,n,vec2(0.,${SHOULDER}), m==25||m==53?shL:shR); }
  if(m==27||m==58){ hinge(q,n,vec2(.07,.62), -tool); q.x+=tool*.1; if(pose==10) q.x+=.16*sin(time*5.+phase*9.); }
  if(m==55&&pose==10){ q.x+=.1; q.y+=.05; }
  if(m==56&&pose!=8){ hinge(q,n,vec2(.05,.68), -1.2); q.z+=.15; q.y-=.1; }
  if(m>=22&&m!=50&&m!=51&&m!=52) hinge(q,n,vec2(0.,${HIP}), -lean);
  if(m==23||m==24||m==57) hinge(q,n,vec2(0.,.82), -idle*.05*float(pose==0)-(pose==6?-.7:0.));
  q.y+=drop;
  if(lie!=0.){ hinge(q,n,vec2(0.), lie); q.y+=.1*abs(sin(lie)); }
}
// A horse: diagonal pairs of legs go together, each folding at the knee as it comes forward; the neck nods, the tail swings.
void horse(inout vec3 q, inout vec3 n, int m, int pose, float st, float way, float phase){
  if((m>=30&&m<34)||(m>=60&&m<64)){ int leg=m<34?m-30:m-60; bool hind=leg>1; float px=hind?-.27:.25, ph=st+(leg==0||leg==3?0.:3.14159);
    if(m>=60) hinge(q,n,vec2(px+(hind?-.055:.01),.345), -max(cos(ph),0.)*(hind?.8:1.15)*way);
    hinge(q,n,vec2(px,.62), sin(ph)*.5*way+(hind?-.05:.04)); }
  if(m==66||m==35) hinge(q,n,vec2(.3,.72), sin(st*2.)*.05*way+sin(time*.7+phase*3.)*.06*(1.-way)-.1*float(pose==1));
  if(m==67) q.z+=sin(time*2.3+phase*4.)*.3*max(.66-q.y,0.);
  if(pose==1&&((m>=36&&m<40)||m==65)) q*=0.;
}`;

// What the figures wear. Cao Cao's men are in indigo and dark iron, the allies in ochre and brown lacquered leather;
// about half of each wear a coat of plates, drawn as rows of small plates laced together.
export const FIGURE_FS = `
vec3 plates(vec3 iron, float rows, float ang){ float row=vL.y*rows, col=ang*6.5+floor(row)*.5;
  float pl=smoothstep(0.,.22,fract(row))*smoothstep(0.,.2,fract(col));
  return iron*(.4+.8*pl)+vec3(.2,.21,.24)*smoothstep(.7,.95,fract(row))*pl*.35; }
vec3 figure(int m, int k, vec2 own, float luck, out float gild){
  bool ally=k==5; float ang=atan(vL.z,vL.x); gild=0.;
  vec3 skin=vec3(.56,.4,.28)*(.85+.3*own.y), steel=vec3(.5,.53,.58), wood=vec3(.24,.16,.09);
  vec3 cloth=ally?mix(vec3(.47,.27,.08), vec3(.66,.47,.2), own.y):mix(vec3(.08,.11,.32), vec3(.19,.25,.55), own.y);
  if(fract(own.x*5.3)>.7) cloth=mix(cloth, ally?vec3(.4,.34,.26):vec3(.2,.21,.3), .75);
  cloth*=.82+.3*noise(vL.yz*70.+vL.x*40.);
  vec3 iron=ally?vec3(.3,.16,.08):vec3(.13,.14,.2); bool armour=own.x>.42||k==7;
  if(m<30||(m>=50&&m<60)){
    if(m==20||m==21) return (ally?vec3(.3,.24,.16):vec3(.15,.15,.2))*(.8+.3*own.y);
    if(m==50||m==51) return vL.y<.07&&vL.y>-1.?vec3(.05,.04,.04):mix(vec3(.4,.36,.28), cloth, .35)*(.75+.25*step(.5,fract(vL.y*26.)));
    if(m==22){ vec3 c=armour&&vL.y<.775?plates(iron,34.,ang):cloth;
      if(!armour&&vL.x>0.&&vL.y>.58&&abs(vL.z-(vL.y-.6)*.5)<.013) c=cloth*1.8+.06;
      if(vL.y>.5&&vL.y<.54){ c=vec3(.07,.05,.05); gild=step(abs(ang),.3)*.9; } return c; }
    if(m==52){ if(vL.y<.29){ gild=ally?0.:.45; return cloth*1.6; } return armour&&vL.y>.33?plates(iron,24.,ang)*.9:cloth*.86; }
    if(m==25||m==26) return armour&&vL.y>.67?plates(iron,30.,ang+vL.y*3.):cloth;
    if(m==53||m==54) return vL.y<.468?skin:cloth*(vL.y<.5?1.5:.95);
    if(m==23){ if(vL.y>.935||(vL.x<-.012&&vL.y>.86)) return vec3(.04,.035,.04); if(vL.x>.02&&vL.y<.85&&own.y>.45) return skin*.45; return skin; }
    if(m==24) return (ally?vec3(.72,.46,.13):vec3(.07,.08,.2))*(vL.y>.985?.7:1.);
    if(m==57){ if(vL.y>1.02) return ally?vec3(.9,.55,.14):vec3(.3,.36,.8); gild=step(.9,vL.y)*step(vL.y,.916)*.8; return plates(iron*1.25, 30., ang); }
    if(m==27) return vL.y>1.355?steel:wood;
    if(m==58) return steel;
    if(m==55){ float e=abs(vL.z+.2); gild=step(e,.01)+step(.5,fract(vL.y*6.))*step(abs(e-.045),.008); return (ally?vec3(.58,.33,.08):vec3(.09,.12,.4))*(vL.y<.23||vL.y>.75?.4:1.); }
    if(m==56) return vL.y>.685?vec3(.42,.3,.16):wood;
    return vec3(.5,.44,.2)*(.6+.6*noise(vL.zy*vec2(14.,90.)));
  }
  // horses in the colours horses come in, and their riders
  vec3 coat=luck<.3?vec3(.28,.15,.07):luck<.55?vec3(.4,.21,.09):luck<.7?vec3(.07,.06,.06):luck<.86?vec3(.5,.4,.25):vec3(.46,.46,.48);
  coat*=.85+.25*noise(vL.xy*9.);
  if(m==35||m==67) return luck>.86?vec3(.6,.6,.6):vec3(.05,.04,.04);
  if(m>=60&&m<64) return vL.y<.075?vec3(.04,.035,.03):coat*.6;
  if(m==66&&vL.x>.7) return coat*.5;
  if(m==36){ vec3 c=vL.y<1.19?plates(iron,30.,ang):cloth; if(vL.y>.9&&vL.y<.94){ c=vec3(.07,.05,.05); gild=.6; } return c; }
  if(m==37) return vL.y>1.34?vec3(.04):skin;
  if(m==38){ if(vL.y>1.44) return vec3(.3,.36,.8); return plates(iron*1.3,30.,ang); }
  if(m==39) return cloth*.9;
  if(m==64){ gild=step(abs(abs(vL.x+.03)-.15),.012); return vec3(.09,.12,.4)*(.8+.3*noise(vL.xz*40.)); }
  if(m==65) return vL.y>2.15?steel:wood;
  return coat;
}`;
