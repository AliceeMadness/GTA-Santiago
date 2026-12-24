# Descarga la ortofoto PNOA (IGN, CC-BY 4.0) en EPSG:25829, por teselas
import urllib.request,os,sys
from concurrent.futures import ThreadPoolExecutor
from pyproj import Transformer
out=os.path.join(os.path.dirname(__file__),'raw','ortho');os.makedirs(out,exist_ok=True)
cx,cy=Transformer.from_crs(4326,25829,always_xy=True).transform(-8.5446,42.8806)
X0,Y0,S=cx-4096,cy-4096,1024   # 8x8 teselas de 1024 m
def get(t):
    i,j=t;f=f'{out}/{i}_{j}.jpg'
    if os.path.exists(f) and os.path.getsize(f)>5000:return 'ok'
    b=f'{X0+i*S},{Y0+j*S},{X0+(i+1)*S},{Y0+(j+1)*S}'
    u=f'https://www.ign.es/wms-inspire/pnoa-ma?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=OI.OrthoimageCoverage&STYLES=&CRS=EPSG:25829&BBOX={b}&WIDTH=2048&HEIGHT=2048&FORMAT=image/jpeg'
    for _ in range(3):
        try:
            d=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'city-map-builder/1.0'}),timeout=40).read()
            if d[:2]==b'\xff\xd8':open(f,'wb').write(d);return 'ok'
            e=d[:300]
        except Exception as x:e=x
    return f'{t} {e}'
if __name__=='__main__':
    print(cx,cy)
    with ThreadPoolExecutor(6) as p:r=list(p.map(get,[(i,j) for i in range(8) for j in range(8)]))
    print(r.count('ok'),[x for x in r if x!='ok'][:3])
