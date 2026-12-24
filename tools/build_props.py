import math,collections,time
from common import *
import common,shapely
from shapely.geometry import LineString,Point,Polygon
from shapely.strtree import STRtree
common.H[:]=np.load(RAW+'/H2.npy')
lay,roads,bridges=pickle.load(open(RAW+'/lay.pkl','rb'));T=pickle.load(open(RAW+'/trees.pkl','rb'))
fp=pickle.load(open(RAW+'/footprints.pkl','rb'));tn,W,R=osm();A=areas()
B=json.loads(gzip.open(OUT+'/buildings.json.gz').read());idx={b['id']:k for k,b in enumerate(B)};fp=[f for f in fp if f[0] in idx]
ft=STRtree([f[1] for f in fp]);rs=np.random.RandomState(5)
car=[r for r in roads if r[0] not in('rail','footway','path','steps','track','cycleway','pedestrian')]
cg=[LineString(r[4]) for r in car];ct=STRtree(cg)
inside=lambda x,y,d=.3:len(ft.query(Point(x,y),predicate='dwithin',distance=d))>0
inb=lambda x,y:X0+5<x<X1-5 and Y0+5<y<Y1-5
def ang(x,y):          # orientación de la calle más cercana
    q=ct.query_nearest(Point(x,y),max_distance=40)
    if not len(q):return 0,99,None
    l=cg[q[0]];s=l.project(Point(x,y));a=l.interpolate(max(0,s-1));b=l.interpolate(min(l.length,s+1));return math.atan2(b.y-a.y,b.x-a.x),l.distance(Point(x,y)),car[q[0]]
# --- árboles ---
out=[];spec={'Platanus':4,'Quercus':0,'Eucalyptus':1,'Pinus':2,'Cupressus':3,'Chamaecyparis':3,'Thuja':3,'Camellia':5,'Phoenix':6,'Washingtonia':6,'Trachycarpus':6,'Cedrus':3,'Magnolia':5,'Betula':0}
pts=[(p,t) for i,p,t in tn if t.get('natural')=='tree' and inb(*p)]
for p,t in pts:
    g=(t.get('genus') or t.get('species') or t.get('taxon') or '').split(' ')[0];ty=spec.get(g,6 if 'palm' in str(t).lower() else 0)
    h={0:8,1:18,2:12,3:10,4:11,5:4,6:9}[ty]*rs.uniform(.8,1.2)
    out.append((p[0],p[1],ty,h))
for i,(p,t,_) in W.items():
    if t.get('natural')=='tree_row':
        l=LineString(p)
        for s in np.arange(0,l.length,7):
            q=l.interpolate(s)
            if inb(q.x,q.y):out.append((q.x,q.y,0,rs.uniform(7,10)))
nt=STRtree([Point(o[:2]) for o in out]);tp=np.array([t[:2] for t in T]);cl=np.zeros(len(T),bool);cl[nt.query(shapely.points(tp),predicate='dwithin',distance=4)[0]]=True
for t,c in zip(T,cl):
    d=math.hypot(t[0],t[1]);k=.75 if d<900 else .45 if d<1800 else .28
    if not c and rs.rand()<k:out.append((t[0],t[1],t[2],t[3]*(1 if d<900 else 1.12 if d<1800 else 1.25)))
a=np.array(out,np.float32);np.column_stack([a[:,0],a[:,1],hz(a[:,0],a[:,1])-.1,a[:,3],a[:,2]]).astype('<f4').tofile(OUT+'/trees.bin');print('árboles',len(a))
# --- coches aparcados ---
cars=[];ends=collections.Counter()
for r in car:
    for q in(r[4][0],r[4][-1]):ends[q]+=1
nodes=STRtree([Point(q) for q,c in ends.items() if c>1])
def addcar(x,y,a):
    if inb(x,y) and not inside(x,y,1.1):cars.append([round(x,2),round(y,2),round(a,3)])
for r,l in zip(car,cg):
    if r[0] in('residential',) and r[5]&2 and not r[5]&4 or (r[0] in('unclassified','tertiary') and r[5]&2 and r[1]>=7.5 and not r[5]&4 and rs.rand()<.3):
        w=r[1]
        for side in((1,) if r[2] else (1,-1)):
            s=8
            while s<l.length-8:
                if rs.rand()<.62:
                    q=l.interpolate(s);e=l.interpolate(s+.5);a=math.atan2(e.y-q.y,e.x-q.x);o=(w/2-1.05)*side
                    x,y=q.x+math.sin(a)*o,q.y-math.cos(a)*o
                    if not len(nodes.query(Point(x,y),predicate='dwithin',distance=8)):addcar(x,y,a if side>0 or r[2] else a+math.pi)
                s+=5.7
