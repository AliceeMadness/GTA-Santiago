# Volúmenes, fachadas y tejados de todos los edificios
import sys,time,math,collections
from common import *
import numpy as np,shapely
from shapely.geometry import Polygon,LineString,Point,MultiPolygon,box
from shapely.ops import unary_union,linemerge
from shapely.strtree import STRtree
import mapbox_earcut as earcut
T0=time.time()
def log(*a):print(f'[{time.time()-T0:.0f}s]',*a,flush=True)
def polys(g):
    if g.is_empty:return []
    if g.geom_type=='Polygon':return [g]
    return [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
def tri(p):
    r=[np.asarray(p.exterior.coords)[:-1,:2]]+[np.asarray(h.coords)[:-1,:2] for h in p.interiors]
    v=np.vstack(r);e=np.cumsum([len(a) for a in r]).astype(np.uint32)
    return v,np.asarray(earcut.triangulate_float64(v,e)).reshape(-1,3)
A=areas();tn,W,R=osm()
# ---------- plazas y zócalo de la catedral a nivel ----------
CATH=next(g for i,g,t in A if i=='r5386197')
def flatten(g,z,w=5):
    gx,gy=np.meshgrid(np.arange(X0,X1+1,4),np.arange(Y0,Y1+1,4))
    b=g.buffer(w).bounds;m=(gx>b[0])&(gx<b[2])&(gy>b[1])&(gy<b[3])
    d=shapely.distance(shapely.points(gx[m],gy[m]),g);k=np.clip(1-d/w,0,1);H[m]=H[m]*(1-k)+z*k
OBR=next(g for i,g,t in A if i=='w372069669')
flatten(OBR.buffer(-3),252.3,6)
flatten(CATH.difference(OBR.buffer(4)).buffer(-5),257.6,5)
OLD=Polygon([ll2xy(lo,la) for la,lo in [(42.8768,-8.5475),(42.8757,-8.5440),(42.8766,-8.5405),(42.8790,-8.5388),(42.8806,-8.5385),(42.8826,-8.5388),(42.8842,-8.5412),(42.8848,-8.5445),(42.8836,-8.5468),(42.8822,-8.5487),(42.8800,-8.5484),(42.8785,-8.5480)]])
OLD2=unary_union([OLD]+[LineString(p).buffer(28) for p,t,_ in W.values() if len(p)>1 and t.get('name') in('Rúa de San Pedro','Rúa das Hortas','Rúa do Pombal','Rúa do Cruceiro do Gaio','Rúa das Carretas','Rúa de Sar','Rúa do Carme de Abaixo','Rúa dos Loureiros') and 'highway' in t])
# ---------- calles (para saber qué fachada da a la calle) ----------
roads=[(LineString(p),t) for p,t,_ in W.values() if len(p)>1 and t.get('highway') and t.get('tunnel')!='yes' and t['highway'] not in('steps','track','path','cycleway','motorway','trunk','motorway_link','trunk_link') and not(t['highway']=='footway' and t.get('footway'))]
rtree=STRtree([r[0] for r in roads])
arcl=unary_union([g for g,t in roads if t.get('name') in('Rúa do Vilar','Rúa Nova','Rúa do Vilar ')]);arc=arcl.buffer(7.5)
def along(a,b):      # ¿la fachada va paralela a la rúa? (las laterales de esquina no llevan soportal)
    m=(a+b)/2;g=min(getattr(arcl,'geoms',[arcl]),key=lambda q:q.distance(Point(m)));u=g.project(Point(m));p,q=g.interpolate(max(0,u-3)),g.interpolate(min(g.length,u+3));d=np.array([q.x-p.x,q.y-p.y]);e=b-a;return abs(d@e)>.82*np.hypot(*d)*np.hypot(*e)
# ---------- edificios base ----------
def lv(t):
    try:return max(1,int(float(t['building:levels'].split(';')[0])))
    except Exception:return 0
def ht(t):
    try:return float(t['height'].replace('m',''))
    except Exception:return 0
CUSTOM=set('637168822 637168825 793961278 793961279 793961282 793961283 793961327 793961331 793961332 794277863 794277864 794277865 794277866 794277870 794277871 794277872 793961330 793961273'.split())   # se modelan a mano
ZOV={'r5386197':257.6,'r17048057':252.3,'r206772':252.3,'r2716461':252.3,'w178564573':252.4}
_c,_s=math.cos(.1134),math.sin(.1134);loc=lambda u,v:(20.3+u*_c-v*_s,.5+u*_s+v*_c)      # marco local de la catedral
NAVE=Polygon([loc(-56,-90),loc(60,-90),loc(60,60),loc(-56,60)])
FRONT=Polygon([loc(-86,-19),loc(-64.5,-19),loc(-64.5,19),loc(-86,19)])
flatten(Polygon([loc(-9,-60),loc(12,-60),loc(12,-46.5),loc(-9,-46.5)]),255.25,4)
# ---------- pasadizos bajo edificios (tunnel=building_passage) ----------
PW={'living_street':4.6,'service':4.4,'pedestrian':3.8,'steps':3,'footway':3}
_pl=[(LineString(p),t) for p,t,_ in W.values() if len(p)>1 and t.get('highway') in PW and t.get('tunnel') in('building_passage','covered')]
MERC=box(240,-125,310,-8);PAS=[]
_m=linemerge(unary_union([l for l,t in _pl]))
for l in getattr(_m,'geoms',[_m]):
    if l.within(MERC) or l.intersection(CATH.buffer(-6)).length>5:continue   # el interior de la catedral y el mercado van aparte
    ts=[(q,t) for q,t in _pl if q.distance(l)<.01 and q.intersection(l).length>.1]
    w=max([PW[t['highway']] for q,t in ts]+[0]);w=max([float(t['width']) for q,t in ts if t.get('width','').replace('.','').isdigit()] or [w])
    n=next((t['name'] for q,t in ts if t.get('name')),'')
    if n=='Arco do Pazo':w=3.9
    L=l.length;c=list(l.coords);z0,z1=(float(hz(*q)) for q in(c[0],c[-1]))
    st=[]                                                        # tramos con escalones, medidos a lo largo del pasadizo
    for q,t in ts:
        if t['highway']=='steps':a,b=sorted((l.project(Point(q.coords[0])),l.project(Point(q.coords[-1]))));st.append((a,b,int(t.get('step_count') or round((b-a)/.36))))
    st.sort();up=min(1,abs(z1-z0)/max(.01,sum(k*.17 for a,b,k in st))) if st else 0;rest=(z1-z0)-math.copysign(sum(k*.17 for a,b,k in st)*up,z1-z0);fl=max(.1,L-sum(b-a for a,b,k in st))
    def F(s_,st=st,z0=z0,z1=z1,up=up,rest=rest,fl=fl,l=l):
        if not st:return float(hz(*l.interpolate(s_).coords[0]))
        e=sum(k*.17*min(1,max(0,(s_-a)/(b-a))) for a,b,k in st);f=s_-sum(min(b-a,max(0,s_-a)) for a,b,k in st);return z0+math.copysign(e*up,z1-z0)+rest*f/fl
    PAS.append(dict(l=l,w=w,F=F,st=st,n=n,old=OLD2.contains(l.interpolate(.5,normalized=True))))
for p in PAS:
    if p['st']:      # el terreno sigue los escalones y el rellano
        gx,gy=np.meshgrid(np.arange(X0,X1+1,4),np.arange(Y0,Y1+1,4));b=p['l'].buffer(4).bounds;m=(gx>b[0])&(gx<b[2])&(gy>b[1])&(gy<b[3])
        q=shapely.points(gx[m],gy[m]);d=shapely.distance(q,p['l']);z=np.array([p['F'](p['l'].project(k)) for k in q]);H[m]=np.where(d<4,z,H[m])
base=[];partsO=[]
for i,g,t in A:
    c=g.representative_point() if not g.is_empty else None
    if c is None or not(X0+20<c.x<X1-20 and Y0+20<c.y<Y1-20):continue
    if t.get('building:part') and 'building' not in t:
        if i[1:] not in CUSTOM:partsO.append((g,t))
        continue
    if i!='r5386197' and FRONT.contains(c):continue
    if 'building' in t and t['building'] not in('no','construction') and t.get('location')!='underground':
        if t['building']=='bell_tower' and g.within(CATH):continue
        for k,p in enumerate(polys(g.buffer(0))):
            if p.area>5:base.append([i+('_%d'%k if k else ''),p,t])
cp,info=cat();ctree=STRtree([p[0] for p in cp])
cc=np.array([p[0].representative_point().coords[0] for p in cp])
# Edificios del Catastro que faltan en OSM
bt=STRtree([b[1] for b in base]);hit=set(bt.query(shapely.points(cc),predicate='intersects')[0].tolist())
byref=collections.defaultdict(list)
for k,(g,f,r) in enumerate(cp):
    if k not in hit and g.representative_point().distance(CATH)>1 and not FRONT.contains(g.representative_point()):byref[r].append(k)
n0=len(base)
allb=unary_union([b[1] for b in base])
for r,ks in byref.items():
    for p in polys(unary_union([cp[k][0] for k in ks])):
        if p.area<14:continue
        c=p.representative_point()
        if not(X0+20<c.x<X1-20 and Y0+20<c.y<Y1-20):continue
        ov=bt.query(p)
        if len(ov) and unary_union([base[o][1] for o in ov]).intersection(p).area>.15*p.area:continue
        base.append(['c'+r,p,{'building':'yes'}])
log('edificios OSM',n0,'+ Catastro',len(base)-n0)
# partes OSM asignadas a su edificio
bt=STRtree([b[1] for b in base]);po=collections.defaultdict(list)
for g,t in partsO:
    for o in bt.query(g.representative_point(),predicate='intersects'):po[int(o)].append((g,t));break
pc=collections.defaultdict(list)
for k,o in zip(*bt.query(shapely.points(cc),predicate='intersects')):pc[int(o)].append(int(k))
ORT=ortho()
_so=json.load(open(ROOT+'/tools/soportales.json',encoding='utf8'));NOARC=[LineString([a[:2],a[2:]]) for a in _so['no']]    # vistos en foto: ahí no hay soportal
def noarc(A,B):l=LineString([A,B]);return any(q.distance(Point((A+B)/2))<.6 and q.buffer(.8).intersection(l).length>.5*l.length for q in NOARC)
ALT=json.load(open(RAW+'/mapillary/alturas.json')) if os.path.exists(RAW+'/mapillary/alturas.json') else {};nal=nlc=0
def sample(g,n=40):
    b=g.bounds;xs=np.random.RandomState(1).uniform(b[0],b[2],n*3);ys=np.random.RandomState(2).uniform(b[1],b[3],n*3)
    m=shapely.contains_xy(g,xs,ys);xs,ys=xs[m][:n],ys[m][:n]
    if len(xs)<3:c=g.representative_point();xs,ys=np.array([c.x]),np.array([c.y])
    return np.median(ORT[np.clip((Y1-ys).astype(int),0,ORT.shape[0]-1),np.clip((xs-X0).astype(int),0,ORT.shape[1]-1)],axis=0)
COL={'white':(236,233,225),'grey':(168,166,160),'beige':(222,206,176),'light_grey':(200,199,194),'lightgrey':(200,199,194),'black':(60,60,62),'lightblue':(180,200,214),'yellow':(226,200,130),'maroon':(120,60,50),'dark_grey':(100,100,102)}
PUB={'university','school','college','hospital','public','civic','museum','government','theatre','train_station','office','kindergarten','clinic','dormitory'}
bl=[];vols=[]
for k,(i,P,t) in enumerate(base):
    P=P.simplify(.12)
    if P.geom_type!='Polygon' or P.area<5:continue
    c=P.representative_point();old=OLD2.contains(c);rnd=np.random.RandomState(int(abs(c.x*31+c.y*17))%2**31)
    yr=0;use=''
    if pc[k]:
        a=max(pc[k],key=lambda q:cp[q][0].area);yr,use=info.get(cp[a][2],(0,''))
    b=t['building'];L=lv(t);name=t.get('name','')
    church=b in('church','chapel','cathedral','monastery','convent') or t.get('amenity')=='place_of_worship'
    # estilo
    if church:st=8
    elif b in('shed','garage','garages','granary','greenhouse','roof','service','ruins','barn','cabin','carport'):st=9
    elif b in('industrial','warehouse','retail','supermarket') and P.area>450 and not old or ('industrial' in use and P.area>300 and not old):st=5
    elif old or (yr and yr<1935) or b in('manor','watermill'):
        m=t.get('building:material');st=0 if m=='stone' else 1 if (m=='plaster' or t.get('building:colour')) else (0 if rnd.rand()<.42 else 1)
        if P.area>900:st=6
    elif b in PUB or 'publicServices' in use or t.get('amenity') in('university','school','hospital','townhall'):st=7 if yr>1975 or not yr else 6
    elif 'office' in use and P.area>300:st=7
    elif b in('house','detached','farm','villa','bungalow','semidetached_house') or (P.area<190 and (L or 2)<=2 and b!='apartments'):st=4
    else:st=3 if yr>1992 else 2
    # volúmenes por número de plantas
    grp=collections.defaultdict(list)
    for q in pc[k]:grp[min(cp[q][1],22)].append(cp[q][0])
    V=[]
    if po[k] and any(ht(x[1]) or lv(x[1]) for x in po[k]):
        cov=P
        for g,x in sorted(po[k],key=lambda a:-(ht(a[1]) or lv(a[1])*3.2)):
            if i=='r5386197' and ht(x)>27.9 and ht(x)<29:x=dict(x,height='28')
            if i=='r5386197' and g.centroid.y>-32:g=g.intersection(NAVE)
            for p in polys(g.intersection(cov).buffer(-.05,join_style='mitre').buffer(.05,join_style='mitre')):
                if p.area>4:V.append([p,ht(x)-float(x.get('roof:height',0) or 0) if ht(x) else 0,lv(x),x])
            cov=cov.difference(g.buffer(.03,join_style='mitre'))
        if i=='r5386197':cov=Polygon()   # atrio y torres: a mano
        for p in polys(cov.buffer(-.5).buffer(.5)):
            if p.area>10:V.append([p,0,L or 2,t])
    elif grp:
        mx=max(grp,key=lambda f:sum(g.area for g in grp[f])*(1+.12*f));d=L-mx if L else 0
        if abs(d)>3:d=int(math.copysign(3,d))
        cov=P;tot=0
        for f in sorted(grp,reverse=True):
            if len(grp)>1 and sum(g.area for g in grp[f])<9:continue
            g=unary_union(grp[f]).buffer(.35,join_style='mitre').buffer(-.35,join_style='mitre').intersection(cov)
            for p in polys(g.buffer(-.4,join_style='mitre').buffer(.4,join_style='mitre')):
                if p.area>7:V.append([p.simplify(.12),0,max(1,f+(d if f>1 else 0)),t]);tot+=p.area
            cov=cov.difference(g)
        rest=[p for p in polys(cov.buffer(-.6,join_style='mitre').buffer(.6,join_style='mitre')) if p.area>8]
        if tot<.35*P.area or not V:V=[[P,0,L or mx,t]]
        else:
            for p in rest:V.append([p.simplify(.12),0,1 if L!=1 and p.area<.4*P.area else (L or mx),t])
    if not V:
        d=L or (1 if st in(5,9) else 3 if old else 2 if P.area<250 else 3);V=[[P,ht(t),d,t]]
    rgb=sample(P);tile=(rgb[0]/max(1,rgb[1])>1.09 and rgb[0]>rgb[2]*1.1)
    fh={0:3.15,1:3.05,2:2.95,3:3.05,4:2.8,5:5.5,6:4.3,7:3.6,8:5,9:2.5}[st];gf={0:3.7,1:3.6,2:3.9,3:4.0,4:3.0,5:6,6:4.8,7:4.0,8:8,9:2.6}[st]
    if st==8:gf=6+min(7,math.sqrt(P.area)*.22);fh=0
    ex=np.asarray(P.exterior.coords);hh=hz(ex[:,0],ex[:,1])
    ent=None;rr=rtree.query_nearest(P,max_distance=30)
    if len(rr):
        q=shapely.shortest_line(P,roads[rr[0]][0]).coords[0];ent=float(hz(*q))
    z0=ent if ent is not None else float(np.median(hh));z0=min(max(z0,float(hh.min())),float(hh.min())+3.2)+.12
    z0=ZOV.get(i,z0)
    col=COL.get(t.get('building:colour'))
    if not col:
        pal={0:[(178,168,148),(168,160,144),(186,174,152)],1:[(238,235,226),(238,235,226),(233,226,206),(226,214,184)],2:[(226,218,200),(236,233,226),(205,186,160),(176,130,104),(200,196,188),(214,200,170),(158,110,88)],
             3:[(214,208,196),(232,230,226),(190,184,174),(222,212,194),(150,146,142)],4:[(240,238,232),(240,238,232),(230,218,188),(236,226,206),(214,190,150),(196,186,170)],5:[(196,200,204),(222,224,224),(150,166,178),(206,196,176)],6:[(180,170,150),(172,163,146)],7:[(214,212,206),(196,192,184),(176,170,160)],8:[(176,166,146),(170,162,146)],9:[(190,184,172),(168,160,148),(210,204,192)]}[st]
        col=pal[rnd.randint(len(pal))]
    bi=len(bl);j=rnd.uniform(.95,1.05);h_=lambda h,l:h if h>0 else gf+(l-1)*(fh or 3)
    al=ALT.get(i)                                   # cornisas medidas en fotos (build_facades.py alturas)
    if al:
        k_=[((al[str(l)]-z0)/h_(h,l),h_(h,l)) for p,h,l,x in V if str(l) in al]
        if k_:
            K_=max(k_,key=lambda q:q[1])[0];V=[(p,(al[str(l)]-z0) if str(l) in al else h_(h,l)*K_,l,x) for p,h,l,x in V];lm=max(l for p,h,l,x in V);hm=max(h for p,h,l,x in V)
            if lm>1 and hm>gf+2:
                nl=lm if 2.5<=(hm-gf)/(lm-1)<=4.2 else max(2,1+round((hm-gf)/3.2));fh=round((hm-gf)/(nl-1),2)
                if nl!=lm:V=[(p,h,nl if l==lm else l,x) for p,h,l,x in V];nlc+=1
            nal+=1
    bl.append(dict(id=i,n=name,s=st,c=[int(min(255,q*j)) for q in col],z=round(z0,2),fh=fh,gf=gf,seed=int(rnd.randint(1000)),u=b,y=yr,rc=[int(q) for q in rgb],tile=int(tile),P=P,t=t,sh=[]))
    for p,h,l,x in V:
        if p.geom_type!='Polygon' or p.is_empty:continue
        eave=z0+(h if h>0 else (gf+(l-1)*(fh or 3)))
        rs=x.get('roof:shape') or t.get('roof:shape')
        vols.append([bi,p,eave,l,rs])
log('volúmenes',len(vols),'alturas medidas',nal,'con otro nº de plantas',nlc)
# ---------- recorrido de cada pasadizo por dentro de los edificios ----------
vt=STRtree([v[1] for v in vols]);PO=[]
for p in PAS:
    l=p['l'];hit=[int(k) for k in vt.query(l.buffer(p['w']/2),predicate='intersects')]
    U=unary_union([vols[k][1].buffer(.05) for k in hit]) if hit else Polygon();ov=l.intersection(U)
    if ov.length<1.5:continue
    ext=LineString([(l.coords[0][0]*2-l.interpolate(1).x,l.coords[0][1]*2-l.interpolate(1).y)]+list(l.coords)+[(l.coords[-1][0]*2-l.interpolate(l.length-1).x,l.coords[-1][1]*2-l.interpolate(l.length-1).y)])
    room=min(vols[k][2]-max(p['F'](0),p['F'](l.length)) for k in hit if vols[k][1].intersection(l).length>1)-.35
    h=min(room,p['w']*.5+3.0 if p['n']=='Arco do Pazo' else p['w']*.5+2.3 if p['old'] else 3.1)
    if h<2.1:continue
    p.update(h=h,C=ext.buffer(p['w']/2,cap_style='flat',join_style='mitre'),ext=ext,ops=[]);PO.append(p)
    n=max(2,int(math.ceil(l.length/1.6)));P_=[]
    for k in range(n+1):
        a=l.length*k/n;c=l.interpolate(a);u,v=l.interpolate(max(0,a-.2)),l.interpolate(min(l.length,a+.2));L=math.hypot(v.x-u.x,v.y-u.y);tx,ty=(v.x-u.x)/L,(v.y-u.y)/L
        P_.append([c.x,c.y,tx,ty,p['F'](a)])
    p['P']=P_;p['U']=U
for p in PO:
    U_=p['U'].buffer(.7,join_style='mitre').buffer(-.65,join_style='mitre');q=[];oth=unary_union([o['C'] for o in PO if o is not p]+[Polygon()])
    for x,y,tx,ty,z in p['P']:
        w=p['w']/2;side=[1 if U_.contains(Point(x-ty*w*s,y+tx*w*s)) and not oth.contains(Point(x-ty*(w-.1)*s,y+tx*(w-.1)*s)) else 0 for s in(1,-1)]
        q.append([round(x,2),round(y,2),round(tx,3),round(ty,3),round(z,2),*side,1 if p['U'].contains(Point(x,y)) else 0])
    p['q']=q
ct_=STRtree([p['C'] for p in PO]) if PO else None
log('pasadizos',len(PO),'de',len(PAS))
# ---------- fachadas: medianeras frente a exteriores ----------
vt=STRtree([v[1] for v in vols]);eav=np.array([v[2] for v in vols])
E=[]   # (vol,x0,y0,x1,y1,nx,ny,len)
for vi,(bi,p,e,l,rs) in enumerate(vols):
    p=shapely.geometry.polygon.orient(p);vols[vi][1]=p
    for r in [p.exterior]+list(p.interiors):
        c=np.asarray(r.coords)
        for a,b in zip(c[:-1],c[1:]):
            d=b-a;L=math.hypot(*d)
            if L>.05:E.append((vi,a[0],a[1],b[0],b[1],d[1]/L,-d[0]/L,L))
E=np.array(E);ns=np.maximum(1,np.ceil(E[:,7]/1.2).astype(int));own=np.repeat(np.arange(len(E)),ns)
off=np.arange(len(own))-np.repeat(np.cumsum(ns)-ns,ns);tt=(off+.5)/ns[own]
px=E[own,1]+(E[own,3]-E[own,1])*tt+E[own,5]*.55;py=E[own,2]+(E[own,4]-E[own,2])*tt+E[own,6]*.55
q=vt.query(shapely.points(px,py),predicate='intersects');nb=np.full(len(own),-1e9)
ok=E[own[q[0]],0]!=q[1];np.maximum.at(nb,q[0][ok],eav[q[1][ok]])
fx=E[own,1]+(E[own,3]-E[own,1])*tt+E[own,5]*3.5;fy=E[own,2]+(E[own,4]-E[own,2])*tt+E[own,6]*3.5
g2=hz(fx,fy)
blocked=np.zeros(len(own),bool);q=vt.query(shapely.points(fx,fy),predicate='intersects');blocked[q[0][E[own[q[0]],0]!=q[1]]]=True
gap=np.full(len(own),9.);k_=np.nonzero(ok)[0];wx=E[own,1]+(E[own,3]-E[own,1])*tt;wy=E[own,2]+(E[own,4]-E[own,2])*tt;VP=np.array([v[1] for v in vols],object)
qv=vt.query(shapely.points(px,py),predicate='intersects');k_=E[own[qv[0]],0]!=qv[1];np.minimum.at(gap,qv[0][k_],shapely.distance(shapely.points(wx[qv[0][k_]],wy[qv[0][k_]]),VP[qv[1][k_]]))
rd=np.full(len(own),99.);q,dd=rtree.query_nearest(shapely.points(fx,fy),max_distance=11,return_distance=True,all_matches=False);rd[q[0]]=dd
inarc=shapely.contains_xy(arc,fx,fy)
log('muestras de fachada',len(own))
allv=unary_union([v[1].buffer(.04) for v in vols if v[1].intersects(arc)]) if not arc.is_empty else Polygon();shapely.prepare(allv);inarc_=lambda q:arc.contains(Point(q))
walls=collections.defaultdict(list);expo=collections.defaultdict(list)
st0=np.cumsum(ns)-ns
for ei in range(len(E)):
    vi=int(E[ei,0]);bi,p,eave,l,rs=vols[vi];B=bl[bi];s=slice(st0[ei],st0[ei]+ns[ei]);n=ns[ei]
    lo=np.where(nb[s]>-1e8,np.minimum(nb[s],eave),-1e9);a=E[ei,1:3];b=E[ei,3:5]
    key=np.where(lo<-1e8,-1.,np.round(lo,1));k0=0
    # agrupar tramos con el mismo vecino
    runs=[]
    for k in range(1,n+1):
        if k==n or key[k]!=key[k0]:runs.append([k0,k,key[k0]]);k0=k
    if len(runs)>1:
        m=[]
        for r in runs:
            if m and (r[1]-r[0])*E[ei,7]/n<1.3:m[-1][1]=r[1]
            else:m.append(r)
        runs=m
    for u,v,kk in runs:
        A0=a+(b-a)*u/n;B0=a+(b-a)*v/n;LL=E[ei,7]*(v-u)/n
        if kk==-1:
            gz=float(min(hz(*A0),hz(*B0),hz(*((A0+B0)/2))))
            front=np.median(rd[s][u:v])<10.5 and not blocked[s][u:v].mean()>.5
            fl=1 if front else 2
            if fl==1 and inarc[s][u:v].mean()>.5 and B['s'] in(0,1,6) and l>=2 and along(A0,B0) and not noarc(A0,B0):fl=3
            zb=min(gz,B['z'])-.6
            expo[vi].append((A0,B0))
        else:
            g_=gap[s][u:v];g_=float(np.median(g_[g_<8])) if (g_<8).any() else 9.;N_=E[ei,5:7]            # rendija entre edificios casi pegados: se tapa por los extremos
            if .04<g_<.6 and LL>.6:
                zq=float(min(hz(*A0),hz(*B0)))-.6
                for p_,q_ in((A0,A0+N_*(g_+.04)),(B0+N_*(g_+.04),B0)):walls[vi].append([round(float(p_[0]),2),round(float(p_[1]),2),round(float(q_[0]),2),round(float(q_[1]),2),round(zq,2),round(min(kk,eave),2),0])
            if eave-kk<.4:continue
            zb=kk-.3;fl=0 if eave-kk<5 or blocked[s][u:v].mean()>.6 else 0
            if eave-kk>2:expo[vi].append((A0,B0))
        runs2=[(0,1,None)]
        for pi in ([int(k) for k in ct_.query(LineString([A0,B0]))] if ct_ else []):
            p=PO[pi];x=LineString([A0,B0]).intersection(p['C'])
            if x.is_empty or x.length<.5:continue
            c=np.asarray(x.coords if x.geom_type=='LineString' else x.convex_hull.coords);t_=sorted(float(np.dot(k-A0,B0-A0)/LL**2) for k in(c[0],c[-1]))
            sl=abs(p['ext'].project(Point(c[0]))-p['ext'].project(Point(c[-1])))
            if sl>x.length*.8:continue                       # pared paralela al pasadizo
            zf=p['F'](min(p['l'].length,max(0,p['l'].project(x.centroid))));top=zf+p['h']+.05
            if zb>top or eave<top:continue
            runs2=[z for a_,b_,m_ in runs2 for z in((a_,min(b_,t_[0]),m_),(max(a_,t_[0]),min(b_,t_[1]),(top,pi,zf)),(max(a_,t_[1]),b_,m_)) if z[1]-z[0]>1e-3]
        for a_,b_,m_ in runs2:
            A1=A0+(B0-A0)*a_;B1=A0+(B0-A0)*b_
            if m_:PO[m_[1]]['ops'].append([round(float(v),2) for v in(*A1,*B1,m_[2])]+B['c'])
            fl2=fl if not(fl==3 and (len(runs2)>1 or LL<2.4)) else 1;e_=[]
            if fl2==3:      # soportal transitable: ¿hay fondo? ¿qué hay en cada extremo?
                N_=E[ei,5:7];T_=(B1-A1)/LL
                if all(allv.contains(Point(A1+(B1-A1)*k-N_*3.5)) for k in(.05,.5,.95)):
                    for q_ in(A1-T_*.7,B1+T_*.7):
                        i1=allv.contains(Point(q_-N_*1.5));i0=allv.contains(Point(q_+N_*.6));e_.append(0 if i0 else 1 if i1 and inarc_(q_+N_*3.5) else 0 if i1 else 2)
                    e_=[e_]
            walls[vi].append([round(float(A1[0]),2),round(float(A1[1]),2),round(float(B1[0]),2),round(float(B1[1]),2),round(m_[0] if m_ else zb,2),round(eave,2),fl2]+e_)
log('muros',sum(map(len,walls.values())))
# ---------- tejados ----------
def roof(p,ex,eave,slope,hip):
    if not ex:return None
    lines=[]
    m=linemerge([LineString(e) for e in ex]) if len(ex)>1 else LineString(ex[0])
    for l in (m.geoms if m.geom_type=='MultiLineString' else [m]):
        c=np.asarray(l.coords)
        if not l.is_closed:
            a=c[0]-c[1];b=c[-1]-c[-2];c=c.copy()
            c[0]=c[0]+a/np.hypot(*a)*4;c[-1]=c[-1]+b/np.hypot(*b)*4
        lines.append(LineString(c))
    mm=shapely.geometry.MultiLineString(lines)
    P=lambda d:p.difference(unary_union([l.buffer(d,cap_style='flat',join_style='mitre',mitre_limit=3) for l in lines]))
    lo,hi=0,min(3.6/slope,40)
    if P(hi).area<.5:
        for _ in range(8):
            md=(lo+hi)/2
            if P(md).area>.4:lo=md
            else:hi=md
    else:lo=hi
    r=lo
    if r<.6:return None
    k=1 if len(p.exterior.coords)<=5 else 3
    V=[];F=[];prev=p;exl=shapely.geometry.MultiLineString([LineString(e) for e in ex])
    def add(g):
        for q in polys(g):
            if q.area<.02:continue
            v,f=tri(q);d=np.minimum(shapely.distance(shapely.points(v),mm),r)
            o=len(V);V.extend([round(float(a),2),round(float(b),2),round(float(eave+c*slope),2)] for (a,b),c in zip(v,d))
            F.extend(int(i)+o for i in f.ravel())
    for i in range(1,k+1):
        cur=P(r*i/k*(.995 if i==k else 1))
        add(prev.difference(cur));prev=cur
    add(prev);return V,F,round(r*slope,2)
nf=0
for vi,(bi,p,eave,l,rs) in enumerate(vols):
    B=bl[bi];ex=expo.get(vi,[]);r=None;pitched=B['tile'] or rs in('gabled','hipped') 
    if B['s'] in(0,1,6,8) and rs!='flat':pitched=True
    if B['s']==5 or rs=='flat':pitched=False
    if l==1 and p.area<40 and B['s']!=9 and len([1 for v in vols[max(0,vi-6):vi+6] if v[0]==bi])>1 and not B['tile']:pitched=False
    if pitched and p.area<40000:
        try:r=roof(p,ex,eave,.42 if B['s'] not in(8,) else .55,True)
        except Exception as e:nf+=1
    if r:rf=[1,r[0],r[1]]
    else:
        v,f=tri(p);rf=[0,[[round(float(a),2),round(float(b),2),round(eave,2)] for a,b in v],[int(i) for i in f.ravel()]]
    B['sh'].append(dict(l=l,e=round(eave,2),w=walls.get(vi,[]),r=rf[0],v=[x for q in rf[1] for x in q],f=rf[2]))
    if vi%8000==0:log('tejado',vi)
log('fallos tejado',nf)
# ---------- salida ----------
from shapely import get_coordinates
out=[]
for B in bl:
    c=B['P'].representative_point();ring=[round(float(x),2) for q in B['P'].exterior.coords[:-1] for x in q]
    if not B['sh']:continue
    o={k:B[k] for k in('id','s','c','z','fh','gf','seed','rc','tile','sh','u','y')};o['p']=ring
    if B['n']:o['n']=B['n']
    out.append(o)
(H*100).astype('<u2').tofile(OUT+'/height.bin')
save('buildings',out)
save('passages',[dict(n=p['n'],w=p['w'],h=round(p['h'],2),old=int(p['old']),q=p['q'],o=p['ops'],r=[round(c,2) for k in p['C'].intersection(p['U']).buffer(.02).simplify(.05).geoms for c in np.asarray(k.exterior.coords).ravel()] if p['C'].intersection(p['U']).geom_type=='MultiPolygon' else [round(c,2) for c in np.asarray(p['C'].intersection(p['U']).exterior.coords).ravel()]) for p in PO])
log('soportales',sum(len(w)>7 for v in walls.values() for w in v))
pickle.dump([(B['id'],B['P'],B['z'],B['s']) for B in bl],open(RAW+'/footprints.pkl','wb'));np.save(RAW+'/H2.npy',H)
log('estilos',collections.Counter(B['s'] for B in bl),'tris tejado',sum(len(s['f'])//3 for B in bl for s in B['sh']))
