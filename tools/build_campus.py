# Campus: plantas, alturas medidas por láser (MDS del IGN) y tejados de los edificios que web/js/campus.js viste a mano
import gzip,json,sys,math
import numpy as np,shapely
from PIL import Image
from pyproj import Transformer
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
from shapely.strtree import STRtree
import common
from tellados import polys,tri,roof
common.H[:]=np.load('tools/raw/H2.npy');hz=common.hz
B=json.load(gzip.open('web/data/buildings.json.gz'));T=Transformer.from_crs(25829,25830,always_xy=True)
N=np.asarray(Image.open('tools/raw/mds/mdsn_e025.tif')).astype(float);PX=2.5023169601482858
CX,CY=537190.7254955084,4747656.342992419
# nombre corto -> (índice, tejado: 0 plano, 1 teja a varias aguas, 2 chapa a varias aguas, o {volumen: ...}; pendiente; correcciones {volumen: altura})
E={
'pavillon':(3376,0,0,{}),'condesa':(14380,0,0,{}),'fisica':(1113,{9:0,10:0,'*':1},.2,{}),'farmacia':(1114,{3:2,'*':1},.36,{}),'bioloxia':(3984,0,0,{}),'quimica':(14327,1,.42,{1:262.6,2:262.6}),
'dereito':(14342,{2:0,'*':1},.36,{}),'politicas':(3980,{1:0,6:0,0:0,10:0,9:0,3:2,'*':1},.3,{}),'coie':(2670,{0:1,'*':0},.3,{}),'biblio':(1122,0,0,{0:246.5,2:249}),
'edu1':(4068,{0:1,'*':0},.36,{}),'edu2':(4805,{0:1,'*':0},.36,{}),'edu3':(4807,{1:0,'*':1},.36,{0:229.6,2:229.6,3:229.6}),'edu4':(4808,{0:1,'*':0},.36,{}),'edu5':(13705,0,0,{}),'edu6':(13706,0,0,{}),
'psico':(4067,0,0,{}),'psico2':(16426,0,0,{}),'psico3':(4806,0,0,{}),'etse':(2671,0,0,{}),'emprendia':(2676,0,0,{}),'cibus':(2669,0,0,{}),'citius':(4819,0,0,{}),'ciqus':(2486,0,0,{}),
'servizos':(14353,2,.2,{}),'economicas':(14421,0,0,{}),'edunorte':(14351,0,0,{}),'escola':(1144,0,0,{}),'filoloxia':(1092,0,0,{}),'comunicacion':(1106,0,0,{}),
'burgo':(1087,2,.36,{}),'auditorio':(1080,0,0,{}),'medicina':(1403,1,.4,{}),'odonto':(14369,1,.36,{}),'historia':(14335,1,.42,{}),'filosofia':(1856,1,.42,{}),
'fonseca':(4070,1,.42,{}),'clemente':(4071,None,.42,{}),'recreo':(1111,0,0,{}),
}
# volúmenes que el mapa da de una pieza y el láser muestra escalonados: (edificio, volumen, u0,u1,v0,v1, altura) en ejes girados 6° en torno a (-1140,-400)
CORTES=[('condesa',3,-99,21.5,-12,99,259.2),('condesa',3,-15,2.5,-40,-12,259.2),('condesa',3,21.5,34,-9,6.5,264.2),('condesa',3,43,99,10,99,239.3),('condesa',3,-99,99,-99,99,246.6),
 ('condesa',5,-99,99,48,99,238.6),('condesa',5,41.3,99,-99,99,237.6)]
def giro(u0,u1,v0,v1):return Polygon([(-1140+u*.9945-v*.1045,-400+u*.1045+v*.9945) for u,v in((u0,v0),(u1,v0),(u1,v1),(u0,v1))])
def vol(s):
    v=np.array(s['v']).reshape(-1,3);f=np.array(s['f']).reshape(-1,3)
    return unary_union([Polygon(v[t][:,:2]).buffer(.02,join_style='mitre') for t in f]).buffer(-.02,join_style='mitre')
def alt(g):
    for e in(2.5,1.5,.7):
        q=g.buffer(-e)
        if q.area>12:break
    if q.is_empty:return None
    x0,y0,x1,y1=q.bounds;X,Y=np.meshgrid(np.arange(x0,x1+.1,1.25),np.arange(y0,y1+.1,1.25));m=shapely.contains_xy(q,X,Y)
    if m.sum()<3:return None
    x,y=X[m],Y[m];e,n=T.transform(x+CX,y+CY);h=N[((4764100-n)/PX).astype(int),((e-45300)/PX).astype(int)]
    k=h>0
    return None if k.mean()<.4 else np.percentile((h+hz(x,y))[k],[15,50])