for i,g,t in A:
    if t.get('location')=='underground':continue
    if t.get('amenity')=='parking_space' and 7<g.area<900 or t.get('amenity')=='parking' and t.get('parking') in(None,'surface','street_side','lane') and g.area>60:
        m=g.minimum_rotated_rectangle
        if m.geom_type!='Polygon':continue
        c=np.array(m.exterior.coords);e0,e1=c[1]-c[0],c[2]-c[1];L0,L1=np.hypot(*e0),np.hypot(*e1);o=c[0]
        if L0<L1:o,e0,e1,L0,L1=c[1],e1,-e0,L1,L0
        u,v=e0/L0,e1/L1;par=L1<4;gi=g.buffer(-.6 if g.area<300 else -1.5);shapely.prepare(gi)
        rows=[L1/2] if L1<8 else [x+k for x in np.arange(0,L1-14,16) for k in(2.8,13.2)] or [L1/2]
        for y in rows:
            for x in np.arange(1.4,L0-1.2,5.6 if par else 2.55):
                q=o+u*x+v*y
                if rs.rand()<.58 and gi.contains(Point(q)):addcar(q[0],q[1],math.atan2(*(u if par else v)[::-1])+(math.pi if rs.rand()<.4 else 0))
print('coches',len(cars))
# --- farolas ---
lamps=[]
for r,l in zip(car,cg):
    if r[5]&1 or not r[5]&2 and r[0] not in('primary','secondary','tertiary') or r[5]&4 or r[0]=='service':continue
    k=0
    for s in np.arange(6,l.length-2,27):
        k+=1;side=1 if k%2 else -1;q=l.interpolate(s);e=l.interpolate(s+.5);a=math.atan2(e.y-q.y,e.x-q.x);o=(r[1]/2+.7)*side;x,y=q.x+math.sin(a)*o,q.y-math.cos(a)*o
        d=ct.query(Point(x,y),predicate='dwithin',distance=2.2)
        if inb(x,y) and not inside(x,y,.4) and not any(cg[z].distance(Point(x,y))<car[z][1]/2+.3 for z in d):lamps.append([round(x,2),round(y,2),round(a+(math.pi/2 if side>0 else -math.pi/2),2)])
# --- mobiliario ---
P=collections.defaultdict(list)
P['car']=cars;P['lamp']=lamps
for i,p,t in tn:
    if not inb(*p):continue
    x,y=p;a,d,r=ang(x,y);k=None
    if t.get('amenity')=='bench':k='bench'
    elif t.get('amenity')=='waste_basket':k='bin'
    elif t.get('amenity') in('waste_disposal','recycling'):k='cont'
    elif t.get('amenity')=='fountain' or t.get('amenity')=='drinking_water':k='tap' if t['amenity']!='fountain' else 'font'
    elif t.get('highway')=='bus_stop':k='bus'
    elif t.get('highway')=='traffic_signals':k='sig'
    elif t.get('barrier')=='bollard':k='bol'
    elif t.get('amenity')=='post_box':k='post'
    elif t.get('historic') in('wayside_cross',):k='cruc'
    elif t.get('historic') in('memorial','monument') or t.get('tourism')=='artwork' and t.get('artwork_type') in('statue','sculpture','bust',None):k='stat'
    if not k:continue
    if k in('bus','sig','cont') and r and d<r[1]/2+.8:   # fuera de la calzada
        q=LineString(r[4]);s=q.interpolate(q.project(Point(x,y)));dx,dy=x-s.x,y-s.y;m=math.hypot(dx,dy)
        if m<.2:dx,dy,m=math.sin(a),-math.cos(a),1
        o=r[1]/2+1;x,y=s.x+dx/m*o,s.y+dy/m*o
    if t.get('direction','').replace('.','').isdigit():a=math.radians(90-float(t['direction']))+math.pi/2
    elif r:
        q=LineString(r[4]);s=q.interpolate(q.project(Point(x,y)));cr=math.cos(a)*(y-s.y)-math.sin(a)*(x-s.x)
        if cr<0:a+=math.pi     # frente hacia la calle
    if inside(x,y,.05) and k!='stat':continue
    P[k].append([round(x,2),round(y,2),round(a,2)]+([t.get('name','')] if k=='stat' else []))
