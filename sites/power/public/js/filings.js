// One plate of iron filings, from the power plant to the plug. Every filing points where the magnetic field points,
// worked out from the magnet, the coils, the cables and the copper. Nothing here is a recorded picture.
import { CABLES, COILS, POINTS, closeUp, copper, layoutFor, nearest, sources, thickness, toPercent } from './filings-scene.js';

export { POINTS };
const WIRES = 13, MAGNETS = 3, HOLES = 15;

const FILING_VS = `precision highp float;
attribute vec4 seed;attribute vec4 wire;attribute vec4 place;attribute vec2 corner;
uniform vec3 wires[${WIRES}];uniform vec4 magnets[${MAGNETS}];uniform float sizes[${MAGNETS}];uniform vec3 holes[${HOLES}];uniform vec4 slab;
uniform vec2 half_,eye;uniform float px,drop,egg,t,power,fine;varying vec2 q;varying float tone,thin;
const float PI=3.14159265;
// The potential and its slope. Its contours are the field lines, so filings that slide to a contour join into threads.
vec3 potential(vec2 p){float a=0.;vec2 g=vec2(0.);
 for(int i=0;i<${WIRES};i++){vec2 d=p-wires[i].xy;float r2=max(.03,dot(d,d));a-=.5*wires[i].z*log(r2);g-=wires[i].z*d/r2;}
 for(int i=0;i<${MAGNETS};i++){float s=sizes[i];if(s<=0.)continue;vec2 d=(p-magnets[i].xy)/s;vec2 m=magnets[i].zw;float r2=max(1.,dot(d,d));float c=m.x*d.y-m.y*d.x;a+=c/r2;g+=(vec2(-m.y,m.x)/r2-2.*c*d/(r2*r2))/s;}
 // Copper lying in the plate has its field across it. The current shows as a ripple that runs along.
 float near=exp(-wire.y*wire.y*7.)*power;float ph=wire.x*7.-t*2.6;a+=.05*near*sin(ph);g+=wire.zw*near*(.55+.35*cos(ph));
 return vec3(a,g);}
void main(){vec2 p=seed.xy;vec3 f=potential(p);float a=f.x;float gl=max(length(f.yz),1e-4);vec2 n=f.yz/gl;
 float u=sign(a)*log(1.+abs(a)*9.)*8.5;float du=8.5*9./(1.+abs(a)*9.)*gl;
 vec2 at=p-n*sin(2.*PI*u)/(2.*PI)*.93/max(du,2.6);vec2 dir=vec2(-n.y,n.x);float gone=0.;
 // The hidden number: each filing has a place in its strokes, or lets go.
 if(egg>0.){float k=smoothstep(seed.w*.45,seed.w*.45+.55,egg);at=mix(at,place.xy,k*step(.5,place.w));vec2 way=vec2(cos(place.z),sin(place.z));dir=normalize(mix(dir,dot(way,dir)<0.?-way:way,k)+1e-4);gone=k*(1.-step(.5,place.w))*step(.05,seed.z);}
 float strong=clamp(gl*.8,0.,1.);float wob=(seed.z-.5)*mix(.75,.16,strong);dir=vec2(dir.x*cos(wob)-dir.y*sin(wob),dir.x*sin(wob)+dir.y*cos(wob));
 float len=(.036+.04*seed.w)*mix(.75,1.3,strong)*fine;float wid=max((.0065+.005*seed.z)*fine*fine,.6*px);
 float show=1.-step(.5,gone);for(int i=0;i<${HOLES};i++)show*=step(holes[i].z,mix(distance(at,holes[i].xy),9.,step(.45,egg)));
 {vec2 e=abs(at-slab.xy)-slab.zw;show*=mix(step(0.,max(e.x,e.y)),1.,step(.45,egg));}
 vec2 c=corner*vec2(len+px,wid+px);thin=wid;q=vec2(max(abs(c.x)-(len-wid),0.)*sign(c.x),c.y);
 vec2 o=at+dir*c.x+vec2(-dir.y,dir.x)*c.y+vec2(.012,-.018)*drop;
 // A filing shines when it lies across the light, as a scratch in steel does.
 float across=abs(dir.x*.62+dir.y*.78);tone=mix(.40,1.,pow(max(0.,1.-across*across),1.6))*(.72+.4*seed.w);
 gl_Position=show<.5?vec4(9.):vec4((o-eye)/half_,0.,1.);}`;
const FILING_FS = `precision highp float;uniform float px,drop,day;varying vec2 q;varying float tone,thin;
void main(){float a=1.-smoothstep(-px*.6,px*.6,length(q)-thin);if(drop>0.){gl_FragColor=vec4(0.,0.,0.,a*mix(.34,.16,day));return;}
 // By day they are dark iron on a pale plate, and only the ones across the light shine.
 vec3 c=mix(vec3(.93,.96,.94)*tone,vec3(.13,.18,.17)+.62*max(0.,tone-.55),day);gl_FragColor=vec4(c*(1.-.5*pow(abs(q.y)/thin,2.)),1.)*a;}`;

