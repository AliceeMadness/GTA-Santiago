import os,json,gzip,pickle,re,zipfile
import numpy as np
from pyproj import Transformer
ROOT=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
RAW=ROOT+'/tools/raw';OUT=ROOT+'/web/data';os.makedirs(OUT,exist_ok=True)
CX,CY=537190.7254955084,4747656.342992419   # catedral, EPSG:25829
X0,Y0,X1,Y1=-3328,-3072,4096,3072;TS=256;NX=(X1-X0)//TS;NY=(Y1-Y0)//TS
_t=Transformer.from_crs(4326,25829,always_xy=True)
def ll2xy(lon,lat):
    x,y=_t.transform(lon,lat);return np.asarray(x)-CX,np.asarray(y)-CY
def cached(name,fn):
    p=f'{RAW}/{name}.pkl'
    if os.path.exists(p):return pickle.load(open(p,'rb'))
    r=fn();pickle.dump(r,open(p,'wb'));return r
def save(name,obj):
    b=json.dumps(obj,separators=(',',':'),ensure_ascii=False).encode()
    with open(f'{OUT}/{name}.json.gz','wb') as f:f.write(gzip.compress(b,7,mtime=0))
    print(name,len(b)//1024,'KB ->',os.path.getsize(f'{OUT}/{name}.json.gz')//1024,'KB')
# ---- relieve ----
def _height():
    import tifffile
    from scipy.ndimage import gaussian_filter,map_coordinates
    a=tifffile.imread(RAW+'/mdt.tif').astype(np.float32)
    a=gaussian_filter(a,2.2)            # el servicio da metros enteros: se suaviza el escalonado
    n=4;xs=np.arange(X0,X1+1,n);ys=np.arange(Y0,Y1+1,n)
    gx,gy=np.meshgrid(xs,ys)
    inv=Transformer.from_crs(25829,4326,always_xy=True)
    lo,la=inv.transform(gx+CX,gy+CY)
    r=(42.91-la)/4.504504504504404e-05-.5;c=(lo+8.588)/4.504887377815481e-05-.5
    return map_coordinates(a,[r,c],order=1,mode='nearest').astype(np.float32)
H=cached('height',_height)              # H[j,i]: y=Y0+4j, x=X0+4i
def hz(x,y):
    """altura igual que la malla: cada celda en dos triángulos"""
    fx=np.clip((np.asarray(x,float)-X0)/4,0,H.shape[1]-1.001);fy=np.clip((np.asarray(y,float)-Y0)/4,0,H.shape[0]-1.001)
    i=fx.astype(int);j=fy.astype(int);u=fx-i;v=fy-j
    a=H[j,i];b=H[j,i+1];c=H[j+1,i];d=H[j+1,i+1]
    return np.where(u+v<=1,a+(b-a)*u+(c-a)*v,d+(c-d)*(1-u)+(b-d)*(1-v))
# ---- OSM ----
def _osm():
    d=json.load(open(RAW+'/osm.json',encoding='utf8'))['elements']
    N=[e for e in d if e['type']=='node']
    x,y=ll2xy([e['lon'] for e in N],[e['lat'] for e in N])
    P={e['id']:(round(float(a),2),round(float(b),2)) for e,a,b in zip(N,x,y)}
    tn=[(e['id'],P[e['id']],e['tags']) for e in N if e.get('tags')]
    W={e['id']:([P[i] for i in e['nodes'] if i in P],e.get('tags',{}),e['nodes']) for e in d if e['type']=='way'}
    R=[(e['id'],e.get('tags',{}),[(m['role'],m['ref']) for m in e['members'] if m['type']=='way']) for e in d if e['type']=='relation']
    return tn,W,R
def _areas():
    from shapely.geometry import Polygon,LineString
    from shapely.ops import polygonize,unary_union
    tn,W,R=cached('osm',_osm);out=[]
    for i,(p,t,_) in W.items():
        if t and len(p)>3 and p[0]==p[-1]:
            g=Polygon(p)
            if not g.is_valid:g=g.buffer(0)
            if g.area>1:out.append(('w%d'%i,g,t))
    for i,t,m in R:
        o=[LineString(W[r][0]) for k,r in m if k!='inner' and r in W and len(W[r][0])>1];n=[LineString(W[r][0]) for k,r in m if k=='inner' and r in W and len(W[r][0])>1]
        g=unary_union(list(polygonize(unary_union(o)))) if o else None
        if g is None or g.is_empty:continue
        if n:g=g.difference(unary_union(list(polygonize(unary_union(n)))))
        out.append(('r%d'%i,g.buffer(0),t))
    return out
def osm():return cached('osm',_osm)
def areas():return cached('areas',_areas)
# ---- Catastro ----
def _cat():
    from shapely.geometry import Polygon
    z=zipfile.ZipFile(RAW+'/bu.zip');res=[]
    def rings(s):
        r=[]
        for m in re.finditer(r'<gml:(exterior|interior)>.*?<gml:posList[^>]*>([^<]*)<',s,re.S):
            v=np.array(m.group(2).split(),float).reshape(-1,2)-(CX,CY);r.append((m.group(1),v))
        return r
    t=z.read('A.ES.SDGC.BU.15079.buildingpart.gml').decode();parts=[]
    for s in t.split('<gml:featureMember>')[1:]:
        r=rings(s)
        if not r:continue
        x,y=r[0][1][0]
        if not(X0-50<x<X1+50 and Y0-50<y<Y1+50):continue
        f=re.search(r'numberOfFloorsAboveGround>(\d+)',s);f=int(f.group(1)) if f else 0
        if f<1:continue
        g=Polygon(r[0][1],[v for k,v in r[1:] if k=='interior']).buffer(0)
        if g.area>2:parts.append((g,f,re.search(r'BU\.(\w+?)_part',s).group(1)))
    t=z.read('A.ES.SDGC.BU.15079.building.gml').decode();info={}
    for s in t.split('<gml:featureMember>')[1:]:
        i=re.search(r'gml:id="ES\.SDGC\.BU\.(\w+)"',s);y=re.search(r'<bu-core2d:beginning>(-?\d+)-',s);u=re.search(r'currentUse>([^<]*)<',s)
        if i:info[i.group(1)]=(int(y.group(1)) if y else 0,u.group(1) if u else '')
    return parts,info
def cat():return cached('cat',_cat)
def _ortho():
    from PIL import Image
    im=Image.new('RGB',(8192,8192))
    for i in range(8):
        for j in range(8):im.paste(Image.open(f'{RAW}/ortho/{i}_{j}.jpg').resize((1024,1024),Image.LANCZOS),(i*1024,(7-j)*1024))
    im=im.crop((X0+4096,4096-Y1,X1+4096,4096-Y0));im.save(OUT+'/ortho.jpg',quality=80);return np.asarray(im)
def ortho():return cached('ortho1m',_ortho)     # [fila,col] fila 0 = norte