nr=collections.defaultdict(list)
for i,(p,t,ns) in W.items():
    if t.get("highway") in {'primary':8,'secondary':7.5,'tertiary':7,'unclassified':5.5,'residential':8.2,'living_street':5,'service':4,'primary_link':5.5,'secondary_link':5}:
        for k,n in enumerate(ns):nr[n].append((i,k))
rw={}
for r in car:rw[tuple(r[4][0])+tuple(r[4][-1])]=r[1]
for i,p,t in tn:
    if t.get('highway')=='crossing' and i in nr and inb(*p) and t.get('crossing:markings')!='no' and t.get('crossing')!='unmarked':
        w,k=nr[i][0];q=W[w][0];a=q[max(0,k-1)];b=q[min(len(q)-1,k+1)]
        P['zebra'].append([p[0],p[1],round(math.atan2(b[1]-a[1],b[0]-a[0]),3),rw.get(tuple(q[0])+tuple(q[-1]),7)])
# --- muros, vallas y setos ---
bar=[]
for i,(p,t,_) in W.items():
    k={'wall':0,'retaining_wall':0,'city_wall':0,'hedge':1,'fence':2,'guard_rail':2}.get(t.get('barrier'))
    if k is None or not all(inb(*q) for q in p) or any(-66<q[0]<-44 and -28<q[1]<20 or 5<q[0]<36 and -62<q[1]<-36 for q in p):continue
    try:h=min(5,float(t.get('height','0').replace('m','')))
    except Exception:h=0
    bar.append([k,h or [1.7,1.3,1.5][k],[round(c,2) for q in LineString(p).simplify(.1).coords for c in q]])
P['bar']=bar
# --- fuentes con pileta: contorno; las dibuja web/js/fontes.js (las de la Alameda van en alameda.js) ---
PARQUE=[(-316.7,-436.7),(-166.4,-356)]
P['fonte']=[[t.get('name',''),[round(c,2) for q in g.exterior.coords[:-1] for c in q]] for i,g,t in A if t.get('amenity')=='fountain' and not any(math.hypot(g.centroid.x-x,g.centroid.y-y)<8 for x,y in PARQUE)]
# --- puestos del Mercado de Abastos (directorio público de la plaza) ---
def puestos():
    import html
    q=open(RAW+'/abastos/o-mercado.html',encoding='utf8',errors='replace').read();q=re.sub(r'<(script|style)[\s\S]*?</\1>','',q);q=html.unescape(re.sub(r'<[^>]+>','\n',q))
    L=[x.strip() for x in q.split('\n') if x.strip() and x.strip()!='-->'];o=[]
    for i in range(1,len(L)-1):
        if L[i]=='Teléfono' and L[i-2].isdigit() or L[i]=='Teléfono' and re.fullmatch(r'\d+',L[i-2] or ''):
            n=int(L[i-2]);nm=L[i-1];e=i+1
            while e<len(L) and L[e]!='Mercar':e+=1
            tx=(nm+' '+' '.join(L[i:e])).lower();k=0 if re.search('peix|marisc|pescad|polbo',tx) else 2 if re.search('carnic|tenreira|porco|aves|polo|cordeiro',tx) else 3 if re.search('chacin|queix|embutid|bacallau',tx) else 1 if re.search('froit|horta|legum|verdur',tx) else 5 if 'flor' in tx else 6
            if nm not in [a[1] for a in o]:o.append([n,nm,k])
    return sorted(o)
P['puestos']=puestos();print('puestos del mercado',len(P['puestos']),[a[1] for a in P['puestos']])
save('props',P);print({k:len(v) for k,v in P.items()})
# --- negocios e instituciones ---
poi=[];kinds={}
def kind(t):
    am=t.get('amenity');sh=t.get('shop');to=t.get('tourism');b=t.get('building')
    if am in('cafe','bar','pub','restaurant','fast_food','ice_cream','nightclub'):return 'bar' if am!='restaurant' else 'rest'
    if am=='place_of_worship' or b in('church','chapel'):return 'church'
    if am in('university','college') or b in('university','college') or 'Facultade' in t.get('name',''):return 'uni'
    if am in('school','kindergarten','language_school') or b=='school':return 'school'
    if am=='library':return 'lib'
    if to=='museum' or to=='gallery':return 'museum'
    if to in('hotel','hostel','guest_house') or b=='hotel':return 'hotel'
    if am=='pharmacy':return 'pharm'
    if am=='marketplace':return 'market'
    if am=='bank':return 'bank'
    if am in('theatre','cinema','arts_centre'):return 'theatre'
    if am in('hospital','clinic'):return 'hosp'
    if sh and sh not in('vacant',):return 'super' if sh in('supermarket','convenience') else 'book' if sh=='books' else 'shop'
    if am in('townhall','courthouse','police','post_office','community_centre'):return 'civic'
