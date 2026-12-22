import numpy as np, base64, sys
sys.path.insert(0,'/tmp/work')
from dem import M,px,ll
from scipy import ndimage as nd
X=np.arange(-120,121);Z=np.arange(-104,105)
SS=4
xs=np.linspace(-120,120,240*SS+1);zs=np.linspace(-104,104,208*SS+1)
P=np.array([px(*ll(x,0))[0] for x in xs]);Q=np.array([px(*ll(0,z))[1] for z in zs])
gx,gy=np.meshgrid(P,Q)
hi=nd.map_coordinates(nd.gaussian_filter(M,3),[gy,gx],order=1,mode='nearest')
land=(hi>0.6).astype(float)
# Manoel Island was an island: reopen the channel that is a causeway on the elevation data.
XX,ZZ=np.meshgrid(xs,zs)
land[(abs(XX+42.5)<1.3)&(ZZ>-58)&(ZZ<-46)]=0
land=(nd.gaussian_filter(land,SS*0.8)>0.5)
lab,n=nd.label(land)
sz=nd.sum(land,lab,range(1,n+1))
for i,s in enumerate(sz):
  if s<SS*SS*20: land[lab==i+1]=False
din=nd.distance_transform_edt(land)/SS; dout=nd.distance_transform_edt(~land)/SS
h=nd.gaussian_filter(np.clip(hi,0,None),SS*0.9)
# one byte: 0..95 sea (distance to shore up to 19 units), 96..255 land (metres, tapered to 0 at the shore)
hh=np.minimum(h, din*9+0.2)
v=np.where(land,96+np.clip(hh,0,66)*159/66,96-np.clip(dout,0,19)*5)
v=nd.gaussian_filter(v,SS*0.35)
g=np.rint(v[::SS,::SS]).astype(np.uint8)
print(g.shape,g.min(),g.max(),h.max())
open('harbour.b64','w').write(base64.b64encode(g.tobytes()).decode())
np.save('g.npy',g)
from PIL import Image
big=nd.zoom(g.astype(float),4,order=3)
Image.fromarray(np.where(big>96,big,big*0.6).clip(0,255).astype(np.uint8)).save('g.png')
