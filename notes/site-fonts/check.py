import io,re,json,subprocess,urllib.request,collections
from fontTools.ttLib import TTFont
UA="Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"
def get(u):
    for i in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u,headers={"User-Agent":UA}),timeout=30).read()
        except Exception as e: err=e
    raise err
fams={"Young Serif":"","Familjen Grotesk":":wght@400..700","Gloock":"","Barlow":":wght@400;600;700","Barlow Semi Condensed":":wght@600;700","Overpass":":wght@400..800",
"Libre Franklin":":wght@400..800","Literata":":opsz,wght@7..72,400..700","Source Serif 4":":opsz,wght@8..60,400..700","Big Shoulders":":opsz,wght@10..72,600..900","Hanken Grotesk":":wght@400..700",
"Funnel Display":":wght@400..700","Atkinson Hyperlegible Next":":wght@400..700","Zilla Slab":":wght@600;700","Instrument Sans":":wght@400..700"}
repo=subprocess.check_output(["git","rev-parse","--show-toplevel"],text=True).strip()
text={}
for s in ["sites-hub","nyc-trains","promise-tracker","reelmap","manuals"]:
    files=subprocess.check_output(["git","-C",repo,"ls-tree","-r","--name-only","origin/main","sites/"+s],text=True).split()
    c=collections.Counter()
    for f in files:
        if re.search(r"\.(json|js|ts|html|mjs)$",f) and not re.search(r"vendor|/test|e2e|scripts|lock",f):
            b=subprocess.check_output(["git","-C",repo,"show","origin/main:"+f]).decode("utf8","ignore")
            b=re.sub(r"\\u([0-9a-fA-F]{4})",lambda m:chr(int(m[1],16)),b)
            c.update(ch for ch in b if ord(ch)>127 and ch.isprintable())
    text[s]=c
    print(s,"non-ascii:","".join(k for k,_ in c.most_common(60)))
for n,q in fams.items():
    css=get("https://fonts.googleapis.com/css2?family="+n.replace(" ","+")+q+"&display=swap").decode()
    blocks=re.findall(r"/\* (\S+) \*/\s*@font-face \{(.*?)\}",css,re.S)
    size={};cmap=set();feats=set();lic=""
    seen=set()
    for sub,body in blocks:
        if sub not in("latin","latin-ext"): continue
        u=re.search(r"url\((.*?)\)",body)[1]
        if u in seen: continue
        seen.add(u);d=get(u);size[sub]=size.get(sub,0)+len(d)
        f=TTFont(io.BytesIO(d));cmap|=set(f.getBestCmap())
        if "GSUB" in f and f["GSUB"].table.FeatureList: feats|={r.FeatureTag for r in f["GSUB"].table.FeatureList.FeatureRecord}
        dig=[f["hmtx"][f.getBestCmap()[ord(x)]][0] for x in "0123456789" if ord(x) in f.getBestCmap()]
        if sub=="latin": lining=len(set(dig))==1
    miss={s:"".join(ch for ch,_ in c.most_common() if ord(ch) not in cmap)[:30] for s,c in text.items()}
    slug=n.lower().replace(" ","")
    try: get("https://raw.githubusercontent.com/google/fonts/main/ofl/%s/OFL.txt"%slug);lic="OFL"
    except Exception: lic="?"
    ital="yes" if b"italic" in get("https://raw.githubusercontent.com/google/fonts/main/ofl/%s/METADATA.pb"%slug) else "no"
    print(f"\n## {n} licence={lic} italic={ital} KB={ {k:round(v/1024,1) for k,v in size.items()} } tnum={'tnum' in feats} digits_equal={lining}\n missing={miss}")