# --- negocios de Overture Maps: mismo formato que las etiquetas de OSM ---
import unicodedata
STOP=set('de da do das dos del la el los las a o e y en santiago compostela sl sa bar cafe cafeteria restaurante tienda tenda carniceria farmacia hotel hostal pension supermercado peluqueria panaderia the by and'.split())
norm=lambda n:re.sub(r'[^a-z0-9 ]',' ',unicodedata.normalize('NFD',n.lower()).encode('ascii','ignore').decode()).split()
def same(a,b):
    A_,B_=norm(a),norm(b)
    if ''.join(A_)==''.join(B_):return True
    x,y=set(A_)-STOP,set(B_)-STOP
    return bool(x and y) and (x<=y or y<=x or len(x&y)>=2)
VIA=set('rua calle avenida avda av praza plaza pza r c travesa travesia estrada carretera campo costa ruela de da do das dos del la'.split())
via=lambda n:' '.join(w for w in norm(n) if w not in VIA)
ADR=collections.defaultdict(dict)
for p_,t_ in [(p,t) for i,p,t in tn]+[(g.representative_point().coords[0],t) for i,g,t in A if not g.is_empty]:
    if t_.get('addr:housenumber') and (t_.get('addr:street') or t_.get('addr:place')):
        for h in re.split('[;,]',t_['addr:housenumber']):ADR[via(t_.get('addr:street') or t_['addr:place'])].setdefault(h.strip().split(' ')[0].lower(),p_)
OV={'restaurant':('rest',''),'casual_eatery':('rest',''),'fast_food_restaurant':('rest',''),'bar':('bar',''),'cafe':('bar',''),'coffee_shop':('bar',''),'tapas_bar':('bar',''),'gastropub':('bar',''),'dance_club':('bar',''),'pub':('bar',''),'ice_cream_shop':('shop','ice_cream'),
 'pharmacy_and_drug_store':('pharm',''),'bank_or_credit_union':('bank',''),'hotel':('hotel',''),'books_music_and_video_store':('book',''),'grocery_store':('super',''),'convenience_store':('super',''),'butcher_shop':('shop','butcher'),'bakery':('shop','bakery'),'dessert_shop':('shop','bakery'),'candy_store':('shop','bakery'),'chocolatier':('shop','bakery'),
 'delicatessen':('shop','deli'),'produce_store':('shop','greengrocer'),'fishmonger':('shop','seafood'),'seafood_market':('shop','seafood'),'liquor_store':('shop','wine'),'hair_salon':('shop','hairdresser'),'barber':('shop','hairdresser'),'beauty_salon':('shop','beauty'),'nail_salon':('shop','beauty'),'tattoo_and_piercing':('shop','beauty'),
 'fashion_and_apparel_store':('shop','clothes'),'jewelry_store':('shop','jewelry'),'shoe_store':('shop','shoes'),'eyewear_store':('shop','optician'),'flowers_and_gifts_store':('shop','florist'),'furniture_store':('shop','furniture'),'gift_shop':('shop','gift'),'souvenir_store':('shop','gift'),'tobacco_shop':('shop','tobacco'),'food_and_beverage_store':('shop','deli'),
 'hardware_home_and_garden_store':('shop','hardware'),'electronics_store':('shop','electronics'),'sporting_goods_store':('shop','sports'),'specialty_store':('shop',''),'arts_crafts_and_hobby_store':('shop',''),'animal_and_pet_store':('shop','pet'),'laundry_service':('shop','laundry'),'personal_care_and_beauty_store':('shop','cosmetics'),'second_hand_store':('shop','clothes'),'travel_service':('shop','travel'),'real_estate_service':('shop','estate')}
def overture():
    import duckdb
    R_=duckdb.connect().execute(f"select names.primary,basic_category,taxonomy.primary,addresses[1].freeform,confidence,operating_status,(bbox.xmin+bbox.xmax)/2,(bbox.ymin+bbox.ymax)/2,sources[1].dataset,brand.names.primary from '{RAW}/overture/places.parquet' order by confidence desc,id").fetchall();o=[];ex=0
    for n,bc,tx,ad,cf,op,lo,la,ds,br in R_:
        k=OV.get(tx) or OV.get(bc)
        if not n or not k or op in('permanently_closed','temporarily_closed') or cf<(.8 if ds=='BrightQuery' else .6):continue
        x,y=(float(v) for v in ll2xy(lo,la));m=re.match(r'\s*(.+?)[,\s]+(?:n[ºo°.]*\s*)?(\d+)\b',ad or '',re.I);q=None
        if m:
            q=ADR.get(via(m[1]),{}).get(m[2])
            if q and (math.hypot(q[0]-x,q[1]-y)>250):q=None
        if q:x,y=q;ex+=1
        elif ds in('BrightQuery','Microsoft'):continue        # sin portal comprobable, estas fuentes no son fiables
        if 240<x<310 and -125<y<-8:continue                     # el mercado lleva sus propios puestos
        if len(n)>38 or n.isupper():n=n.title() if n.isupper() else n
        if br and tx=='grocery_store':n=br
        o.append(((x,y),k,n[:46],bool(q)))
    print('Overture:',len(o),'negocios útiles,',ex,'con portal exacto');return o