const PART_VS = `attribute vec2 corner;varying vec2 v;uniform vec2 half_,at,reach,eye;void main(){v=corner*reach;gl_Position=vec4((at+v-eye)/half_,0.,1.);}`;
const SHARED = `precision highp float;varying vec2 v;uniform float px,fade,t,angle,power,amp;
const float PI=3.14159265;const vec3 L=vec3(-.46,.70,.55);
float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
float aa(float d){return 1.-smoothstep(-px,px,d);}
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec2 turn(vec2 p,float a){return vec2(p.x*cos(a)+p.y*sin(a),p.y*cos(a)-p.x*sin(a));}
vec4 on(vec4 o,vec3 c,float a){return vec4(c*a+o.rgb*(1.-a),a+o.a*(1.-a));}
vec4 shade(vec4 o,float d,float soft){return on(o,vec3(0.),.55*(1.-smoothstep(-soft*.2,soft,d))*(1.-o.a));}
float lit(vec3 n){return max(dot(normalize(n),L),0.);}
float shine(vec3 n,float k){return pow(max(dot(reflect(-L,normalize(n)),vec3(0.,0.,1.)),0.),k);}
// Metal turned on a lathe: fine rings, and light thrown back in two opposite fans.
vec3 turned(vec2 p,vec3 base,float spin){float r=length(p),a=atan(p.y,p.x);float fan=pow(abs(cos(a-2.13)),7.)*.5+pow(abs(cos(a-2.13)),60.)*.35;return base*(.62+.10*(hash(vec2(floor(r*170.),3.))-.5)+fan*smoothstep(0.,.18,r));}
const vec3 STEEL=vec3(.80,.84,.85),COPPER=vec3(.86,.44,.22),BRASS=vec3(.90,.70,.36);
`;
const FACES = {
  // The magnet: a turned steel rotor, laminated, with a slot cut each side and a keyed shaft.
  magnet: `vec4 o=vec4(0.);vec2 p=turn(v,angle);float r=length(v);o=shade(o,length(v-vec2(.04,-.06))-.6,.16);
 float slot=min(abs(abs(p.y)-.30),abs(abs(p.y)-.44))-.032;float body=max(r-.6,-max(slot,.40-abs(p.x)*9.*0.-r*0.-.0));float cut=max(-slot,0.);
 vec3 c=turned(v,STEEL,angle);float edge=smoothstep(.54,.6,r);c*=mix(1.,.4+1.1*lit(vec3(v/max(r,.01)*1.4,1.)),edge);
 float wind=aa(slot)*step(.1,abs(p.x)*0.+1.)*aa(r-.545);float wire=abs(fract(p.x*17.)-.5)*2.;vec3 w=COPPER*(.35+.75*(1.-wire*wire))+vec3(1.,.5,.12)*power*.12;c=mix(c,w,wind);c*=1.-.55*(aa(abs(slot)-.012)*aa(r-.56));
 c*=1.-.35*aa(abs(r-.21)-.008);float sh=aa(r-.13);vec3 s=turned(v*1.6,STEEL*1.1,0.);s=mix(s,vec3(.05,.07,.07),aa(box(p-vec2(.115,0.),vec2(.045,.028),.004)));c=mix(c,s,sh);c*=1.-.7*aa(abs(r-.13)-.008);
 o=on(o,c,aa(r-.6));`,
  coil: `vec4 o=vec4(0.);float d=length(v);float hot=min(1.,amp*amp)*power;o=shade(o,length(v-vec2(.025,-.04))-.17,.1);
 float w=fract((d-.065)/.105*4.)-.5;float wire=sqrt(max(0.,1.-4.*w*w));vec2 e=v/max(d,.001);vec3 n=vec3(e*w*2.1,wire+.12);
 vec3 c=COPPER*(.18+.95*lit(n))+vec3(1.,.78,.55)*shine(n,18.)*.7;c*=.35+.65*smoothstep(0.,.5,wire);c=mix(c,vec3(1.,.66,.2)*(.55+.75*wire),hot*.8);
 vec3 core=vec3(.13,.15,.16)+vec3(.4)*shine(vec3(v*11.,1.),10.);c=mix(c,core,aa(d-.065));o=on(o,c,aa(d-.17));
 float g=exp(-max(0.,d-.17)*9.)*hot*.6*(1.-aa(d-.17));o=vec4(o.rgb+vec3(1.,.55,.14)*g,max(o.a,g*.7));`,
  // A high voltage cable cut across: aluminium strands, then rubber, then its copper screen and jacket.
  cable: `vec4 o=vec4(0.);float d=length(v);o=shade(o,length(v-vec2(.03,-.05))-.36,.13);vec3 c=vec3(.055,.065,.07)+vec3(.35)*smoothstep(.33,.35,d)*lit(vec3(v*3.,.2));
 float sc=fract(atan(v.y,v.x)/(2.*PI)*44.)-.5;vec2 sp=vec2(sc*2.*PI*.305/44.,d-.305);float sr=length(sp)/.0205;vec3 sn=vec3(sp/.0205,sqrt(max(0.,1.-sr*sr)));c=mix(c,COPPER*(.2+1.*lit(sn))+shine(sn,14.)*.5,smoothstep(1.,.85,sr));
 vec3 ins=mix(vec3(.80,.78,.70),vec3(.62,.61,.56),smoothstep(.17,.285,d))*(.78+.3*lit(vec3(v*1.2,1.)));c=mix(c,ins,aa(d-.283));c=mix(c,vec3(.05),aa(d-.178));
 vec2 g=v/.0505;g=vec2(g.x,g.y/.866);float row=floor(g.y+.5);g.x-=.5*mod(row,2.);vec2 id=vec2(floor(g.x+.5),row);vec2 q=vec2(g.x-id.x,(g.y-id.y)*.866);vec2 ctr=vec2(id.x+.5*mod(row,2.),row*.866)*.0505;float rr=length(q)/.49;
 vec3 n=vec3(q*2.,sqrt(max(0.,1.-rr*rr))+.15);float cutm=.75+.35*hash(id);vec3 al=STEEL*cutm*(.35+.75*lit(n+vec3(hash(id+3.)-.5,hash(id+7.)-.5,.6)));al+=vec3(1.,.5,.14)*max(amp,0.)*power*.35;
 c=mix(c,al,smoothstep(1.,.88,rr)*aa(length(ctr)-.152));o=on(o,c,aa(d-.36));`,
  // The dial that shows sixty cycles a second.
  dial: `vec4 o=vec4(0.);float r=length(v);o=shade(o,length(v-vec2(.05,-.08))-.78,.2);vec2 e=v/max(r,.001);
 vec3 rim=turned(v,BRASS,0.)*(.45+.8*lit(vec3(e*sin((r-.73)/.05*PI*.5)*1.6,1.)));vec3 face=vec3(.94,.93,.88)*(.90+.10*lit(vec3(-v*.5,1.)));face*=1.-.38*smoothstep(.55,.70,length(v-vec2(.03,-.05)));
 float a=atan(v.x,v.y);float k=a/(PI*.62)*10.;float tick=abs(k-floor(k+.5))*(PI*.62)/10.*r;float big=step(abs(mod(floor(k+.5),5.)),.1);float len=mix(.055,.11,big);
 float m=aa(tick-mix(.0055,.011,big))*step(abs(k),10.2)*aa(abs(r-(.60-len*.5+.02))-len*.5);vec3 ink=vec3(.07,.10,.09);face=mix(face,ink,m);
 float safe=aa(abs(r-.635)-.012)*step(abs(k),1.02);face=mix(face,vec3(.05,.45,.26),safe);face=mix(face,ink,glyph(v-vec2(0.,-.30)));
 vec2 p=turn(v,-amp);float nd=max(abs(p.x)-mix(.022,.004,clamp(p.y/.56,0.,1.)),max(-p.y-.14,p.y-.57));vec2 ps=turn(v-vec2(.02,-.035),-amp);float ns=max(abs(ps.x)-.018,max(-ps.y-.14,ps.y-.57));
 face*=1.-.28*(1.-smoothstep(-.01,.03,ns));face=mix(face,vec3(.74,.07,.06),aa(nd));face=mix(face,turned(v*3.,BRASS,0.),aa(r-.062));
 vec2 gl=v-vec2(-.18,.24);face+=vec3(1.)*.11*smoothstep(.52,.50,length(gl))*smoothstep(.0,.6,v.y+.2-v.x*.6)*aa(r-.67);
 vec3 c=mix(rim,face,aa(r-.68));c*=1.-.6*aa(abs(r-.68)-.009);o=on(o,c,aa(r-.78));`,
  // The disc from an electric meter: aluminium, with the black mark that counts its turns, held in a steel jaw.
  meter: `vec4 o=vec4(0.);float r=length(v);o=shade(o,length(v-vec2(.05,-.08))-.76,.2);vec2 p=turn(v,amp);vec2 e=v/max(r,.001);vec3 c=turned(v,vec3(.92,.94,.95),0.);
 float a=atan(p.y,p.x);float tick=abs(fract(a/(2.*PI)*100.)-.5);c*=1.-.55*aa(abs(r-.71)-.03)*smoothstep(.36,.42,tick);c=mix(c,vec3(.04,.05,.05),aa(abs(a)*r-.075)*aa(abs(r-.67)-.08));
 for(int i=0;i<3;i++){vec2 h=vec2(cos(float(i)*2.0944+1.),sin(float(i)*2.0944+1.))*.36;float d=length(p-h)-.055;c=mix(c,vec3(.03,.10,.085),aa(d));c+=.22*aa(abs(d-.006)-.005)*lit(vec3(-(v),.4));}
 c*=mix(1.,.5+.9*lit(vec3(e*1.4,1.)),smoothstep(.735,.76,r));c=mix(c,turned(v*2.,BRASS,0.),aa(r-.11));c*=1.-.5*aa(abs(r-.11)-.007);c=mix(c,vec3(.12),aa(r-.03));
 o=on(o,c,aa(r-.76));
 float jw=max(box(v-vec2(0.,.70),vec2(.30,.25),.035),-box(v-vec2(0.,.52),vec2(.115,.20),.02)*0.-9.);o=on(o,vec3(0.),.45*(1.-smoothstep(-.02,.09,box(v-vec2(.03,.655),vec2(.30,.25),.035)))*aa(r-.76));
 vec3 lam=vec3(.34,.39,.40)*(.75+.35*smoothstep(.2,.8,abs(fract(v.x*26.)-.5)*2.));float bv=smoothstep(-.03,0.,jw);lam*=mix(1.,.6+.9*step(v.x*.6-v.y+.7,.0),bv*.8);
 for(int s=0;s<2;s++){vec2 b=v-vec2(s==0?-.19:.19,.70);float d=length(b);lam=mix(lam,turned(b*3.,BRASS*.9,0.),aa(d-.045));lam=mix(lam,vec3(.08),aa(box(turn(b,.6+float(s)),vec2(.04,.007),.002)));}
 vec2 w=v-vec2(0.,.70);float cd=box(w,vec2(.105,.20),.04);float wv=fract(w.y*22.)-.5;vec3 cop=COPPER*(.3+.9*sqrt(max(0.,1.-4.*wv*wv)))*(.65+.5*sqrt(max(0.,1.-pow(w.x/.105,2.))));lam=mix(lam,cop,aa(cd));lam*=1.-.5*aa(abs(cd)-.008);o=on(o,lam,aa(jw));`,
  // A knife switch on slate: brass jaws, a copper blade and a black handle. amp is how far it stands open.
  switch: `vec4 o=vec4(0.);float b=box(v,vec2(.84,.52),.07);o=shade(o,box(v-vec2(.05,-.08),vec2(.84,.52),.07),.2);
 vec3 c=vec3(.085,.11,.115)*(.9+.25*hash(floor(v*vec2(22.,190.))))*(.85+.25*v.y);c+=vec3(.5)*smoothstep(-.025,0.,b)*max(0.,dot(normalize(v+.001),vec2(-.5,.8)))*.5;
 for(int i=0;i<4;i++){vec2 h=v-vec2(i<2?-.73:.73,mod(float(i),2.)<.5?-.41:.41);c=mix(c,turned(h*3.,STEEL*.9,0.),aa(length(h)-.045));c=mix(c,vec3(.06),aa(box(turn(h,.7+float(i)*1.3),vec2(.04,.007),.002)));}
 for(int s=0;s<2;s++){float sg=s==0?-1.:1.;vec2 j=v-vec2(.50*sg,0.);c*=1.-.5*(1.-smoothstep(-.02,.08,box(j-vec2(.025,-.04),vec2(.15,.23),.03)));float d=box(j,vec2(.15,.23),.03);vec3 br=BRASS*(.62+.22*sin(j.y*150.)*.15+.45*smoothstep(-.23,.23,j.y+j.x*.4));br*=mix(1.,.55+.8*step(0.,j.y-j.x*.8),smoothstep(-.028,0.,d)*.8);
  br=mix(br,turned((j-vec2(0.,.15))*3.,STEEL,0.),aa(length(j-vec2(0.,.15))-.04));br=mix(br,turned((j+vec2(0.,.15))*3.,STEEL,0.),aa(length(j+vec2(0.,.15))-.04));c=mix(c,br,aa(d));}
 vec2 pv=vec2(-.50,0.);vec2 p=turn(v-pv,amp);vec2 ps=turn(v-pv-vec2(.03,-.05)*(1.+amp),amp);float bl=box(p-vec2(.53,0.),vec2(.63,.062),.02);c*=1.-.5*(1.-smoothstep(-.02,.07,box(ps-vec2(.62,0.),vec2(.72,.062),.02)));o=on(o,c,aa(b));
 vec3 cu=COPPER*(.72+.5*smoothstep(-.06,.06,p.y)+.06*(hash(vec2(floor(p.y*220.),1.))-.5));cu*=mix(1.,.6+.9*step(0.,p.y),smoothstep(-.018,0.,bl)*.7);cu+=vec3(1.,.5,.14)*power*.10;o=on(o,cu,aa(bl));
 float hd=box(p-vec2(1.24,0.),vec2(.20,.088),.085);vec3 hn=vec3(0.,p.y/.088,sqrt(max(0.,1.-pow(p.y/.088,2.))));hn.xy=turn(hn.xy,-amp);vec3 bk=vec3(.045)+vec3(.16)*lit(hn)+vec3(.75)*shine(hn,24.);o=on(o,bk,aa(hd));o=on(o,BRASS*(.4+.8*lit(hn)),aa(box(p-vec2(1.05,0.),vec2(.025,.08),.01)));
 o=on(o,turned(p*3.,STEEL*1.1,0.),aa(length(p)-.075));o=on(o,vec3(.06),aa(abs(length(p)-.075)-.005)*.7);`,
  // The wall socket at the end of the line.
  socket: `vec4 o=vec4(0.);vec2 b=vec2(.30,.40);float d=box(v,b,.05);o=shade(o,box(v-vec2(.04,-.06),b,.05),.16);vec3 c=vec3(.90,.89,.84)*(.90+.10*v.y);c*=mix(1.,.72+.5*step(0.,v.y-v.x*.7),smoothstep(-.03,0.,d));
 vec2 q=v*1.28;float f=max(length(q)-.30,abs(q.y)-.245);c*=1.-.25*aa(abs(f)-.006);c*=1.-.10*(1.-smoothstep(-.03,.0,f))*0.;
 float h=min(box(q-vec2(-.105,.05),vec2(.021,.075),.004),box(q-vec2(.105,.05),vec2(.021,.062),.004));vec2 g=q-vec2(0.,-.12);h=min(h,max(length(g)-.05,-g.y-.035));c=mix(c,vec3(.03),aa(h));c+=.35*aa(abs(h-.008)-.005)*step(v.y+v.x*0.,.9)*max(0.,-g.y*2.+.1)*0.;
 c+=vec3(1.,.55,.15)*power*.22*exp(-max(h,0.)*26.);vec2 s=v-vec2(0.,.335);c=mix(c,vec3(.62)*(.6+.6*lit(vec3(s*18.,1.))),aa(length(s)-.024));o=on(o,c,aa(d));`,
};
// The figure on the dial, 60, drawn from two rings and a stroke.
const GLYPH = `float glyph(vec2 p){p.x+=.004;vec2 a=p-vec2(-.075,-.026),z=p-vec2(.078,0.);float six=abs(length(a*vec2(1.,1.))-.046)-.0135;vec2 s=turn(p-vec2(-.079,.047),-.50);six=min(six,box(s,vec2(.0135,.062),.004));float o=abs(box(z,vec2(.05,.083),.05))-.0135;return aa(min(six,o));}`;
const ROPE_VS = `attribute vec4 rope;uniform vec2 half_,eye;varying vec2 k;void main(){k=rope.zw;gl_Position=vec4((rope.xy-eye)/half_,0.,1.);}`;
// Bare copper rope between the parts. A brighter stretch runs along it with the current.
const ROPE_FS = `precision highp float;varying vec2 k;uniform float px,t,power,fade;
void main(){float y=k.y;float a=1.-smoothstep(1.-px/.05,1.,abs(y)*1.9);float yy=y*1.9;float lay=fract(k.x*7.5+yy*.42)-.5;float w=sqrt(max(0.,1.-4.*lay*lay));float body=sqrt(max(0.,1.-yy*yy));
 vec3 c=vec3(.86,.44,.22)*(.12+.95*w*body*(.72+.38*yy))+vec3(1.,.8,.6)*pow(w,6.)*pow(max(0.,1.-abs(yy-.42)*1.7),3.)*.55;float run=pow(.5+.5*cos(k.x*1.75-t*2.6),5.)*power;c+=vec3(1.,.52,.14)*run*(.25+.5*w)*body;
 float sh=.45*(1.-smoothstep(.45,1.,abs(y+.12)));float gl=run*.28*exp(-abs(y)*1.2)*smoothstep(1.,.55,abs(y));gl_FragColor=vec4(c*a+vec3(1.,.5,.13)*gl*(1.-a),max(a,max(sh,gl)))*fade;}`;

