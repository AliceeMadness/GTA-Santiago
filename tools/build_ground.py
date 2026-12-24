# Mapa de materiales del suelo (25 cm/px), arbolado, mobiliario, negocios y red viaria
import sys,time,math,collections
from common import *
import common
import shapely
from shapely.geometry import Polygon,LineString,Point
from shapely.ops import unary_union,linemerge
from shapely.strtree import STRtree
from PIL import Image,ImageDraw
from scipy.ndimage import gaussian_filter,zoom,label
from concurrent.futures import ProcessPoolExecutor
GRASS,FOREST,ASPH,SLAB,SETT,WALK,GRAV,CONC,TURF,TARTAN,WATER,SOIL,CURB,BALLAST,PARK=range(15)
if os.path.exists(RAW+'/H2.npy'):common.H[:]=np.load(RAW+'/H2.npy')
def num(s,d=0):
    try:return float(str(s).replace('m','').split(';')[0])
    except Exception:return d
WID={'motorway':9,'trunk':8.5,'primary':8,'secondary':7.5,'tertiary':7,'motorway_link':5.5,'trunk_link':5.5,'primary_link':5.5,'secondary_link':5,'tertiary_link':5,'unclassified':5.5,'residential':6.5,'living_street':5,'service':4,'pedestrian':5,'footway':2.2,'path':1.6,'track':2.8,'steps':2.6,'cycleway':2.2}
def alameda(lay,add,roads):
    # paseos del parque a su ancho real: el trazado está en web/js/alameda.js
    s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','web','js','alameda.js'),encoding='utf8').read();P=json.loads(s.split('/*json*/')[1].split('/*fin*/')[0])
    xy=lambda p:[(p[i],-p[i+1]) for i in range(0,len(p),2)]
    C=unary_union([Point(x,-z).buffer(r) for m,x,z,r in P['c']]+[Polygon(xy(p)).buffer(2) for m,p in P['a']])
    lay[:]=[(10,p,GRASS) if m in(WATER,TARTAN) and p.intersects(C) else (z,p,m) for z,p,m in lay]   # el agua y el caucho del mapa se cambian por el contorno de la ortofoto
    for w,p in P['p']+[(w,[v if i%2==0 else -v for i,v in enumerate(v for q in r[4] for v in q)]) for n,w in P['n'] for r in roads if r[3]==n]:add(20,LineString(xy(p)).buffer(w/2,quad_segs=3),GRAV)
    for m,x,z,r in P['c']:add(21,Point(x,-z).buffer(r),m)
    for m,p in P['a']:add(30 if m==WATER else 20.5 if m else 21,Polygon(xy(p)),m)