src=[(p,t) for i,p,t in tn]+[(g.representative_point().coords[0],t) for i,g,t in A if not g.is_empty]
seen=set();NG=collections.defaultdict(list)
def near_(p):return [z for i in(-1,0,1) for j in(-1,0,1) for z in NG[(int(p[0]//60)+i,int(p[1]//60)+j)]]
src=[(p,t.get('name'),kind(t),t.get('shop') or t.get('amenity') or '',0) for p,t in src]+[(p,n,k[0],k[1] or k[0],1) for p,k,n,q in overture()]
cnt=collections.Counter()
for p,n,k,sub,ov in src:
    if ov and n and any(math.hypot(z[0]-p[0],z[1]-p[1])<(120 if z[3] else 70) and same(z[2],n) for z in near_(p)):cnt['duplicado']+=1;continue
    if n in('Mercado de Abastos','Praza de Abastos') and k=='market':continue
    if not n or not k or not inb(*p) or (n,round(p[0]/25),round(p[1]/25)) in seen:continue
    seen.add((n,round(p[0]/25),round(p[1]/25)))
    q=ft.query_nearest(Point(p),max_distance=12)
    if not len(q):continue
    b=B[idx[fp[q[0]][0]]];best=None
    for s in b['sh']:
        for w in s['w']:
            if w[6]==0:continue
            L=math.hypot(w[2]-w[0],w[3]-w[1])
            if L<1.8:continue
            l=LineString([w[:2],w[2:4]]);d=l.distance(Point(p))+(0 if w[6] in(1,3) else 14)
            if best is None or d<best[0]:best=(d,w,L,l)
    if not best:continue
    d,w,L,l=best;s=min(max(l.project(Point(p)),min(1.6,L/2)),L-min(1.6,L/2));e=l.interpolate(s)
    if ov:      # hueco libre en la fachada: un rótulo no tapa a otro
        busy=[z for z in near_(p) if l.distance(Point(z[4]))<.5];ok_=None
        for u in sorted(np.arange(min(1.6,L/2),L-min(1.6,L/2)+.01,.8),key=lambda u:abs(u-s)):
            c_=l.interpolate(u)
            if all(math.hypot(z[4][0]-c_.x,z[4][1]-c_.y)>3.3 for z in busy):ok_=u;break
        if ok_ is None or abs(ok_-s)>14:cnt['sin hueco']+=1;continue
        e=l.interpolate(ok_);cnt['añadido']+=1
    NG[(int(p[0]//60),int(p[1]//60))].append((p[0],p[1],n,ov,(e.x,e.y)));nx,ny=(w[3]-w[1])/L,-(w[2]-w[0])/L
    poi.append([round(e.x,2),round(e.y,2),round(nx,3),round(ny,3),k,n,idx[b['id']],round(L,1),sub])
# las cuatro naves del mercado, con puerta en cada testero
for k,(a,b) in enumerate((((272,-13),(248,-111)),((283,-16),(259,-114)),((295,-20),(269,-116)),((304,-23),(282,-119)))):
    L=math.dist(a,b)
    for p,q in((a,b),(b,a)):
        i=ft.query_nearest(Point(p))[0];poi.append([p[0],p[1],round((p[0]-q[0])/L,3),round((p[1]-q[1])/L,3),'market',f'Mercado de Abastos · Nave {k+1}',idx[fp[i][0]],4,'market'])
print(dict(cnt));save('poi',poi);print(collections.Counter(p[4] for p in poi))
save('roads',dict(r=[[r[0],r[1],r[2],r[3],[round(c,1) for q in r[4] for c in q],r[5]] for r in roads],b=bridges,
 sq=[[t.get('name'),*[round(c,1) for c in g.representative_point().coords[0]]] for i,g,t in A if t.get('place')=='square' and t.get('name')]))