/** A place for each filing in the strokes of `text`: x, y, the angle it lies at, and 1. Those not needed get 0. */
function spell(text, count, [cx, cy], wide) {
  const w = 256, h = 128, c = document.createElement('canvas'), out = new Float32Array(count * 24);
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.font = '800 132px Archivo, sans-serif'; x.textAlign = 'center'; x.fillStyle = '#fff'; x.fillText(text, w / 2, 112);
  const on = x.getImageData(0, 0, w, h).data, lit = (i, j) => (i >= 0 && j >= 0 && i < w && j < h && on[(j * w + i) * 4 + 3] > 127 ? 1 : 0), inside = [];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (lit(i, j)) inside.push([i, j]);
  // A stroke's edge is where the ink stops: filings lie along it.
  const lie = (i, j) => { let gx = 0, gy = 0; for (let v = -9; v <= 9; v += 3) for (let u = -9; u <= 9; u += 3) { const k = lit(i + u, j + v); gx += u * k; gy -= v * k; } return Math.hypot(gx, gy) > 4 ? Math.atan2(gx, -gy) : Math.PI / 2.4; };
  const need = Math.min(count, Math.round((inside.length / (w * w)) * wide * wide * 640));
  for (let n = 0; n < count; n++) {
    // Spread by the golden ratio, so no stroke is left thin.
    const p = inside[Math.floor(((n * 0.6180339887) % 1) * inside.length)], used = n < need;
    const row = [cx + ((p[0] + ((n * 0.7548) % 1)) / w - 0.5) * wide, cy - ((p[1] + ((n * 0.5698) % 1)) / w - 0.25) * wide, lie(p[0], p[1]), used ? 1 : 0];
    for (let k = 0; k < 6; k++) out.set(row, n * 24 + k * 4);
  }
  return out;
}

