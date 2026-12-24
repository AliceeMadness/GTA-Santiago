# Rendimiento en puntos fijos: ms por fotograma (mediana), llamadas y memoria. Uso: bench.py [calidad]
import sys,time
from playwright.sync_api import sync_playwright
V={'obradoiro':'-104,-4,0,-1.45,0.3','rua':'24,176,0,0,0.08','ensanche':'-160,900,0,-0.6,0.1','aereo':'-330,250,190,-0.95,-0.42','alameda':'-250,300,0,-0.9,0.1'}
q=sys.argv[1] if len(sys.argv)>1 else 'alta'
with sync_playwright() as p:
    b=p.chromium.launch(channel='chrome',headless=True,args=['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--disable-frame-rate-limit','--disable-gpu-vsync','--enable-precise-memory-info'])
    g=b.new_page(viewport={'width':1920,'height':1080});er=[];g.on('pageerror',lambda e:er.append(str(e)[:300]));t=time.time();g.goto(f'http://127.0.0.1:'+__import__('os').environ.get('PUERTO','8123')+f'/?q={q}&fijo=1')
    g.wait_for_function('window.GAME&&GAME.settled()',timeout=50000);print('carga',round(time.time()-t,1),'s')
    print(g.evaluate("()=>{const x=GAME.R.r.getContext(),e=x.getExtension('WEBGL_debug_renderer_info');return x.getParameter(e.UNMASKED_RENDERER_WEBGL)}"))
    for n,v in V.items():
        g.evaluate(f'()=>{{GAME.teleport({v})}}');time.sleep(1.5)
        r=g.evaluate('''()=>new Promise(k=>{const a=[];let l=performance.now(),n=0;const f=t=>{const w=performance.now();a.push(w-l);l=w;if(++n<240)requestAnimationFrame(f);else{a.sort((x,y)=>x-y);const i=GAME.R.r.info,P=GAME.people;let c=0;if(P){const t=performance.now();for(let j=0;j<60;j++)P.update(GAME.R.cam,.016,2);c=(performance.now()-t)/60;}k([a[120],a[228],i.render.calls,i.render.triangles/1e6,P?P.count:0,P?P.vis.length:0,c])}};requestAnimationFrame(f)})''')
        print(f'{n:10s} mediana {r[0]:.1f} ms  p95 {r[1]:.1f} ms  llamadas {r[2]}  {r[3]:.1f} Mtri  gente {r[4]} ({r[5]} a la vista, {r[6]:.2f} ms CPU)')
    print('JS MB',g.evaluate('()=>Math.round(performance.memory.usedJSHeapSize/1048576)'),'errores',er);b.close()