def prep():
    A=areas();tn,W,R=osm();fp=pickle.load(open(RAW+'/footprints.pkl','rb'))
    OLD=Polygon([ll2xy(lo,la) for la,lo in [(42.8768,-8.5475),(42.8757,-8.5440),(42.8766,-8.5405),(42.8790,-8.5388),(42.8806,-8.5385),(42.8826,-8.5388),(42.8842,-8.5412),(42.8848,-8.5445),(42.8836,-8.5468),(42.8822,-8.5487),(42.8800,-8.5484),(42.8785,-8.5480)]])
    urb=unary_union([p.centroid.buffer(30,quad_segs=2) for i,p,z,s in fp if s in(0,1,2,3,6,7)])
    near=unary_union([p.simplify(.5).buffer(6,quad_segs=1) for i,p,z,s in fp if s in(2,3,7,5,8,6)])
    shapely.prepare(urb);lay=[];roads=[];bridges=[]
    def add(z,g,i):
        for p in getattr(g,'geoms',[g]):
            if p.geom_type=='Polygon' and not p.is_empty:lay.append((z,p,i))
    add(1,near,WALK);add(2,OLD,SLAB)
    for i,g,t in A:
        lu=t.get('landuse');na=t.get('natural');le=t.get('leisure');am=t.get('amenity');hw=t.get('highway');sf=t.get('surface','')
        if t.get('location')=='underground' or t.get('tunnel')=='yes':continue
        if lu=='forest' or na=='wood':add(4,g,FOREST)
        elif am=='fountain':
            if OLD.contains(g):add(2.5,g.buffer(4),SLAB)   # la fuente va en geometría; se tapa el verde que sale del agua en la ortofoto
        elif na=='water' or t.get('waterway')=='riverbank' or le=='swimming_pool':add(30,g,WATER)
        elif le=='pitch':add(12,g,TURF if sf in('grass','artificial_turf','') and t.get('sport') in('soccer','rugby','american_football',None) else TARTAN if t.get('sport') in('tennis','basketball','multi','padel') else CONC)
        elif le=='track':add(11,g,TARTAN)
        elif le=='playground':add(11,g,TARTAN)
        elif am=='parking' and t.get('parking') in(None,'surface','street_side','lane'):add(10,g,PARK)
        elif am=='parking_space':add(13,g,PARK)
        elif lu=='grass' or le in('garden',) or na in('grassland',):add(9,g,GRASS)
        elif hw in('pedestrian','footway','service','living_street') or t.get('place')=='square':
            add(8,g,{'sett':SETT,'cobblestone':SETT,'asphalt':PARK,'concrete':CONC,'compacted':GRAV,'fine_gravel':GRAV,'gravel':GRAV,'ground':GRAV,'grass':GRASS}.get(sf,SLAB))
        elif lu=='railway':add(3,g,BALLAST)
    bl=collections.defaultdict(list)
    for i,(p,t,ns) in W.items():
        if len(p)<2:continue
        l=LineString(p)
        if t.get('railway') in('rail',) and t.get('tunnel')!='yes':
            if t.get('bridge') and t['bridge']!='no':bl[('rail',5)].append(l)
            else:add(14,l.buffer(2.6,cap_style='flat'),BALLAST)
            roads.append(['rail',5,0,'',p,0]);continue
        if t.get('waterway') in('river','stream') and t.get('tunnel') not in('yes','culvert'):add(6,l.difference(OLD).buffer(4 if t['waterway']=='river' else .9),WATER)
        hw=t.get('highway')
        if hw not in WID or t.get('area')=='yes' or t.get('indoor')=='yes':continue
        lanes=num(t.get('lanes'));w=num(t.get('width')) or WID[hw]
        if lanes>1 and hw not in('service','residential') and not t.get('width'):w=max(w,lanes*3.3+.8)
        o=1 if t.get('oneway')=='yes' or hw=='motorway' or t.get('junction')=='roundabout' else 0
        old=OLD.intersection(l).length>.5*l.length
        u=(not old) and shapely.contains_xy(urb,*l.interpolate(.5,normalized=True).coords[0])
        car=hw in('motorway','trunk','primary','secondary','tertiary','unclassified','residential','living_street') or hw.endswith('_link')
        if hw=='residential' and u and not t.get('width'):w=6 if o else 8.2
        if t.get('tunnel') in('yes','building_passage'):
            if t['tunnel']=='yes':continue
        br=t.get('bridge') and t['bridge']!='no'
        sf=t.get('surface');k={'asphalt':ASPH,'sett':SETT,'cobblestone':SETT,'unhewn_cobblestone':SETT,'paving_stones':SLAB if old or hw=='pedestrian' else WALK,'concrete':CONC,'compacted':GRAV,'gravel':GRAV,'fine_gravel':GRAV,'ground':GRAV,'dirt':GRAV,'unpaved':GRAV,'wood':CONC}.get(sf)
        if k is None:k=ASPH if car or hw=='service' else SLAB if old else WALK if hw in('footway','pedestrian','steps') and u else TARTAN if hw=='cycleway' else GRAV
        if old and k==ASPH and hw not in('primary','secondary','tertiary'):k=SLAB
        roads.append([hw,round(w,1),o,t.get('name',''),p,(1 if old else 0)|(2 if u else 0)|(4 if br else 0)|(8 if k==ASPH else 0)|(16 if hw=='steps' else 0)])
        if br:
            bl[(hw,round(w,1))].append(l);continue
        if hw=='steps':
            add(15,l.buffer(w/2,cap_style='flat'),SLAB if old else WALK);continue
        if car and u and hw not in('motorway','trunk') and t.get('sidewalk') not in('no','none'):
            add(16,l.buffer(w/2+2.2,quad_segs=3),WALK);add(17,l.buffer(w/2+.22,quad_segs=3),CURB)
        add(18 if hw=='service' else 19 if car else 15 if hw!='footway' or t.get('footway')!='crossing' else 14,l.buffer(w/2,quad_segs=3),k)
    for (hw,w),ls in bl.items():
        m=linemerge(ls) if len(ls)>1 else ls[0]
        for l in getattr(m,'geoms',[m]):
            c=list(l.coords);z=hz([c[0][0],c[-1][0]],[c[0][1],c[-1][1]])
            if l.length>4:bridges.append([hw,w,[[round(a,2),round(b,2)] for a,b in c],round(float(z[0]),2),round(float(z[1]),2)])
    alameda(lay,add,roads);lay.sort(key=lambda a:a[0]);return lay,roads,bridges
_S={}
def init():
    lay,_,_=pickle.load(open(RAW+'/lay.pkl','rb'));_S['lay']=lay;_S['tree']=STRtree([l[1] for l in lay])
    O=pickle.load(open(RAW+'/ortho1m.pkl','rb')).astype(np.float32);_S['O']=O
    fp=pickle.load(open(RAW+'/footprints.pkl','rb'));_S['ft']=STRtree([f[1] for f in fp]);_S['nf']=len(fp)
def cesped(green,q):
    # en el casco viejo, las manchas verdes de menos de 60 m2 sobre el enlosado son toldos o verdín, no césped
    s=q==SLAB
    if not s.any():return green
    lb,n=label(green);a=np.bincount(lb.ravel(),minlength=n+1)<960;return green&~(a[lb]&s)
