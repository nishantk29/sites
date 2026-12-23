# Bakes js/gettysburg/relief.js (elevations) and ways.js (roads and streams).
import pickle,numpy as np,math,base64,json,sys
from scipy.ndimage import median_filter,gaussian_filter,map_coordinates
from shapely.geometry import LineString,box
from shapely.ops import linemerge,unary_union
d=np.load('/tmp/w/dem.npz');A=d['A'].copy();X0,Y0=int(d['X0']),int(d['Y0']);Z=14
LAT,LON,M=39.8185,-77.2375,56.0
KX=math.cos(math.radians(LAT))*111320/M; KZ=111035/M
def geo(lat,lon): return (lon-LON)*KX,(LAT-lat)*KZ
def px(lat,lon):
    n=2**Z;r=math.radians(lat);return ((lon+180)/360*n-X0)*256,((1-math.asinh(math.tan(r))/math.pi)/2*n-Y0)*256
# modern highway and quarry out
cx=int(px(39.82,-77.205)[0]); A[:,cx:]=median_filter(A[:,cx:],41)
qx,qy=px(39.8006,-77.2127); yy,xx=np.mgrid[0:A.shape[0],0:A.shape[1]]; q=np.hypot(xx-qx,yy-qy)<82
sl=(slice(int(qy)-90,int(qy)+90),slice(int(qx)-90,int(qx)+90)); s=A[sl]; m=q[sl]; s[m]=s[~m].mean()
for _ in range(9000): s[m]=(0.25*(np.roll(s,1,0)+np.roll(s,-1,0)+np.roll(s,1,1)+np.roll(s,-1,1)))[m]
A[sl]=s; A=gaussian_filter(A,3.2)
HX,HZ,S=72,70,0.75; nx=int(2*HX/S)+1; nz=int(round(2*HZ/S))+1
g=np.zeros((nz,nx))
P=[[px(LAT-(-HZ+j*S)/KZ,LON+(-HX+i*S)/KX) for i in range(nx)] for j in range(nz)]
P=np.array(P); g=map_coordinates(A,[P[...,1],P[...,0]],order=1)
print(g.shape,g.min(),g.max()); base=math.floor(g.min())
q=np.round((g-base)*4).astype(int); dl=np.diff(q,axis=1,prepend=0); dl[:,0]=np.diff(q[:,0],prepend=q[0,0])
print('delta',dl.min(),dl.max()); assert abs(dl).max()<128
b=base64.b64encode(dl.astype(np.int8).tobytes()).decode()
open('js/gettysburg/relief.js','w').write(f'''// Ground height round Gettysburg, sampled every {S} units (42 m). Generated from AWS Terrain Tiles, which for this area are
// U.S. Geological Survey elevations (public domain). The modern quarry and highway cutting were smoothed away.
// Each row starts from the row above, then every number is the step from its neighbour, in quarters of a metre.
export const RELIEF = {{ nx: {nx}, nz: {nz}, x: {-HX}, z: {-HZ}, step: {S}, base: {base + int(q[0,0])/4}, data: '{b}' }};
''')
ov=pickle.load(open('/tmp/w/ov.pkl','rb')); clip=box(-HX,-HZ,HX,HZ)
def lines(items,tol,minlen=0):
    gs=[]
    for _,_,l in items:
        if l.geom_type not in('LineString','MultiLineString'): continue
        for k in (l.geoms if hasattr(l,'geoms') else [l]): gs.append(LineString([geo(y,x) for x,y in k.coords]))
    u=unary_union(gs).intersection(clip); u=linemerge(u) if u.geom_type!='LineString' else u
    out=[]
    for k in (u.geoms if hasattr(u,'geoms') else [u]):
        if k.geom_type=='LineString' and k.length>minlen: out.append([round(v,1) for c in k.simplify(tol).coords for v in c])
    return out
seg=ov['segment']; W=ov['water']
def named(ns,src=seg): return [r for r in src if r[0] in ns]
main=named(['Mummasburg Road','Mummasburg Street','Chambersburg Road','Buford Avenue','Chambersburg Street','Fairfield Road','West Middle Street','Emmitsburg Road','Steinwehr Avenue','Taneytown Road','South Washington Street','Baltimore Street','Baltimore Pike','Hanover Road','Hanover Street','York Road','York Street','Old Harrisburg Road','Harrisburg Street','Biglerville Road','Carlisle Street'])
minor=named(['Wheatfield Road','Millerstown Road','Herrs Ridge Road','Hunterstown Road'])
streets=named(['East Middle Street','East High Street','West High Street','South Stratton Street','North Stratton Street','North Washington Street','West Water Street','East Water Street','South Franklin Street','Lincoln Square'])
creek=named(['Rock Creek','Willoughby Run','Marsh Creek'],W)
run=named(['Plum Run','Stevens Run','Pitzer Run','Winebrenner Run','Rose Run',"Blocher's Run",'White Run','Guinn Run','Benner Run'],W)
R=dict(ROADS=lines(main,.12,.6),LANES=lines(minor,.15,.6),STREETS=lines(streets,.1,.6),CREEKS=lines(creek,.15,.5),RUNS=lines(run,.15,.8))
for k,v in R.items(): print(k,len(v),sum(map(len,v))//2)
open('js/gettysburg/ways.js','w').write('''// Roads, streets and streams round Gettysburg as lists of x, z, x, z... in field units. Simplified from OpenStreetMap by way of
// Overture Maps: (c) OpenStreetMap contributors, Open Database License 1.0 (this file is under the same licence).
// Only ways that were there in 1863 are kept; the courses are today's.
'''+''.join(f"export const {k} = {json.dumps(v,separators=(',',':'))};\n" for k,v in R.items()))
