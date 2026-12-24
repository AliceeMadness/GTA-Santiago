"""Entra en una muestra de cada tipo de local y mira que cargue, que no pese demasiado y que se pueda andar desde la puerta.
uso: PUERTO=8150 python tools/test_interiors.py [por_tipo=2]"""
import os,sys
from playwright.sync_api import sync_playwright
N=int(sys.argv[1]) if len(sys.argv)>1 else 2
JS='''async N=>{const {interiorFor}=await import('/js/interiors.js');const T={},out=[];for(const d of GAME.doors){const p=GAME.W.D.poi[d.poi],t=d.k+':'+(p?p[8]:'');(T[t]=T[t]||[]).push(d);}
let n=0,mx=[0,''],mt=[0,''];for(const t in T){const L=T[t];for(let i=0;i<Math.min(N,L.length);i++){const d=L[Math.floor(i*L.length/N)];n++;try{const t0=performance.now();const I=interiorFor(d,GAME.R),ms=performance.now()-t0;if(!I){out.push([t,d.n,'no entra']);continue;}
let tri=0,bad=0;I.scene.traverse(m=>{if(m.isMesh&&m.geometry){const g=m.geometry,a=g.attributes.position.array;tri+=(g.index?g.index.count:a.length/3)/3;for(let k=0;k<a.length;k+=97)if(!isFinite(a[k])){bad=1;break;}}});if(bad)out.push([t,d.n,'NaN']);if(tri>mx[0])mx=[tri,t+' '+d.n];if(ms>mt[0])mt=[Math.round(ms),t+' '+d.n];if(tri>450000)out.push([t,d.n,'triangulos '+tri]);
// inundación en planta desde la entrada
const [X,Y,Z]=I.spawn,c=.25,hit=(x,z)=>I.solids.some(o=>{if(o.y0>Y+1.5||o.y1<Y+.4)return false;const u=x-o.x,v=z-o.z;return Math.abs(u*o.c+v*o.s)<o.hx+.28&&Math.abs(-u*o.s+v*o.c)<o.hz+.28;});const V=new Set(['0,0']),Q=[[0,0]];if(hit(X,Z))out.push([t,d.n,'entrada dentro de un mueble']);while(Q.length&&V.size<900){const [a,b]=Q.pop();for(const [u,v] of[[1,0],[-1,0],[0,1],[0,-1]]){const k=(a+u)+','+(b+v);if(!V.has(k)&&!hit(X+(a+u)*c,Z+(b+v)*c)){V.add(k);Q.push([a+u,b+v]);}}}if(V.size<90)out.push([t,d.n,'encerrado '+V.size]);I.dispose();
}catch(e){out.push([t,d.n,String(e).slice(0,160)]);}if(n%12===0)await new Promise(r=>setTimeout(r));}}return{tipos:Object.keys(T).length,n,mx,mt,out};}'''
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']);g=b.new_page(viewport={'width':320,'height':200});E=[]
    g.on('pageerror',lambda e:E.append(str(e)[:300]));g.add_init_script("addEventListener('error',e=>window.ROTO=e.message)")
    g.goto(f"http://127.0.0.1:{os.environ.get('PUERTO','8080')}/?dev&fijo=1");g.wait_for_function('window.ROTO||window.GAME&&GAME.settled()',timeout=40000)
    if g.evaluate('window.ROTO'):print('NO CARGA',E);sys.exit(1)
    pass
    r=g.evaluate(JS,N);print({k:v for k,v in r.items() if k!='out'});print('fallos',len(r['out']),*r['out'][:40],sep='\n');print('errores',E[:5]);b.close()
    sys.exit(bool(r['out'] or E))