def tile(ij):
    i,j=ij;ox,oy=X0+i*TS,Y0+j*TS;N=1024
    # base desde la ortofoto
    m=8;r0=int(Y1-(oy+TS))-m;c0=int(ox-X0)-m
    O=_S['O'];rr=np.clip(np.arange(r0,r0+TS+2*m),0,O.shape[0]-1);cc=np.clip(np.arange(c0,c0+TS+2*m),0,O.shape[1]-1)
    a=O[rr][:,cc];a=np.stack([gaussian_filter(a[...,k],1.2) for k in range(3)],-1)
    r,g,b=a[...,0],a[...,1],a[...,2];veg=np.maximum(g-(r+b)/2-5,np.minimum(g-b-13,g-r+5))
    vz=zoom(veg[m:-m,m:-m],4,order=1);im=Image.fromarray(np.where(vz>0,GRASS,GRAV).astype(np.uint8),'L');d=ImageDraw.Draw(im)
    from shapely.geometry import box
    bx=box(ox-2,oy-2,ox+TS+2,oy+TS+2);green=vz>2
    fix=False
    for k in sorted(_S['tree'].query(bx)):
        z,p,t=_S['lay'][k]
        if z>2 and not fix:
            q=np.asarray(im).copy();q[cesped(green,q)]=GRASS;im=Image.fromarray(q,'L');d=ImageDraw.Draw(im);fix=True
        f=lambda R:[((x-ox)*4-.5,(oy+TS-y)*4-.5) for x,y in R.coords]
        if p.interiors:
            ms=Image.new('1',(N,N));dm=ImageDraw.Draw(ms);dm.polygon(f(p.exterior),fill=1)
            for h in p.interiors:dm.polygon(f(h),fill=0)
            im.paste(t,(0,0),ms)
        else:d.polygon(f(p.exterior),fill=t)
    if not fix:
        q=np.asarray(im).copy();q[cesped(green,q)]=GRASS;im=Image.fromarray(q,'L')
    open(f'{OUT}/ground/{i}_{j}.bin.gz','wb').write(__import__('gzip').compress(im.convert('L').tobytes(),7))
    I=np.asarray(im)
    # arbolado: manchas oscuras y verdes
    lum=(r+g+b)/3;tm=((lum<100)&(g>r+4)&(g>b+3))[m:-m,m:-m]
    rs=np.random.RandomState(i*100+j);sp=6.0;k=np.arange(0,TS,sp);gx,gy=np.meshgrid(k,k);px=(gx+rs.rand(*gx.shape)*sp).ravel();py=(gy+rs.rand(*gx.shape)*sp).ravel()
    ok=(px<TS)&(py<TS);px,py=px[ok],py[ok];ii=I[(py*4).astype(int),(px*4).astype(int)]
    t=tm[py.astype(int),px.astype(int)];keep=(t&np.isin(ii,[GRASS,FOREST,GRAV]))|((ii==FOREST)&(rs.rand(len(px))<.75))
    px,py,ii=px[keep],py[keep],ii[keep];wx=ox+px;wy=oy+TS-py
    if len(wx):
        bad=np.zeros(len(wx),bool);h=_S['ft'].query(shapely.points(wx,wy),predicate='dwithin',distance=2.5);bad[h[0]]=True;wx,wy,ii=wx[~bad],wy[~bad],ii[~bad]
    dens=gaussian_filter(tm.astype(np.float32),10)
    out=[]
    for x,y,q in zip(wx,wy,ii):
        dd=dens[min(TS-1,int(oy+TS-y)),min(TS-1,int(x-ox))];far=math.hypot(x,y)>900
        u=rs.rand();ty=0
        if dd>.55 and far:ty=1 if u<.45 else 2 if u<.6 else 0
        elif u<.06:ty=3
        elif u<.2 and dd<.3:ty=5
        H0={0:(6,12),1:(15,25),2:(10,17),3:(6,13),5:(2,4)}[ty]
        out.append([round(float(x),1),round(float(y),1),ty,round(float(rs.uniform(*H0))*(1.0 if dd>.25 else .8),1)])
    return out
if __name__=='__main__':
    T0=time.time();os.makedirs(OUT+'/ground',exist_ok=True)
    r=prep();pickle.dump(r,open(RAW+'/lay.pkl','wb'));print('capas',len(r[0]),'viario',len(r[1]),'puentes',len(r[2]),round(time.time()-T0),flush=True)
    T=[]
    with ProcessPoolExecutor(8,initializer=init) as p:
        for o in p.map(tile,[(i,j) for i in range(NX) for j in range(NY)],chunksize=12):T+=o
    pickle.dump(T,open(RAW+'/trees.pkl','wb'));print('árboles',len(T),round(time.time()-T0))
    import pack_ground;pack_ground.pack()
    print(sum(os.path.getsize(f'{OUT}/ground/{f}') for f in os.listdir(OUT+'/ground'))//2**20,'MB')