export const bySoftware = (gl) => {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  return /swiftshader|llvmpipe|software|basic render/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
};
function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  const names = new Map();
  return { p, u: (n) => { if (!names.has(n)) names.set(n, gl.getUniformLocation(p, n)); return names.get(n); }, a: (n) => gl.getAttribLocation(p, n) };
}
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];

/** For a plate with nothing round it: filings get fewer towards the rim, so there is no edge to see. */
export function thinning({ size: [w, h] }, x, y) {
  const far = Math.hypot(x / (w / 2), y / (h / 2)), k = Math.max(0, Math.min(1, (1.02 - far) / 0.42));
  return k * k * (3 - 2 * k);
}

/** Scatter the filings once. Each keeps its place, two chances of its own, and the nearest copper. */
export function scatter(layout, count, seed = 7) {
  const runs = copper(layout), [W, H] = layout.size, data = new Float32Array(count * 60);
  let s = seed, n = 0; const random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  while (n < count) {
    const x = (random() - 0.5) * (W + 1.6), y = (random() - 0.5) * H, chance = random(), most = layout.loose ? thinning(layout, x, y) : 1;
    if (chance > most) continue; // looking for the copper is the slow part, so a place that is lost already does not
    const k = nearest(runs, x, y);
    if (chance > thickness(layout, x, y, k) * most) continue;
    const row = [x, y, random(), random(), k.along, k.far, k.tx, k.ty];
    for (let i = 0; i < 6; i++) { data.set(row, n * 60 + i * 10); data.set(CORNERS[i], n * 60 + i * 10 + 8); }
    n++;
  }
  return data;
}
/** Down a page only what is on screen is drawn, so its filings are laid from the foot up, in bands one unit deep. */
export function scatterPage(layout, dense, seed = 7) {
  const runs = copper(layout), [W, H] = layout.size, out = [], bands = [];
  let s = seed; const random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let foot = -H / 2; foot < H / 2; foot++) {
    bands.push(out.length / 60);
    const beside = runs.map((run) => run.filter((q) => Math.abs(q.y - foot - 0.5) < 2.6)).filter((run) => run.length), close = beside.length ? beside : runs;
    for (let i = 0; i < W * dense; i++) {
      const x = (random() - 0.5) * W, y = foot + random(), k = nearest(close, x, y);
      if (random() > thickness(layout, x, y, k)) continue;
      const a = random(), b = random();
      for (const c of CORNERS) out.push(x, y, a, b, k.along, k.far, k.tx, k.ty, c[0], c[1]);
    }
  }
  bands.push(out.length / 60);
  return { data: new Float32Array(out), bands };
}
function rope(layout) {
  const out = [], half = 0.095;
  for (const run of copper(layout)) for (let i = 0; i < run.length - 1; i++) {
    const p = [[run[i], -1], [run[i + 1], -1], [run[i + 1], 1], [run[i], -1], [run[i + 1], 1], [run[i], 1]];
    for (const [q, side] of p) out.push(q.x - q.ty * half * side, q.y + q.tx * half * side, q.along, side);
  }
  return new Float32Array(out);
}

