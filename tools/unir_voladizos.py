"""El Catastro dibuja los voladizos como franjas de ~60 cm pegadas a cada edificio; tratadas como edificios aparte salían
como muros ciegos delante de la fachada y las tiendas de verdad. Este paso les da el estilo, color, pisos y nombre del
edificio al que pertenecen (la franja pasa a ser su fachada) y saca los negocios a esa línea.
Se ejecuta después de build_city.py y de generar poi.json.gz; se puede repetir sin problema."""
import gzip,json,os
from shapely.geometry import Polygon,Point,LineString
from shapely.strtree import STRtree
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','web','data')
rd=lambda n:json.load(gzip.open(f'{D}/{n}.json.gz','rt',encoding='utf8'))
def wr(n,o):
    with gzip.open(f'{D}/{n}.json.gz.tmp','wt',encoding='utf8') as f:json.dump(o,f,ensure_ascii=False,separators=(',',':'))
    os.replace(f'{D}/{n}.json.gz.tmp',f'{D}/{n}.json.gz')
def main():
    B=rd('buildings');P=[Polygon(list(zip(b['p'][::2],b['p'][1::2]))).buffer(0) for b in B];T=STRtree(P);U={}
    for i,b in enumerate(B):
        if b.get('vo') is not None or not b['id'].startswith('c') or P[i].area<1 or P[i].buffer(-1.1).area/P[i].area>=.12:continue
        L=[(P[i].buffer(.15).intersection(P[j]).area,j) for j in T.query(P[i].buffer(1)) if j!=i and P[j].area>1.5*P[i].area and P[j].area>25 and P[j].distance(P[i])<.3]
        L=[a for a in L if a[0]>.15*.25*P[i].length/2]          # tiene que ir pegada a lo largo, no tocar en una esquina
        if L:U[i]=int(max(L)[1])
    for i,j in U.items():
        for k in('id','s','c','fh','gf','seed','rc','tile','u','y','z'):B[i][k]=B[j][k]
        B[i]['vo']=j
    Q=rd('poi');k=0;S={}
    for i,j in U.items():S.setdefault(j,[]).append(i)
    for q in Q:
        if q[6] in U:q[6]=U[q[6]];continue
        for i in S.get(q[6],[]):       # el negocio quedó detrás de la franja: sale a la nueva línea de fachada
            r=LineString([(q[0]-q[2]*.05,q[1]-q[3]*.05),(q[0]+q[2]*2.5,q[1]+q[3]*2.5)]).intersection(P[i])
            if r.is_empty or r.length<.15:continue
            t=max((x-q[0])*q[2]+(y-q[1])*q[3] for g in getattr(r,'geoms',[r]) for x,y in g.coords);q[0],q[1]=round(q[0]+q[2]*t,2),round(q[1]+q[3]*t,2);k+=1;break
    wr('buildings',B);wr('poi',Q);print('voladizos unidos:',len(U),'negocios sacados a la fachada:',k)
if __name__=='__main__':main()