mine={e[0] for e in E.values()};O={};other=[]
for n,(i,pit,sl,fix) in E.items():
    b=B[i];V=[]
    for k,s in enumerate(b['sh']):
        Q=[];g0=vol(s)
        for q in CORTES:
            if q[:2]==(n,k):c=giro(*q[2:6]);Q+=[(p,q[6]) for p in polys(g0.intersection(c).buffer(0)) if p.area>4];g0=g0.difference(c)
        for g,zz in Q+[(p,None) for p in polys(g0)]:
            if g.area<1:continue
            r=s['r'] if pit is None else pit.get(k,pit['*']) if isinstance(pit,dict) else pit;a=alt(g)
            z=zz or fix.get(k) or (float(a[0]-.2 if r else a[1]) if a is not None else None)
            V.append({'g':g.simplify(.03),'l':s['l'],'r':r,'z':z,'e0':s['e'],'k':k})
    # trocitos: se pegan a la vecina con la que comparten más pared; y se unen volúmenes a la misma altura
    def pega(a,c):c['g']=max(polys(unary_union([a['g'].buffer(.12,join_style='mitre'),c['g'].buffer(.12,join_style='mitre')]).buffer(-.12,join_style='mitre')),key=lambda q:q.area).simplify(.05);V.remove(a)
    ch=True
    while ch and len(V)>1:
        ch=False
        for a in sorted(V,key=lambda v:v['g'].area):
            C=[(a['g'].buffer(.3).intersection(c['g'].buffer(.3)).area,c) for c in V if c is not a];C=[c for c in C if c[0]>.5]
            if not C:continue
            if a['g'].area<38 or a['z'] is None and a['g'].area<70:pega(a,max(C,key=lambda c:c[0])[1]);ch=True;break
            C=[c for c in C if c[1]['z'] and a['z'] and abs(c[1]['z']-a['z'])<.75 and c[1]['r']==a['r'] and c[0]>1.8]
            if C:
                c=max(C,key=lambda c:c[0])[1];A,Cc=a['g'].area,c['g'].area;z=(a['z']*A+c['z']*Cc)/(A+Cc);pega(a,c);c['z']=z;ch=True;break
    for v in V:
        if v['z'] is None:c=v['g'].representative_point();v['z']=max(float(hz(np.array([c.x]),np.array([c.y]))[0])+3.6*max(1,v['l']),min(v['e0'],1e9)-8)
    O[n]={'id':b['id'],'V':V,'sl':sl}
for o in O.values():
    for v in o['V']:v['g']=max(polys(v['g'].buffer(0)),key=lambda q:q.area)
Z=unary_union([v['g'].buffer(.01) for o in O.values() for v in o['V']]).buffer(3)
for i,b in enumerate(B):
    if i in mine:continue
    q=b['p'];P=Polygon(list(zip(q[::2],q[1::2]))) if len(q)>5 else None
    if P is not None and P.is_valid and P.intersects(Z):other+=[(g,s['e']) for s in b['sh'] for g in polys(vol(s))]
al=other+[(v['g'],v['z']) for o in O.values() for v in o['V']];tr=STRtree([a[0] for a in al])
R={}
for n,o in O.items():
    W=[]
    for v in sorted(o['V'],key=lambda v:-v['g'].area):
        g=shapely.geometry.polygon.orient(v['g']);w=[];ex=[]
        for ring in [g.exterior,*g.interiors]:
            c=np.asarray(ring.coords)[:,:2]
            for a,d in zip(c[:-1],c[1:]):
                L=float(np.hypot(*(d-a)));
                if L<.06:continue
                u=(d-a)/L;nn=np.array([u[1],-u[0]]);ln=LineString([a+nn*.2,d+nn*.2]);cut={0.,L};I=[]
                for j in tr.query(ln):
                    h,z=al[j]
                    if h is v['g']:continue
                    for q in getattr(ln.intersection(h.buffer(.05)),'geoms',[ln.intersection(h.buffer(.05))]):
                        if q.is_empty or q.geom_type!='LineString' or q.length<.3:continue
                        t=[float(np.dot(np.array(p)-a,u)) for p in(q.coords[0],q.coords[-1])];t0,t1=max(0,min(t)),min(L,max(t))
                        if t0<.35:t0=0.
                        if t1>L-.35:t1=L
                        I.append((t0,t1,z));cut|={t0,t1}
                cs=sorted(cut);P=[]
                for t0,t1 in zip(cs[:-1],cs[1:]):
                    if t1-t0<.02:continue
                    z=max([q[2] for q in I if q[0]<=(t0+t1)/2<=q[1]],default=None)
                    if P and P[-1][2]==z:P[-1][1]=t1
                    else:P.append([t0,t1,z])
                for t0,t1,z in P:
                    p,q=a+u*t0,a+u*t1
                    if z is not None and z>=v['z']-.15:
                        continue
                    ex.append((p,q))
                    s=np.linspace(0,1,max(2,int((t1-t0)/2)+1));gr=hz(p[0]+(q[0]-p[0])*s,p[1]+(q[1]-p[1])*s)
                    zb=float(gr.min())-.7 if z is None else z
                    w.append([*(round(float(k),2) for k in(*p,*q)),round(zb,2),0 if z is None else 1])
        rf=roof(g,ex,v['z'],.12 if v['r']==2 and n!='burgo' else o['sl'],True) if v['r'] else None
        if rf:V_,F_,h=[k for q in rf[0] for k in q],rf[1],rf[2]
        else:p,f=tri(g);V_=[round(float(k),2) for q in p for k in(*q,v['z'])];F_=[int(k) for k in f.ravel()];h=0
        W.append({'k':v['k'],'z':round(v['z'],2),'l':v['l'],'r':v['r'] if rf else 0,'c':h,'a':round(g.area),'w':w,'v':V_,'f':F_})
    R[n]={'id':o['id'],'v':W}
    if len(sys.argv)>1:
        b=B[E[n][0]];print(n,b.get('n','')[:34],'z',b['z'],'y',b.get('y'));
        for q in W:
            c=max(q['w'],key=lambda w:math.hypot(w[2]-w[0],w[3]-w[1]),default=None);print('   ',q['k'],'pl',q['l'],'z',q['z'],'r',q['r'],q['c'],'m2',q['a'],'paredes',len(q['w']))
gzip.open('web/data/campus.json.gz','wt',9).write(json.dumps(R,separators=(',',':')))
print(len(R),'edificios',sum(len(q['w']) for r in R.values() for q in r['v']),'paredes')