/** Draws on `canvas`; `loose` gives one part no edge and no cable. Returns { draw(state), size(w, h, dpr) }, or null where the graphics are missing or too slow. */
export function plate(canvas, { slowToo = false, thin = 1, only = null, loose = false, page = null, shape } = {}) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl || (!slowToo && bySoftware(gl))) return null;
  const filing = program(gl, FILING_VS, FILING_FS), rail = program(gl, ROPE_VS, ROPE_FS), faces = {};
  for (const k in FACES) faces[k] = program(gl, PART_VS, `${SHARED}${k === 'dial' ? GLYPH : ''}void main(){${FACES[k]}gl_FragColor=o*fade;}`);
  const grains = gl.createBuffer(), quad = gl.createBuffer(), line = gl.createBuffer(), places = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(CORNERS.flat()), gl.STATIC_DRAW);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let layout = null, half = [1, 1], px = 0.01, count = 0, ropes = 0, spelled = false, holes = null, bands = null;
  const attribute = (at, size, stride, offset) => { if (at < 0) return; gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride, offset); };
  function lay(next) {
    layout = next; count = Math.round(layout.size[0] * layout.size[1] * (only ? 560 : 300) * thin);
    let filings;
    if (layout.page) { ({ data: filings, bands } = scatterPage(layout, page.dense)); count = filings.length / 60; } else filings = scatter(layout, count);
    gl.bindBuffer(gl.ARRAY_BUFFER, grains); gl.bufferData(gl.ARRAY_BUFFER, filings, gl.STATIC_DRAW);
    const r = loose ? new Float32Array(0) : rope(layout); ropes = r.length / 4; gl.bindBuffer(gl.ARRAY_BUFFER, line); gl.bufferData(gl.ARRAY_BUFFER, r, gl.STATIC_DRAW);
    const { magnet: m, cables: c } = layout;
    holes = [[...m, 0.63], ...COILS.map(([x, y]) => [m[0] + x, m[1] + y, 0.19]), ...CABLES.map(([x, y]) => [c[0] + x, c[1] + y, 0.375]), [...layout.dial, 0.8], [...layout.meter, 0.79], [layout.meter[0] - 0.12, layout.meter[1] + 0.72, 0.36], [layout.meter[0] + 0.12, layout.meter[1] + 0.72, 0.36], [...layout.socket, 0.44]].flat();
    spelled = false;
  }
  // Which filings can be on the canvas: all of them, but for a page only the bands in view.
  const inView = ([, y], egg) => { if (!bands || egg > 0) return [0, count]; const band = (v) => bands[Math.max(0, Math.min(bands.length - 1, Math.floor(v + layout.size[1] / 2)))], first = band(y - half[1] - 1); return [first, band(y + half[1] + 2) - first]; };
  const part = (kind, at, reach, st, amp = 0) => {
    if (Math.abs(at[1] - st.eye[1]) > half[1] + reach[1]) return;
    const f = faces[kind]; gl.useProgram(f.p); gl.uniform2fv(f.u('half_'), half); gl.uniform2fv(f.u('eye'), st.eye); gl.uniform2fv(f.u('at'), at); gl.uniform2fv(f.u('reach'), reach);
    for (const [k, v] of [['px', px], ['fade', st.fade], ['t', st.time], ['angle', st.angle], ['power', st.power], ['amp', amp]]) gl.uniform1f(f.u(k), v);
    gl.bindBuffer(gl.ARRAY_BUFFER, quad); attribute(f.a('corner'), 2, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 6);
  };
  const off = ([x, y], [a, b]) => [x + a, y + b];
  function parts(st, wires) {
    gl.useProgram(rail.p); gl.uniform2fv(rail.u('half_'), half); gl.uniform2fv(rail.u('eye'), st.eye); for (const [k, v] of [['px', px], ['t', st.time], ['power', st.power], ['fade', st.fade]]) gl.uniform1f(rail.u(k), v);
    gl.bindBuffer(gl.ARRAY_BUFFER, line); attribute(rail.a('rope'), 4, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, ropes);
    part('magnet', layout.magnet, [0.85, 0.85], st);
    COILS.forEach((c, k) => part('coil', off(layout.magnet, c), [0.5, 0.5], st, wires[k][2] / 0.16));
    CABLES.forEach((c, k) => part('cable', off(layout.cables, c), [0.56, 0.56], st, (Math.abs(wires[6 + k][2]) - 0.3) * 8));
    part('dial', layout.dial, [1.05, 1.05], st, st.needle); part('meter', layout.meter, [1.05, 1.05], st, st.disc);
    part('switch', layout.switch, [1.6, 1.75], st, st.open); part('socket', layout.socket, [0.55, 0.6], st);
  }
  return {
    /** Hands the graphics memory back before another plate takes over. */
    free: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
    /** Where a point of the canvas lies on the plate. */
    at: (x, y) => [(x * 2 - 1) * half[0], (1 - y * 2) * half[1]],
    layout: () => layout,
    size(w, h, dpr = 1) {
      const next = page ? page.layout : only ? layout ?? { ...closeUp(only, shape), loose } : layoutFor(w, h); if (next !== layout) lay(next);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      const unit = page ? page.unit : Math.min(w / layout.size[0], h / layout.size[1]);
      half = [w / 2 / unit, h / 2 / unit]; px = 1 / unit / dpr; gl.viewport(0, 0, canvas.width, canvas.height);
    },
    /** time in seconds; angle and disc in radians; power 0 to 1; needle and open in radians; hand [x, y, pull] in plate units; egg 0 to 1. */
    draw({ time = 0, angle = 0, disc = 0, power = 1, needle = 0, open = 0, hand = null, egg = 0, eye = [0, 0], day = 0 }) {
      const st = { time, angle, disc, power, needle, open, eye, fade: 1 - Math.min(1, egg * 1.7) };
      if (egg > 0 && !spelled) {
        const tall = layout.size[1] > layout.size[0], [mid, wide] = page ? page.egg : tall ? [[0, 0.6], 5.2] : [[0, 0.45], 6.6];
        gl.bindBuffer(gl.ARRAY_BUFFER, places); gl.bufferData(gl.ARRAY_BUFFER, spell('49', count, mid, wide), gl.STATIC_DRAW); spelled = true;
      }
      const { wires, magnets } = sources(layout, { angle, power, sway: needle }), pull = hand ? hand[2] : 0;
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (st.fade > 0) parts(st, wires);
      gl.useProgram(filing.p); const u = (n) => filing.u(n);
      gl.uniform3fv(u('wires'), wires.flat()); gl.uniform4fv(u('magnets'), [...magnets.map((m) => m.slice(0, 4)).flat(), hand?.[0] ?? 0, hand?.[1] ?? 0, 0, 0.8 * pull]); gl.uniform1fv(u('sizes'), [...magnets.map((m) => m[4]), pull > 0.01 ? 0.42 : 0]);
      gl.uniform3fv(u('holes'), holes); gl.uniform4f(u('slab'), layout.switch[0], layout.switch[1], 0.87, 0.55); gl.uniform2fv(u('half_'), half); gl.uniform2fv(u('eye'), eye);
      for (const [k, v] of [['px', px], ['egg', egg], ['day', day], ['fine', page ? page.fine : 1], ['t', time], ['power', power]]) gl.uniform1f(u(k), v);
      gl.bindBuffer(gl.ARRAY_BUFFER, grains); attribute(filing.a('seed'), 4, 40, 0); attribute(filing.a('wire'), 4, 40, 16); attribute(filing.a('corner'), 2, 40, 32);
      const place = filing.a('place');
      if (spelled) { gl.bindBuffer(gl.ARRAY_BUFFER, places); attribute(place, 4, 0, 0); } else if (place >= 0) gl.disableVertexAttribArray(place);
      const [first, some] = inView(eye, egg);
      for (const drop of [1, 0]) { gl.uniform1f(u('drop'), drop); gl.drawArrays(gl.TRIANGLES, first * 6, some * 6); }
    },
  };
}

