# Triangulado de plantas y tejados a varias aguas (lo usan build_city.py y build_campus.py)
import math
import numpy as np,shapely
from shapely.geometry import LineString,MultiLineString
from shapely.ops import unary_union,linemerge
import mapbox_earcut as earcut
def polys(g):
    if g.is_empty:return []
    if g.geom_type=='Polygon':return [g]
    return [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
def tri(p):
    r=[np.asarray(p.exterior.coords)[:-1,:2]]+[np.asarray(h.coords)[:-1,:2] for h in p.interiors]
    v=np.vstack(r);e=np.cumsum([len(a) for a in r]).astype(np.uint32)
    return v,np.asarray(earcut.triangulate_float64(v,e)).reshape(-1,3)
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
    mm=MultiLineString(lines)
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
    V=[];F=[];prev=p;exl=MultiLineString([LineString(e) for e in ex])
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
