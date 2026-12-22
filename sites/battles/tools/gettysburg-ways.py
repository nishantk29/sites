import pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.compute as pc, pickle, sys, time, shapely.wkb as W, os
import urllib.request,re
b='overturemaps-us-west-2'
rel=sorted(re.findall(r'<Prefix>release/([^/<]+)/',urllib.request.urlopen(f'https://{b}.s3.us-west-2.amazonaws.com/?list-type=2&prefix=release/&delimiter=/').read().decode()))[-1]
print(rel)
s3=fs.S3FileSystem(anonymous=True,region='us-west-2',proxy_options=os.environ.get('HTTPS_PROXY'), tls_ca_file_path=os.path.expanduser('~/.ccr/ca-bundle.crt'))
out={}
for th,ty,cols in [('base','water',['names','subtype','geometry']),('transportation','segment',['names','class','geometry'])]:
    t0=time.time()
    d=ds.dataset(f'{b}/release/{rel}/theme={th}/type={ty}/',filesystem=s3,format='parquet')
    f=(pc.field('bbox','xmin')<-77.185)&(pc.field('bbox','xmax')>-77.288)&(pc.field('bbox','ymin')<39.854)&(pc.field('bbox','ymax')>39.783)
    t=d.to_table(columns=cols,filter=f).to_pylist()
    out[ty]=[((r['names'] or {}).get('primary'),r.get('class') or r.get('subtype'),W.loads(r['geometry'])) for r in t]
    print(ty,len(t),time.time()-t0)
    pickle.dump(out,open('ov.pkl','wb'))