export const TURN = 0.9, EGG_SECONDS = 6.5;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The start: the switch swings shut, the magnet comes up to speed, and the needle settles on sixty. */
export function start(t) {
  const shut = Math.max(0, Math.min(1, (t - 0.55) / 0.32)), power = smooth(0.87, 2.3, t);
  return { open: 0.62 * (1 - shut * shut), power, needle: -1.25 * (1 - smooth(1, 2.6, t)) + 0.16 * Math.sin((t - 2.2) * 4.2) * Math.exp(-Math.max(0, t - 2.2) * 1.5) * smooth(2, 2.4, t) };
}
export const eggAt = (since) => (since < 0 || since > EGG_SECONDS ? 0 : Math.min(smooth(0, 1.5, since), 1 - smooth(EGG_SECONDS - 1.4, EGG_SECONDS, since)));

export const place = (el, css) => { for (const k in css) el.style[k] = css[k]; };
/** The wall socket at the end of the line is a real button, so the surprise works by touch and by keyboard. */
export function socketButton(box, press) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'filings-socket'; b.setAttribute('aria-label', 'Wall socket');
  place(b, { position: 'absolute', transform: 'translate(-50%, -50%)', padding: '0', border: '0', background: 'none', cursor: 'pointer', borderRadius: '8px', minWidth: '44px', minHeight: '44px' });
  b.addEventListener('click', press);
  box.append(b);
  return b;
}

/**
 * Draws the picture in `box` and keeps it moving while it is on screen. `box` needs a size of its own and may hold a
 * <picture> to show without this script; it is hidden once the drawing is up. `only` shows one part close up.
 * Returns { stop }, or null where the picture has to stay.
 */
export function draw(box, { only = null, slowToo = false } = {}) {
  const canvas = document.createElement('canvas'), art = plate(canvas, { only, slowToo });
  if (!art) return null;
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), state = { time: 0, angle: 0.5, disc: 0.8, hand: [0, 0, 0], egg: -1 };
  canvas.setAttribute('aria-hidden', 'true');
  place(canvas, { position: 'absolute', inset: '0', width: '100%', height: '100%', pointerEvents: 'none' });
  if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
  const said = document.createElement('p');
  said.setAttribute('role', 'status'); said.className = 'filings-said';
  let raf = 0, last = 0, seen = true, want = 0;
  const paint = () => {
    const go = calm.matches || only ? { open: 0, power: 1, needle: 0 } : start(state.time), egg = state.egg < 0 ? 0 : calm.matches ? 1 : eggAt(state.time - state.egg);
    art.draw({ ...state, ...go, needle: go.needle + (calm.matches ? 0 : 0.022 * Math.sin(state.time * 1.3) * go.power), egg });
  };
  const over = () => { state.egg = -1; said.textContent = ''; delete box.dataset.egg; };
  const frame = (ts) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts; state.time += dt;
    const { power } = only ? { power: 1 } : start(state.time);
    state.angle += dt * TURN * power; state.disc += dt * 0.7 * power; state.hand[2] += (want - state.hand[2]) * (1 - Math.exp(-dt * 6));
    if (state.egg >= 0 && state.time - state.egg > EGG_SECONDS) over();
    paint();
  };
  const run = () => {
    const go = seen && !document.hidden && !calm.matches;
    if (go && !raf) { last = 0; raf = requestAnimationFrame(frame); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
    if (calm.matches) paint();
  };
  const button = only ? null : socketButton(box, () => {
    if (state.egg >= 0) { if (calm.matches) { over(); paint(); } return; }
    state.egg = state.time; box.dataset.egg = ''; said.textContent = '49 league games unbeaten. Arsenal, 2003 to 2004.';
    if (calm.matches) paint();
  });
  const fit = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    art.size(w, h, Math.min(2, devicePixelRatio || 1));
    if (button) { const l = art.layout(), p = toPercent(l.socket, l, w, h), unit = Math.min(w / l.size[0], h / l.size[1]); place(button, { left: `${p.x}%`, top: `${p.y}%`, width: `${unit * 0.62}px`, height: `${unit * 0.82}px` }); }
    paint();
  };
  const move = (e) => { const r = box.getBoundingClientRect(), [x, y] = art.at((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); state.hand[0] = x; state.hand[1] = y; want = 1; };
  const leave = () => { want = 0; };
  const sizes = new ResizeObserver(fit), sight = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); });
  box.prepend(canvas); if (!only) box.append(said);
  box.querySelectorAll('picture, picture img').forEach((p) => { p.style.visibility = 'hidden'; });
  fit(); sizes.observe(box); sight.observe(box); run();
  document.addEventListener('visibilitychange', run); calm.addEventListener('change', run);
  box.addEventListener('pointermove', move, { passive: true }); for (const n of ['pointerleave', 'pointercancel', 'pointerup']) box.addEventListener(n, leave);
  return { stop() { cancelAnimationFrame(raf); raf = 0; sizes.disconnect(); sight.disconnect(); document.removeEventListener('visibilitychange', run); calm.removeEventListener('change', run); box.removeEventListener('pointermove', move); canvas.remove(); button?.remove(); said.remove(); } };
}
